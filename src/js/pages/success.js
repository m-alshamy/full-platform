const POLL_INTERVAL_MS = 3000;
const MAX_ATTEMPTS = 15;
const sleep = function (ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); };

document.addEventListener('DOMContentLoaded', async function () {
  const statusTitle = window.SiteDom.get('statusTitle');
  const statusDesc = window.SiteDom.get('statusDesc');
  const show = function (title, color, desc) {
    statusTitle?.classList.remove('text-red-400', 'text-green-400', 'text-yellow-400');
    statusTitle?.classList.add(color);
    if (statusTitle) statusTitle.textContent = title;
    if (statusDesc) statusDesc.textContent = desc || '';
  };

  const txId = new URLSearchParams(window.location.search).get('tx');
  if (!txId) {
    show('عملية غير صالحة', 'text-red-500', 'لم يتم العثور على معرف عملية في الرابط.');
    return;
  }

  const [client] = await window.SiteSupabase.ready;
  const sessionResult = await client.auth.getSession();
  const session = sessionResult.data.session;
  if (!session) {
    show('يجب تسجيل الدخول', 'text-red-500', 'الرجاء تسجيل الدخول للتحقق من حالة العملية.');
    return;
  }

  const url = '/api/check-transaction?tx=' + encodeURIComponent(txId) + '&access_token=' + encodeURIComponent(session.access_token);
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url);
      const data = await response.json();
      if (data.status === 'completed') {
        show('تمت عملية الشحن بنجاح!', 'text-green-500', 'رصيدك الحالي: ' + data.balance + ' ج.م');
        return;
      }
      if (data.status !== 'pending') {
        show('تعذر التحقق', 'text-red-500', data.error || 'حدث خطأ غير متوقع.');
        return;
      }
      show('جاري تأكيد الدفع...', 'text-yellow-600', 'قد يستغرق ذلك بضع ثوانٍ.');
      await sleep(POLL_INTERVAL_MS);
    } catch (_) {
      show('تعذر التحقق', 'text-red-500', 'فشل الاتصال بالخادم.');
      return;
    }
  }
  show('لم يصل تأكيد الدفع بعد', 'text-yellow-600', 'إن كان المبلغ قد خُصم فسيُضاف إلى رصيدك تلقائيًا خلال دقائق.');
});
