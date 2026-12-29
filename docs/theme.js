// Apply the saved palette before the first paint, even on a cold page load.
(() => {
  const root = document.documentElement;
  const key = 'imvml-bench.theme';
  const system = matchMedia('(prefers-color-scheme: dark)');
  let preference, button;

  function render() {
    const theme = preference || (system.matches ? 'dark' : 'light');
    root.dataset.theme = theme;
    if (!button) return;
    const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    button.setAttribute('aria-label', label);
    button.title = label;
  }
  function restore() {
    try {
      const saved = localStorage.getItem(key);
      preference = saved === 'light' || saved === 'dark' ? saved : null;
    } catch { /* Storage may be disabled. Keep this tab's choice. */ }
    render();
  }
  restore();
  document.addEventListener('DOMContentLoaded', () => {
    button = document.getElementById('theme');
    if (!button) return;
    render();
    button.hidden = false;
    button.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      render();
      try { localStorage.setItem(key, preference); } catch {}
    });
  });
  system.addEventListener('change', render);
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) restore();
  });
  window.addEventListener('pageshow', e => { if (e.persisted) restore(); });
})();
