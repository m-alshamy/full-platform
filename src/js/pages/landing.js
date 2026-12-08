window.SiteSupabase.ready.then(function ([client]) {
  client.auth.onAuthStateChange(function (_event, session) {
    if (session) window.location.href = window.SiteConfig.routes.home;
    else document.body.removeAttribute('hidden');
  });
}).catch(function (error) {
  console.error(error);
  document.body.removeAttribute('hidden');
});
