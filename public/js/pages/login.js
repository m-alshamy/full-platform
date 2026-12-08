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
