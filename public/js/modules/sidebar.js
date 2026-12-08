(function (global) {
  const root = document.documentElement;
  const key = window.SiteConfig.storageKeys.sidebarCollapsed;

  function setCollapsed(collapsed, save = true) {
    if (collapsed) root.dataset.sbCollapsed = 'true';
    else delete root.dataset.sbCollapsed;
    const button = window.SiteDom.get('clpsBtn');
    button?.setAttribute('aria-expanded', String(!collapsed));
    if (save) {
      try { localStorage.setItem(key, String(collapsed)); } catch (_) {}
    }
  }

  global.SiteSidebar = {
    initDesktop() {
      let saved = false;
      try { saved = localStorage.getItem(key) === 'true'; } catch (_) {}
      setCollapsed(saved, false);

      const sidebar = window.SiteDom.get('sideBar');
      sidebar?.querySelectorAll('a').forEach((link) => {
        link.title = link.querySelector('span')?.textContent.trim() || '';
      });
      window.SiteDom.get('clpsBtn')?.addEventListener('click', () => {
        setCollapsed(root.dataset.sbCollapsed !== 'true');
      });
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('sb-ready')));
    },

    initMobile() {
      const panel = window.SiteDom.get('sideMenu');
      const backdrop = window.SiteDom.get('sideBlack');
      const toggle = () => {
        root.classList.toggle('portrait:overflow-y-hidden');
        panel?.classList.toggle('translate-x-full');
        panel?.classList.toggle('translate-x-0');
        backdrop?.classList.toggle('hidden');
      };
      window.SiteDom.get('menuBtn')?.addEventListener('click', toggle);
      backdrop?.addEventListener('click', toggle);
    },

    highlightActive() {
      const segments = location.pathname.split('/').filter(Boolean);
      if (segments.at(-1)?.includes('.')) segments.pop();
      const current = segments.at(-1);
      if (!current) return;
      window.SiteDom.getAll(`[data-route="${current}"]`).forEach((link) => {
        link.classList.add('bg-[var(--active-bg)]', 'border-r-6', 'text-pri-text');
      });
    }
  };
})(window);
