const SUPABASE_URL = 'https://whiiadjocmkppzfpbkeh.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndoaWlhZGpvY21rcHB6ZnBia2VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzOTk1NzQsImV4cCI6MjEwNDk3NTU3NH0.1IipeBlRqwehixssS-xCDTP0JB8Fj5ajBuKE8AVKlqA';

// مسارات التحويل (عدّلها لو اختلفت أسماء المجلدات عندك)
const HOME_URL = '../home';
const COMPLETE_URL = '/login/complete-login.html';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const errorMessage = document.getElementById('error-message');

let routing = false;

supabaseClient.auth.onAuthStateChange((event, session) => {
    if (session) {
        // لا نستدعي supabase مباشرة داخل هذه الدالة لتفادي تجمّد المكتبة
        setTimeout(() => routeUser(session.user), 0);
    } else {
        document.body.removeAttribute('hidden');
    }
});

// حساب مكتمل البيانات -> الرئيسية، غير مكتمل -> صفحة إكمال التسجيل
async function routeUser(user) {
    if (routing) return;
    routing = true;

    const { data, error } = await supabaseClient
        .from('user_data')
        .select('fullname')
        .eq('id', user.id)
        .maybeSingle();

    if (error) {
        routing = false;
        document.body.removeAttribute('hidden');
        showError(error.message);
        return;
    }

    window.location.href = (data && data.fullname) ? HOME_URL : COMPLETE_URL;
}

// ---------- تسجيل الدخول بجوجل ----------

// ---------- تسجيل الدخول بأي مزود خدمة (OAuth) ----------

async function loginWithProvider(provider, btnElement) {
    // تعطيل الزر الذي تم الضغط عليه لمنع التكرار
    // if (btnElement) btnElement.disabled = true;
    // تعطيل كل أزرار المصادقة في الصفحة
    document.querySelectorAll('.oauth-btn').forEach(btn => btn.disabled = true);

    const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: provider, // هنا نستخدم المتغير القادم من المعامل
        options: {
            redirectTo: window.location.origin + window.location.pathname
        }
    });

    if (error) {
        // إعادة تفعيل نفس الزر في حال حدوث خطأ
        if (btnElement) btnElement.disabled = false;
        showError(error.message);
    }
}

function showError(msg, isSuccess = false) {
    errorMessage.textContent = msg;
    errorMessage.classList.remove('hidden', 'text-red-500', 'text-green-500');
    errorMessage.classList.add(isSuccess ? 'text-green-500' : 'text-red-500');
}