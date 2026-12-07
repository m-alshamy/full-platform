// تحديد العناصر من شجرة الوثيقة
const menuBtn = document.getElementById('menuBtn');
const sideNav = document.getElementById('sideMenu');
const sideBar = document.getElementById('sideBar');
const sideBlack = document.getElementById('sideBlack');
const main = document.querySelector('main')
const root = document.querySelector('html')
const modeBtns = document.querySelectorAll('.modeBtn')
const clpsBtn = document.getElementById('clpsBtn');
const THEME_KEY = 'theme'; // 'dark' أو 'light'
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


// ===== الشريط الجانبي =====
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

// دالة للتبديل بين حالات إظهار وإخفاء القائمة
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

// تطبيق الوضع على الصفحة وعلى الأزرار (بدون حفظ)
function applyTheme(theme) {
  const isDark = theme === 'dark';
  root.classList.toggle('dark', isDark);
  // modeBtns.forEach(btn => btn.classList.toggle('justify-end', isDark));
}

function toggleMode() {
  const next = root.classList.contains('dark') ? 'light' : 'dark';
  applyTheme(next);
  saveTheme(next);
}
// مزامنة الأزرار مع الوضع المحفوظ عند التحميل
applyTheme(getSavedTheme() || (root.classList.contains('dark') ? 'dark' : 'light'));

// مزامنة الوضع بين التبويبات المفتوحة
window.addEventListener('storage', (e) => {
  if (e.key === THEME_KEY) applyTheme(e.newValue);
});

// تشغيل الكود عند تحميل الصفحة
menuBtn?.addEventListener('click', toggleSideMenu);
sideBlack?.addEventListener('click', toggleSideMenu);

document.addEventListener("DOMContentLoaded", function () {
  AOS.init({
    // المسافة بالبكسل من العنصر الأصلي لبدء الحركة
    offset: 150,
    // مدة الحركة بالملي ثانية
    duration: 1000,

    delay: 100,
    // تحديد ما إذا كانت الحركة ستحدث مرة واحدة فقط أم في كل مرة يتم التمرير فيها
    once: true
  });
});

function highlightActiveMenu() {
  // جلب أجزاء الرابط وتصفيتها
  const segments = location.pathname.split('/').filter(Boolean);
  if (segments.at(-1)?.includes('.')) segments.pop();

  // استخراج اسم المسار الأخير مباشرة
  const currentPath = segments.at(-1);
  if (!currentPath) return;

  // استهداف جميع الروابط التي تحمل نفس قيمة المسار المباشر
  const activeLinks = document.querySelectorAll(`[data-route="${currentPath}"]`);

  // تطبيق التنسيقات على العناصر المطابقة
  activeLinks.forEach(link => {
    link.classList.add('bg-[var(--active-bg)]', 'border-r-6', 'text-pri-text');
  });
}

// تنفيذ الدالة
highlightActiveMenu();
initSidebarState();