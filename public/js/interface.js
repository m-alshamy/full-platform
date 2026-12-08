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

window.SiteTheme?.init();
window.SiteSidebar?.initDesktop();
window.SiteSidebar?.initMobile();

document.addEventListener("DOMContentLoaded", function () {
  AOS.init({

    offset: 150,

    duration: 1000,

    delay: 100,

    once: true
  });
});

window.SiteSidebar?.highlightActive();
