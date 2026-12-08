(function (global) {
  const config = window.SiteConfig;

  global.SiteAuth = {
    redirect(path) {
      if (window.location.pathname !== path) window.location.href = path;
    },

    async getSession(client) {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      return data.session;
    },

    async signInWithProvider(client, provider, button) {
      if (button) button.disabled = true;
      const redirectTo = new URL('/login/', window.location.origin).href;
      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: { redirectTo }
      });
      if (error && button) button.disabled = false;
      return { error };
    },

    async signOut(client) {
      return client.auth.signOut();
    },

    async hasCompleteProfile(client, userId) {
      const { data, error } = await client
        .from('user_data')
        .select('fullname')
        .eq('id', userId)
        .maybeSingle();
      if (error) throw error;
      return Boolean(data && data.fullname);
    },

    async routeBySession(client, options = {}) {
      const session = await this.getSession(client);
      if (!session) {
        if (options.requireSession) this.redirect(config.routes.login);
        return null;
      }
      if (options.requireProfile) {
        const complete = await this.hasCompleteProfile(client, session.user.id);
        if (!complete) this.redirect(config.routes.completeProfile);
      }
      return session;
    }
  };
})(window);
