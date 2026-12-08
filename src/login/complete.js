const SUPABASE_URL = 'https://whiiadjocmkppzfpbkeh.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndoaWlhZGpvY21rcHB6ZnBia2VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzOTk1NzQsImV4cCI6MjEwNDk3NTU3NH0.1IipeBlRqwehixssS-xCDTP0JB8Fj5ajBuKE8AVKlqA';

// مسارات التحويل (عدّلها لو اختلفت أسماء المجلدات عندك)
const HOME_URL = '../home';
const LOGIN_URL = '/login/';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const errorMessage = document.getElementById('error-message');
const submitBtn = document.getElementById('submit-btn');

let currentUser = null;
let checking = false;

supabaseClient.auth.onAuthStateChange((event, session) => {
    if (!session) {
        // لا توجد جلسة: العودة لصفحة تسجيل الدخول
        window.location.href = LOGIN_URL;
        return;
    }
    // لا نستدعي supabase مباشرة داخل هذه الدالة لتفادي تجمّد المكتبة
    setTimeout(() => checkProfile(session.user), 0);
});

// لو بياناته مكتملة بالفعل -> الرئيسية، وإلا نعرض النموذج
async function checkProfile(user) {
    if (checking) return;
    checking = true;

    const { data, error } = await supabaseClient
        .from('user_data')
        .select('fullname')
        .eq('id', user.id)
        .maybeSingle();

    if (error) {
        checking = false;
        document.body.removeAttribute('hidden');
        showError(error.message);
        return;
    }

    if (data && data.fullname) {
        window.location.href = HOME_URL;
        return;
    }

    currentUser = user;
    document.body.removeAttribute('hidden');
}

// ---------- تنظيف المدخلات ----------

const NAME_FIELDS = [
    ['fname', 'الاسم الأول'],
    ['sname', 'الاسم الثاني'],
    ['tname', 'الاسم الثالث'],
    ['lname', 'الاسم الأخير'],
];

// حروف عربية فقط: يحذف المسافات والأرقام والرموز والتشكيل والتطويل وأي حرف غير عربي
function cleanArabicName(value) {
    return value.replace(/[^\u0621-\u063A\u0641-\u064A]/g, '');
}

// رقم مصري: يحوّل الأرقام الهندية (٠-٩) إلى لاتينية، يحذف كل ما ليس رقماً، ويحوّل 20+ إلى 0
function cleanPhone(value) {
    return value
        .replace(/[\u0660-\u0669]/g, (d) => d.charCodeAt(0) - 0x0660)
        .replace(/\D/g, '')
        .replace(/^20(?=1)/, '0');
}
const PHONE_REGEX = /^01[0125]\d{8}$/;

// منع الأحرف غير المسموحة أثناء الكتابة واللصق في حقول الاسم
NAME_FIELDS.forEach(([id]) => {
    document.getElementById(id).addEventListener('input', (e) => {
        e.target.value = cleanArabicName(e.target.value);
    });
});

// ---------- حفظ البيانات ----------

async function completeProfile() {
    if (!currentUser) return;

    // الاسم الرباعي: كل حقل كلمة عربية واحدة بدون مسافات
    const names = [];
    for (const [id, label] of NAME_FIELDS) {
        const name = cleanArabicName(document.getElementById(id).value);
        if (name.length < 2) {
            showError(`${label}: حروف عربية فقط وبدون مسافات`);
            return;
        }
        names.push(name);
    }

    const phone = cleanPhone(document.getElementById('phone').value);
    const parentPhone = cleanPhone(document.getElementById('guardian-phone').value);

    if (!PHONE_REGEX.test(phone)) {
        showError('رقم الهاتف غير صحيح');
        return;
    }
    if (!PHONE_REGEX.test(parentPhone)) {
        showError('رقم هاتف ولي الأمر غير صحيح');
        return;
    }

    submitBtn.disabled = true;

    // مفاتيح البيانات = أسماء أعمدة القاعدة
    const { data, error } = await supabaseClient
        .from('user_data')
        .update({
            fullname: names.join(' '),
            phone: phone,
            parent_phone: parentPhone,
            level: document.getElementById('grade').value,
            branch: document.getElementById('section').value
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
    await supabaseClient.auth.refreshSession();   // السطر الجديد
    window.location.href = HOME_URL;
}

async function logout() {
    await supabaseClient.auth.signOut();
}

function showError(msg, isSuccess = false) {
    errorMessage.textContent = msg;
    errorMessage.classList.remove('hidden', 'text-red-500', 'text-green-500');
    errorMessage.classList.add(isSuccess ? 'text-green-500' : 'text-red-500');
}