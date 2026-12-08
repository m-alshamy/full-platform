const HOME_URL = window.SiteConfig.routes.home;
const LOGIN_URL = window.SiteConfig.routes.login;
const errorMessage = document.getElementById('error-message');
const submitBtn = document.getElementById('submit-btn');
const NAME_FIELDS = [
  ['fname', 'الاسم الأول'],
  ['sname', 'الاسم الثاني'],
  ['tname', 'الاسم الثالث'],
  ['lname', 'الاسم الأخير']
];
const PHONE_REGEX = /^01[0125]\d{8}$/;
let supabaseClient;
let currentUser;
let checking = false;

window.SiteSupabase.ready.then(function ([client]) {
  supabaseClient = client;
  client.auth.onAuthStateChange(function (_event, session) {
    if (!session) {
      window.location.href = LOGIN_URL;
      return;
    }
    setTimeout(function () { checkProfile(session.user); }, 0);
  });
}).catch(function (error) {
  showError(error.message);
  document.body.removeAttribute('hidden');
});

async function checkProfile(user) {
  if (checking) return;
  checking = true;

  const complete = await window.SiteAuth.hasCompleteProfile(supabaseClient, user.id);
  if (complete) {
    window.location.href = HOME_URL;
    return;
  }

  currentUser = user;
  document.body.removeAttribute('hidden');
}

function cleanArabicName(value) {
  return value.replace(/[^\u0621-\u063A\u0641-\u064A]/g, '');
}

function cleanPhone(value) {
  return value
    .replace(/[\u0660-\u0669]/g, function (digit) { return String(digit.charCodeAt(0) - 0x0660); })
    .replace(/\D/g, '')
    .replace(/^20(?=1)/, '0');
}

NAME_FIELDS.forEach(function ([id]) {
  window.SiteDom.get(id)?.addEventListener('input', function (event) {
    event.target.value = cleanArabicName(event.target.value);
  });
});

async function completeProfile() {
  if (!currentUser) return;
  const names = [];

  for (const [id, label] of NAME_FIELDS) {
    const name = cleanArabicName(window.SiteDom.get(id)?.value || '');
    if (name.length < 2) {
      showError(label + ': حروف عربية فقط وبدون مسافات');
      return;
    }
    names.push(name);
  }

  const phone = cleanPhone(window.SiteDom.get('phone')?.value || '');
  const parentPhone = cleanPhone(window.SiteDom.get('guardian-phone')?.value || '');
  if (!PHONE_REGEX.test(phone) || !PHONE_REGEX.test(parentPhone)) {
    showError('رقم الهاتف أو رقم ولي الأمر غير صحيح');
    return;
  }

  submitBtn.disabled = true;
  const { data, error } = await supabaseClient
    .from('user_data')
    .update({
      fullname: names.join(' '),
      phone: phone,
      parent_phone: parentPhone,
      level: window.SiteDom.get('grade')?.value,
      branch: window.SiteDom.get('section')?.value
    })
    .eq('id', currentUser.id)
    .select();

  if (error) {
    submitBtn.disabled = false;
    showError(error.message);
    return;
  }
  if (!data || data.length === 0) {
    submitBtn.disabled = false;
    showError('تعذر حفظ البيانات، حاول مرة أخرى');
    return;
  }

  showError('تم حفظ بياناتك بنجاح. يتم تحويلك الآن...', true);
  await supabaseClient.auth.refreshSession();
  window.location.href = HOME_URL;
}

async function logout() {
  await window.SiteAuth.signOut(supabaseClient);
}

function showError(message, isSuccess) {
  if (!errorMessage) return;
  errorMessage.textContent = message;
  errorMessage.classList.remove('hidden', 'text-red-500', 'text-green-500');
  errorMessage.classList.add(isSuccess ? 'text-green-500' : 'text-red-500');
}
