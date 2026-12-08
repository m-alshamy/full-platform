window.SiteSupabase.ready.then(function ([supabaseClient, supabasePublic]) {
  globalThis.supabaseClient = supabaseClient;
  globalThis.supabasePublic = supabasePublic;
  globalThis.SiteSupabase.privateClient = supabaseClient;
  globalThis.SiteSupabase.publicClient = supabasePublic;

  supabaseClient.auth.onAuthStateChange(function (event, session) {
    if (!session) {
      window.SiteAuth.redirect(event === 'SIGNED_OUT'
        ? window.SiteConfig.routes.landing
        : window.SiteConfig.routes.login);
      return;
    }
    document.body?.removeAttribute('hidden');
  });

  globalThis.logout = function () {
    return window.SiteAuth.signOut(supabaseClient);
  };
}).catch(function (error) {
  console.error(error);
});
