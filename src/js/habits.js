// Habit tracker: one row per habit, one small square per day, today at the right edge.
// Sick days are pastel red, and streaks hold through them.
// Done days are squares in the habit's colour; inside a streak (misses no longer than the
// habit's max-gap) the missed days are squares in a dimmer shade of it. The same
// renderer runs at build time (so the page works without JS) and in the browser (so the
// last column is always the visitor's today).
//
// Editing: open any page with ?edit and paste a fine-grained GitHub token that can write
// this repo's contents. The squares become clickable, and clicks are committed to
// content/habits.json through the GitHub API, which redeploys the site.

// Two flat colours per habit: done days, and the missed days inside a streak.
export const PALETTES = {
  teal: { done: '#439387', gap: '#26403c' },
  purple: { done: '#6e488f', gap: '#34283e' },
  ember: { done: '#9f5236', gap: '#442b22' },
  green: { done: '#498d53', gap: '#283e2c' },
  gold: { done: '#9c7e3b', gap: '#433923' },
  blue: { done: '#426395', gap: '#263040' },
  pink: { done: '#a54f92', gap: '#42283b' },
};

const SICK = '#9a4f4f'; // a sick day: pastel red, as strong as the habits' own colours
const S = 16; // square
const GAP = 4;
const STEP = S + GAP;
const R = 4; // corner radius
const DAY = 86400000;

export const dayOf = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / DAY;
};
export const isoOf = (day) => new Date(day * DAY).toISOString().slice(0, 10);
export const localToday = () => {
  const t = new Date();
  return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / DAY;
};

const checkDates = (dates, where) => {
  for (const d of dates) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || isoOf(dayOf(d)) !== d) throw new Error(`${where}: "${d}" isn't a YYYY-MM-DD date`);
  }
  return dates;
};

function parseHabit(h, where) {
  where = `${where}${h?.name ? ` (${h.name})` : ''}`;
  if (typeof h.name !== 'string' || !h.name) throw new Error(`${where}: needs a "name"`);
  if (!PALETTES[h.color]) throw new Error(`${where}: "color" must be one of ${Object.keys(PALETTES).join(', ')}`);
  const maxGap = h['max-gap'] ?? 1;
  if (!Number.isInteger(maxGap) || maxGap < 0) throw new Error(`${where}: "max-gap" must be a whole number`);
  const done = checkDates([...new Set(h.done ?? [])].sort(), where);
  return { name: h.name, color: h.color, maxGap, done };
}

// "retired" holds habits that are no longer shown, kept with their history.
export function parseHabits(text) {
  const raw = JSON.parse(text);
  if (!Array.isArray(raw?.habits)) throw new Error('habits.json needs a "habits" list');
  return {
    sick: checkDates([...new Set(raw.sick ?? [])].sort(), 'habits.json, "sick"'),
    habits: raw.habits.map((h, i) => parseHabit(h, `habits.json, habit ${i + 1}`)),
    retired: (raw.retired ?? []).map((h, i) => parseHabit(h, `habits.json, retired habit ${i + 1}`)),
  };
}

// Written back by hand-editable rules: one habit per block, one month of dates per line.
const dateList = (dates, indent) => {
  const months = new Map();
  for (const iso of [...dates].sort()) months.set(iso.slice(0, 7), [...(months.get(iso.slice(0, 7)) ?? []), iso]);
  const lines = [...months.values()].map((ds) => `${indent}  ${ds.map((d) => JSON.stringify(d)).join(', ')}`);
  return lines.length ? `[\n${lines.join(',\n')}\n${indent}]` : '[]';
};

export function formatHabits({ sick = [], habits, retired = [] }) {
  const blocks = (list) =>
    list.map((h) =>
      [
        '    {',
        `      "name": ${JSON.stringify(h.name)},`,
        `      "color": ${JSON.stringify(h.color)},`,
        `      "max-gap": ${h.maxGap},`,
        `      "done": ${dateList(h.done, '      ')}`,
        '    }',
      ].join('\n'),
    );
  const rest = retired.length ? `,\n  "retired": [\n${blocks(retired).join(',\n')}\n  ]` : '';
  return `{\n  "sick": ${dateList(sick, '  ')},\n  "habits": [\n${blocks(habits).join(',\n')}\n  ]${rest}\n}\n`;
}

