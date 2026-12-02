// Tab groups built from `<!-- tabs -->` blocks (scripts/build.mjs): clicking a tab, or the
// arrow keys on a focused one, shows its panel and hides the group's others.

export function initTabs() {
  mount();
  addEventListener('page:shown', mount);
}

function mount() {
  for (const group of document.querySelectorAll('#content .tabs')) {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    const select = (tab) => {
      for (const t of tabs) {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls'))?.classList.toggle('selected', on);
      }
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const next = tabs[(i + step + tabs.length) % tabs.length];
        select(next);
        next.focus();
      });
    });
  }
}
