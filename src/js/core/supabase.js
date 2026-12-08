(function (global) {
  let configPromise;

  function loadConfig() {
    if (!configPromise) {
      configPromise = fetch('/api/public-config', { headers: { Accept: 'application/json' } })
        .then(function (response) {
          if (!response.ok) throw new Error('تعذر تحميل إعدادات Supabase العامة');
          return response.json();
        });
    }
    return configPromise;
  }

  async function createPrivateClient() {
    const config = await loadConfig();
    return global.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
  }

  async function createPublicClient() {
    const config = await loadConfig();
    return global.supabase.createClient(window.location.origin, config.supabaseAnonKey);
  }

  const privatePromise = createPrivateClient();
  const publicPromise = createPublicClient();

  global.SiteSupabase = {
    createPrivateClient,
    createPublicClient,
    ready: Promise.all([privatePromise, publicPromise]).then(function (clients) {
      global.SiteSupabase.privateClient = clients[0];
      global.SiteSupabase.publicClient = clients[1];
      global.supabaseClient = clients[0];
      global.supabasePublic = clients[1];
      return clients;
    }),
    getPrivate() {
      return privatePromise;
    },
    getPublic() {
      return publicPromise;
    },
    privateClient: null,
    publicClient: null
  };
})(window);