// Sick days don't count as missed: a streak holds through them.
function streaksOf(days, maxGap, today, sick = new Set()) {
  const missed = (from, to) => {
    let n = 0;
    for (let d = from + 1; d < to; d++) if (!sick.has(d)) n++;
    return n;
  };
  const out = [];
  for (const d of days) {
    const s = out.at(-1);
    if (s && missed(s.end, d) <= maxGap) s.end = d;
    else out.push({ start: d, end: d });
  }
  for (const s of out) s.to = s.end;
  const last = out.at(-1);
  if (last && missed(last.end, today) <= maxGap) last.to = today; // still alive: today can carry it on
  return out;
}

export function renderTracker({ habits, sick = [] }, today) {
  const days = habits.map((h) => h.done.map(dayOf).filter((d) => d <= today));
  const first = Math.min(today, ...days.flat());
  const start = Math.min(first - 7, today - 83); // at least 12 weeks to scroll through
  const n = today - start + 1;
  const w = n * STEP - GAP;
  const h = Math.max(1, habits.length) * STEP - GAP;
  const x = (d) => (d - start) * STEP;

  // Sick days: squares that would otherwise be empty are a solid pastel red, and streaks hold
  // through them (a sick day inside a streak keeps the streak's shade).
  const sickDays = new Set(sick.map(dayOf).filter((d) => d >= start && d <= today));
  const body = [`<rect width="${w}" height="${h}" fill="url(#habit-off)"/>`];
  habits.forEach((habit, r) => {
    const y = r * STEP;
    const colours = PALETTES[habit.color];
    const done = new Set(days[r]);
    const fills = new Map([...sickDays].map((d) => [d, SICK]));
    for (const s of streaksOf(days[r], habit.maxGap, today, sickDays)) {
      for (let d = s.start; d <= s.to; d++) fills.set(d, colours.gap); // inside a streak: its shade, sick or not
    }
    for (const d of done) fills.set(d, colours.done);
    for (const [d, fill] of fills) body.push(`<rect x="${x(d)}" y="${y}" width="${S}" height="${S}" rx="${R}" fill="${fill}"/>`);
  });

  const off = `<pattern id="habit-off" width="${STEP}" height="${STEP}" patternUnits="userSpaceOnUse"><rect width="${S}" height="${S}" rx="${R}" fill="#171717"/></pattern>`;
  return (
    `<svg class="habits-grid" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" data-start="${start}" data-days="${n}" aria-hidden="true">` +
    `<defs>${off}</defs>${body.join('')}</svg>`
  );
}

