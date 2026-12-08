(function (global) {
  global.purchaseCourse = async function (courseId, buttonElement) {
    const [client] = await window.SiteSupabase.ready;
    const sessionResult = await client.auth.getSession();
    const session = sessionResult.data.session;

    if (!session) {
      window.location.href = window.SiteConfig.routes.landing;
      return;
    }

    const originalText = buttonElement?.textContent;
    if (buttonElement) {
      buttonElement.disabled = true;
      buttonElement.textContent = 'جاري الشراء...';
    }

    try {
      const response = await fetch('/api/purchase-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_token: session.access_token, course_id: courseId })
      });
      const data = await response.json();

      if (data.success) {
        alert('تم الشراء بنجاح');
        if (typeof global.fetchWalletBalance === 'function') global.fetchWalletBalance();
        if (typeof global.refreshCourses === 'function') global.refreshCourses();
      } else {
        alert(data.error || 'تعذر إتمام الشراء');
      }
    } catch (_) {
      alert('فشل الاتصال بالخادم');
    } finally {
      if (buttonElement) {
        buttonElement.disabled = false;
        buttonElement.textContent = originalText;
      }
    }
  };
})(window);
