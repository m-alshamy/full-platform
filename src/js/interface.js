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


// تهيئة الموديولات المشتركة فقط؛ المنطق التفصيلي بملفات قابلة لإعادة الاستخدام.
window.SiteTheme?.init();
window.SiteSidebar?.initDesktop();
window.SiteSidebar?.initMobile();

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

window.SiteSidebar?.highlightActive();