const escapeAttr = (s) => String(s).replace(/[&"<>]/g, (c) => `&#${c.charCodeAt(0)};`);

export function trackerFigure(data, today, { repo, branch, file }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<figure class="habits" data-repo="${escapeAttr(repo)}" data-branch="${escapeAttr(branch)}" data-file="${escapeAttr(file)}">
<div class="habits-scroll" tabindex="0" aria-label="habit tracker">${renderTracker(data, today)}</div>
<figcaption class="habits-info"><span></span><span></span></figcaption>
<script type="application/json" class="habits-data">${json}</script>
</figure>`;
}

// ---------- in the browser ----------

const TOKEN_KEY = 'habits-token';
const store = { data: null, remote: null, token: null, ops: new Map(), timer: 0, saving: false, again: false, fresh: false, status: '' };
let fig = null;

const readToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
const writeToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
};

export function initHabits() {
  store.token = readToken();
  mount();
  addEventListener('page:shown', mount);
  addEventListener('beforeunload', (e) => {
    if (!store.ops.size) return; // otherwise there are unsaved clicks: ask before leaving
    e.preventDefault();
    e.returnValue = '';
  });
}

function mount() {
  fig = document.querySelector('#content .habits');
  if (!fig) return;
  const { repo, branch, file } = fig.dataset;
  store.remote = { repo, branch, file };
  store.data ??= JSON.parse(fig.querySelector('.habits-data').textContent);
  draw(true);

  const scroller = fig.querySelector('.habits-scroll');
  let drag = null;
  // Editing: a long press marks the whole day sick (or not), instead of toggling one square.
  let press = null;
  let pressed = false;
  const cancelPress = () => {
    clearTimeout(press?.timer);
    press = null;
  };
  scroller.addEventListener('pointerdown', (e) => {
    showCell(e);
    pressed = false;
    if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, left: scroller.scrollLeft, moved: false };
    cancelPress();
    if (fig.classList.contains('editing') && e.button === 0) {
      const at = { clientX: e.clientX, clientY: e.clientY };
      press = { x: e.clientX, y: e.clientY, timer: setTimeout(() => ((pressed = true), (press = null), toggleSick(at)), 500) };
    }
  });
  scroller.addEventListener('pointerup', cancelPress);
  scroller.addEventListener('pointercancel', cancelPress);
  scroller.addEventListener('contextmenu', (e) => fig.classList.contains('editing') && e.preventDefault());
  scroller.addEventListener('pointermove', (e) => {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) cancelPress();
    if (drag && e.buttons === 1) {
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 4) drag.moved = true;
      if (drag.moved) scroller.scrollLeft = drag.left - dx;
    }
    showCell(e);
  });
  scroller.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && showCell(null));
  scroller.addEventListener('click', (e) => {
    const dragged = drag?.moved;
    drag = null;
    if (pressed) return void (pressed = false); // the long press already did its work
    if (!dragged) toggle(e);
  });

  if (store.token) {
    editing();
    if (!store.fresh) refresh();
  } else if (new URLSearchParams(location.search).has('edit')) {
    loginForm();
  }
}

function draw(toEnd) {
  const scroller = fig.querySelector('.habits-scroll');
  const fromRight = scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft;
  scroller.innerHTML = renderTracker(store.data, localToday());
  scroller.scrollLeft = toEnd ? scroller.scrollWidth : scroller.scrollWidth - scroller.clientWidth - fromRight;
}

function cellAt(e) {
  const svg = fig?.querySelector('.habits-grid');
  if (!e || !svg) return null;
  const box = svg.getBoundingClientRect();
  const col = Math.floor((e.clientX - box.left) / STEP);
  const row = Math.floor((e.clientY - box.top) / STEP);
  if (col < 0 || col >= +svg.dataset.days || row < 0 || row >= store.data.habits.length) return null;
  return { row, col, day: +svg.dataset.start + col };
}

function showCell(e) {
  const cell = cellAt(e);
  const [name, date] = fig.querySelectorAll('.habits-info span');
  const sick = cell && store.data.sick?.includes(isoOf(cell.day));
  name.textContent = cell ? (sick ? 'sick' : store.data.habits[cell.row].name) : '';
  date.textContent = cell
    ? new Date(cell.day * DAY).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })
    : '';
  const svg = fig.querySelector('.habits-grid');
  let ring = svg.querySelector('.habits-cursor');
  if (!ring) {
    ring = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    ring.setAttribute('class', 'habits-cursor');
    for (const [k, v] of [['width', S - 1], ['height', S - 1], ['rx', R]]) ring.setAttribute(k, v);
    svg.append(ring);
  }
  ring.style.display = cell ? '' : 'none';
  if (cell) {
    ring.setAttribute('x', cell.col * STEP + 0.5);
    ring.setAttribute('y', cell.row * STEP + 0.5);
  }
}

// ---------- editing ----------

function toggle(e) {
  if (!store.token || !fig.classList.contains('editing')) return;
  const cell = cellAt(e);
  if (!cell) return;
  const habit = store.data.habits[cell.row];
  const iso = isoOf(cell.day);
  const done = !habit.done.includes(iso);
  habit.done = done ? [...habit.done, iso].sort() : habit.done.filter((d) => d !== iso);
  store.ops.set(JSON.stringify([habit.name, iso]), done);
  draw(false);
  showCell(e);
  status('unsaved');
  clearTimeout(store.timer);
  store.timer = setTimeout(save, 1500); // one commit per burst of clicks
}

function toggleSick(e) {
  if (!store.token || !fig.classList.contains('editing')) return;
  const cell = cellAt(e);
  if (!cell) return;
  const iso = isoOf(cell.day);
  store.data.sick ??= [];
  const sick = !store.data.sick.includes(iso);
  store.data.sick = sick ? [...store.data.sick, iso].sort() : store.data.sick.filter((d) => d !== iso);
  store.ops.set(JSON.stringify([null, iso]), sick); // a null name means the day itself
  draw(false);
  showCell(e);
  status('unsaved');
  clearTimeout(store.timer);
  store.timer = setTimeout(save, 1500);
}

function applyOps(data, ops) {
  for (const [key, done] of ops) {
    const [name, iso] = JSON.parse(key);
    if (name === null) {
      data.sick = (data.sick ?? []).filter((d) => d !== iso);
      if (done) data.sick = [...data.sick, iso].sort();
      continue;
    }
    const habit = data.habits.find((h) => h.name === name);
    if (!habit) continue; // renamed or removed in the file meanwhile
    habit.done = habit.done.filter((d) => d !== iso);
    if (done) habit.done = [...habit.done, iso].sort();
  }
  return data;
}

const toBase64 = (text) => {
  let bin = '';
  for (const byte of new TextEncoder().encode(text)) bin += String.fromCharCode(byte);
  return btoa(bin);
};
const fromBase64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

async function github(method, body) {
  const { repo, branch, file } = store.remote;
  const url = `https://api.github.com/repos/${repo}/contents/${file}${method === 'GET' ? `?ref=${encodeURIComponent(branch)}` : ''}`;
  const res = await fetch(url, {
    method,
    cache: 'no-store',
    headers: {
      authorization: `Bearer ${store.token}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      ...(body && { 'content-type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw Object.assign(new Error(`GitHub said ${res.status}`), { status: res.status });
  return res.json();
}

async function pull() {
  const json = await github('GET');
  const text = fromBase64(json.content);
  return { sha: json.sha, text, data: parseHabits(text) };
}

// The site can be a deploy behind the file, so editing starts from what's on GitHub.
async function refresh() {
  try {
    const { data } = await pull();
    store.data = applyOps(data, store.ops);
    store.fresh = true;
    if (fig?.isConnected) draw(false);
  } catch (err) {
    failed(err);
  }
}

async function save() {
  if (!store.token) return; // logged out since the click
  if (store.saving) return void (store.again = true);
  store.saving = true;
  status('saving…');
  try {
    for (let attempt = 0; ; attempt++) {
      const sending = new Map(store.ops);
      const { sha, text, data } = await pull();
      applyOps(data, sending);
      const next = formatHabits(data);
      try {
        if (next !== text) {
          const { branch } = store.remote;
          await github('PUT', { message: `Log habits (${isoOf(localToday())})`, content: toBase64(next), sha, branch });
        }
      } catch (err) {
        if (err.status === 409 && attempt < 2) continue; // the file moved underneath us: merge again
        throw err;
      }
      for (const [key, done] of sending) if (store.ops.get(key) === done) store.ops.delete(key);
      store.data = applyOps(data, store.ops);
      if (fig?.isConnected) draw(false);
      break;
    }
    status(store.ops.size ? 'unsaved' : 'saved · live in a minute or so');
  } catch (err) {
    failed(err);
  } finally {
    store.saving = false;
    if (store.again) {
      store.again = false;
      save();
    }
  }
}

function failed(err) {
  if (err.status === 401 || err.status === 403 || err.status === 404) {
    status(`GitHub turned the token away (${err.status}). Log in again.`);
    writeToken(null);
    store.token = null;
    if (fig?.isConnected) {
      fig.classList.remove('editing');
      fig.querySelector('.habits-edit')?.remove();
      loginForm();
    }
  } else status(`couldn't reach GitHub (${err.message}); your clicks are kept, retrying on the next one`);
}

function status(text) {
  store.status = text;
  const el = fig?.querySelector('.habits-status');
  if (el) el.textContent = text;
}

function editing() {
  fig.classList.add('editing');
  fig.querySelector('.habits-login')?.remove();
  if (fig.querySelector('.habits-edit')) return;
  const line = document.createElement('p');
  line.className = 'habits-edit';
  line.innerHTML = 'editing · <button type="button">log out</button> <span class="habits-status"></span>';
  line.querySelector('.habits-status').textContent = store.status;
  line.querySelector('button').addEventListener('click', () => {
    if (store.ops.size && !confirm('Some clicks are not saved yet. Log out anyway?')) return;
    writeToken(null);
    clearTimeout(store.timer);
    Object.assign(store, { token: null, ops: new Map(), fresh: false, status: '' });
    fig.classList.remove('editing');
    line.remove();
  });
  fig.append(line);
}

function loginForm() {
  if (fig.querySelector('.habits-login')) return;
  const form = document.createElement('form');
  form.className = 'habits-login';
  form.innerHTML =
    '<input type="password" name="token" placeholder="GitHub token" autocomplete="off" spellcheck="false" aria-label="GitHub token"> <button>log in</button> <span class="habits-status"></span>';
  form.querySelector('.habits-status').textContent = store.status;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = form.token.value.trim();
    if (!token) return;
    store.token = token;
    status('checking…');
    try {
      const { data } = await pull();
      writeToken(token);
      store.data = applyOps(data, store.ops);
      store.fresh = true;
      status('');
      editing();
      draw(false);
    } catch (err) {
      store.token = null;
      status(err.status ? `GitHub turned that token away (${err.status})` : `couldn't reach GitHub (${err.message})`);
    }
  });
  fig.append(form);
}
