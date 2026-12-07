const menuBtn = document.getElementById('menuBtn');
const sideNav = document.getElementById('sideMenu');
const sideBar = document.getElementById('sideBar');
const sideBlack = document.getElementById('sideBlack');
const main = document.querySelector('main')
const root = document.querySelector('html')
const modeBtns = document.querySelectorAll('.modeBtn')
const clpsBtn = document.getElementById('clpsBtn');
const THEME_KEY = 'theme';
const systemThemeBtn = document.getElementById('systemThemeBtn');
const backButton = document.getElementById('backBtn');

if (backButton) {
  backButton.addEventListener('click', () => {
    const referrer = document.referrer;
    const currentHost = window.location.hostname;

    if (referrer) {
      try {
        const referrerHost = new URL(referrer).hostname;

        if (referrerHost === currentHost) {
          window.history.back();
          return;
        }
      } catch (error) {
        console.error('Invalid URL:', error);
      }
    }

    window.location.href = '/';
  });
}

const SB_KEY = 'sidebarCollapsed';

function setCollapsed(collapsed, save = true) {
  if (collapsed) root.dataset.sbCollapsed = 'true';
  else delete root.dataset.sbCollapsed;

  clpsBtn?.setAttribute('aria-expanded', String(!collapsed));
  if (save) {
    try { localStorage.setItem(SB_KEY, collapsed); } catch (e) { }
  }
}

function toggleCollapse() {
  setCollapsed(root.dataset.sbCollapsed !== 'true');
}

function initSidebarState() {
  let saved = false;
  try { saved = localStorage.getItem(SB_KEY) === 'true'; } catch (e) { }
  setCollapsed(saved, false);

  sideBar?.querySelectorAll('a').forEach(a => {
    a.title = a.querySelector('span')?.textContent.trim() ?? '';
  });

  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('sb-ready')));
}

function toggleSideMenu() {
  root.classList.toggle('portrait:overflow-y-hidden');
  sideNav.classList.toggle('translate-x-full');
  sideNav.classList.toggle('translate-x-0');
  sideBlack.classList.toggle('hidden');
}
function getSavedTheme() {
  try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
}

function saveTheme(theme) {
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) { }
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  root.classList.toggle('dark', isDark);

}

function toggleMode() {
  const next = root.classList.contains('dark') ? 'light' : 'dark';
  applyTheme(next);
  saveTheme(next);
}

applyTheme(getSavedTheme() || (root.classList.contains('dark') ? 'dark' : 'light'));

window.addEventListener('storage', (e) => {
  if (e.key === THEME_KEY) applyTheme(e.newValue);
});

menuBtn?.addEventListener('click', toggleSideMenu);
sideBlack?.addEventListener('click', toggleSideMenu);

document.addEventListener("DOMContentLoaded", function () {
  AOS.init({

    offset: 150,

    duration: 1000,

    delay: 100,

    once: true
  });
});

function highlightActiveMenu() {

  const segments = location.pathname.split('/').filter(Boolean);
  if (segments.at(-1)?.includes('.')) segments.pop();

  const currentPath = segments.at(-1);
  if (!currentPath) return;

  const activeLinks = document.querySelectorAll(`[data-route="${currentPath}"]`);

  activeLinks.forEach(link => {
    link.classList.add('bg-[var(--active-bg)]', 'border-r-6', 'text-pri-text');
  });
}

highlightActiveMenu();
initSidebarState();
