// Tab groups built from `<!-- tabs -->` blocks (scripts/build.mjs): clicking a tab, or the
// arrow keys on a focused one, shows its panel and hides the group's others.
//
// The row of tabs never wraps. When they don't all fit (a phone), the last ones are tucked
// into a menu behind a three-line button at the row's right end; the selected tab always
// stays in the row.

const lines = `<svg viewBox="0 0 16 12" width="16" height="12" aria-hidden="true"><path d="M1 1.5h14M1 6h14M1 10.5h14" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" fill="none"/></svg>`;
let observers = [];

export function initTabs() {
  mount();
  addEventListener('page:shown', mount);
}

function mount() {
  observers.forEach((o) => o.disconnect());
  observers = [];
  for (const group of document.querySelectorAll('#content .tabs')) setUp(group);
}

function setUp(group) {
  const list = group.querySelector('.tab-list');
  const tabs = [...list.querySelectorAll('[role="tab"]')];

  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'tab-more';
  more.hidden = true;
  more.setAttribute('aria-label', 'more tabs');
  more.setAttribute('aria-haspopup', 'true');
  more.setAttribute('aria-expanded', 'false');
  more.innerHTML = lines;
  const menu = document.createElement('div');
  menu.className = 'tab-menu';
  menu.hidden = true;
  const items = tabs.map((tab) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.innerHTML = tab.innerHTML;
    item.addEventListener('click', () => {
      openMenu(false);
      select(tab);
      tab.focus();
    });
    menu.append(item);
    return item;
  });
  list.append(more, menu);

  const openMenu = (open) => {
    menu.hidden = !open;
    more.setAttribute('aria-expanded', String(open));
    // Open under the button, but never past the row's right edge.
    if (open) menu.style.left = `${Math.max(0, Math.min(more.offsetLeft, list.clientWidth - menu.offsetWidth))}px`;
  };
  more.addEventListener('click', () => openMenu(menu.hidden));
  document.addEventListener('click', (e) => {
    if (!menu.hidden && !list.contains(e.target)) openMenu(false);
  });
  list.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      openMenu(false);
      more.focus();
    }
  });

  // Show every tab, then hide the last unselected ones until the row fits.
  const fit = () => {
    tabs.forEach((t) => (t.hidden = false));
    more.hidden = true;
    if (list.scrollWidth <= list.clientWidth) {
      openMenu(false);
      return;
    }
    more.hidden = false;
    for (const t of [...tabs].reverse()) {
      if (list.scrollWidth <= list.clientWidth) break;
      if (t.getAttribute('aria-selected') !== 'true') t.hidden = true;
    }
    tabs.forEach((t, i) => (items[i].hidden = !t.hidden));
  };

  const select = (tab) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls'))?.classList.toggle('selected', on);
    }
    fit();
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const i = tabs.indexOf(tab);
      const next = tabs[(i + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });

  const observer = new ResizeObserver(fit);
  observer.observe(list);
  observers.push(observer);
  document.fonts?.ready.then(fit); // widths change once the font arrives
  fit();
}
