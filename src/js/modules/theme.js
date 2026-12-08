(function (global) {
  const root = document.documentElement;
  const key = window.SiteConfig.storageKeys.theme;

  function getSaved() {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }

  function apply(theme) {
    root.classList.toggle('dark', theme === 'dark');
  }

  global.SiteTheme = {
    init() {
      apply(getSaved() || (root.classList.contains('dark') ? 'dark' : 'light'));
      window.SiteDom.getAll('.modeBtn').forEach((button) => {
        button.addEventListener('click', () => {
          const next = root.classList.contains('dark') ? 'light' : 'dark';
          apply(next);
          try { localStorage.setItem(key, next); } catch (_) {}
        });
      });
      window.addEventListener('storage', (event) => {
        if (event.key === key) apply(event.newValue);
      });
    }
  };
})(window);
