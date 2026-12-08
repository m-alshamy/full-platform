(function (global) {
  global.SiteWallet = {
    init(options) {
      const settings = Object.assign({
        balanceId: 'walletBalance',
        rechargeButtonId: 'rechargeButton',
        amountId: 'rechargeAmount',
        errorId: 'rechargeError'
      }, options || {});

      async function getSession(client) {
        const result = await client.auth.getSession();
        if (result.error) throw result.error;
        return result.data.session;
      }

      async function fetchBalance(client) {
        const session = await getSession(client);
        if (!session) return;
        const { data, error } = await client
          .from('wallet')
          .select('balance')
          .eq('user_id', session.user.id)
          .maybeSingle();
        if (error) throw error;
        window.SiteDom.setText(settings.balanceId, data ? data.balance : 0, '0');
      }

      document.addEventListener('DOMContentLoaded', function () {
        window.SiteSupabase.ready.then(async function ([client]) {
          try { await fetchBalance(client); } catch (error) {
            window.SiteDom.setText(settings.balanceId, 0, '0');
            console.error('تعذر جلب رصيد المحفظة:', error);
          }

          const rechargeButton = window.SiteDom.get(settings.rechargeButtonId);
          const rechargeAmount = window.SiteDom.get(settings.amountId);
          const rechargeError = window.SiteDom.get(settings.errorId);

          rechargeButton?.addEventListener('click', async function () {
            rechargeError?.classList.add('hidden');
            const amount = Number(rechargeAmount?.value);
            if (!amount || amount <= 0) {
              if (rechargeError) {
                rechargeError.textContent = 'أدخل مبلغًا صحيحًا';
                rechargeError.classList.remove('hidden');
              }
              return;
            }

            const session = await getSession(client);
            if (!session) {
              window.location.href = window.SiteConfig.routes.landing;
              return;
            }

            rechargeButton.disabled = true;
            rechargeButton.textContent = 'تحقق...';

            try {
              const response = await fetch('/api/create-payment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ access_token: session.access_token, amount: amount })
              });
              const data = await response.json();
              if (data.redirect_url) window.location.href = data.redirect_url;
              else {
                rechargeError.textContent = data.error || 'تعذر بدء عملية الشحن';
                rechargeError.classList.remove('hidden');
                rechargeButton.disabled = false;
                rechargeButton.textContent = 'شحن';
              }
            } catch (_) {
              rechargeError.textContent = 'فشل الاتصال بالخادم';
              rechargeError.classList.remove('hidden');
              rechargeButton.disabled = false;
              rechargeButton.textContent = 'شحن';
            }
          });
        });
      });

      global.fetchWalletBalance = function () {
        return window.SiteSupabase.ready.then(function ([client]) { return fetchBalance(client); });
      };
    }
  };
})(window);
