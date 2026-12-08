window.loginWithProvider = function (provider, button) {
  const errorMessage = document.getElementById('error-message');
  if (errorMessage) errorMessage.classList.add('hidden');

  window.SiteSupabase.ready.then(function ([client]) {
    return window.SiteAuth.signInWithProvider(client, provider, button);
  }).then(function (result) {
    if (result?.error) {
      if (button) button.disabled = false;
      if (errorMessage) {
        errorMessage.textContent = 'تعذر تسجيل الدخول: ' + result.error.message;
        errorMessage.classList.remove('hidden');
      }
      console.error(result.error);
    }
  }).catch(function (error) {
    if (button) button.disabled = false;
    if (errorMessage) {
      errorMessage.textContent = 'تعذر الاتصال بخدمة تسجيل الدخول';
      errorMessage.classList.remove('hidden');
    }
    console.error(error);
  });
};

window.SiteSupabase.ready.then(function ([client]) {
  client.auth.onAuthStateChange(function (_event, session) {
    if (!session) {
      document.body.removeAttribute('hidden');
      return;
    }
    setTimeout(async function () {
      try {
        const complete = await window.SiteAuth.hasCompleteProfile(client, session.user.id);
        window.SiteAuth.redirect(complete ? window.SiteConfig.routes.home : window.SiteConfig.routes.completeProfile);
      } catch (error) {
        document.body.removeAttribute('hidden');
        console.error(error);
      }
    }, 0);
  });
}).catch(function (error) {
  console.error(error);
  document.body.removeAttribute('hidden');
});
