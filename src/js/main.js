const SUPABASE_URL = 'https://whiiadjocmkppzfpbkeh.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndoaWlhZGpvY21rcHB6ZnBia2VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzOTk1NzQsImV4cCI6MjEwNDk3NTU3NH0.1IipeBlRqwehixssS-xCDTP0JB8Fj5ajBuKE8AVKlqA';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
// في interface.js، جنب تعريف supabaseClient الموجود بالفعل
const supabasePublic = supabase.createClient( // unused
    window.location.origin,
    SUPABASE_KEY    // نفس المفتاح اللي بتستخدمه في supabaseClient
);

let routing = false;
const HOME_URL = '../home';
const COMPLETE_URL = '/login/complete-login.html';

// حارس الجلسة: بدون جلسة نشطة يُحوَّل الزائر لصفحة الدخول.
// يجب أن يبقى هذا الـ callback بسيطاً ولا يرمي أي خطأ: أي استثناء داخله
// يجعل المكتبة تستدعيه مرة ثانية بجلسة فارغة فيحدث التحويل لصفحة الدخول.
supabaseClient.auth.onAuthStateChange((event, session) => {
    if (!session) {
        const target = (event === 'SIGNED_OUT') ? '/' : '../login';
        if (!window.location.pathname.endsWith('login') && window.location.pathname !== target) {
            window.location.href = target;
        }
        return;
    }

    // التحقق من اكتمال البيانات عند تحميل الجلسة أو تسجيل الدخول
    if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') {
        routeUser(session.user);
    }
});

async function routeUser(user) {
    if (routing) return;
    routing = true;

    try {
        const { data, error } = await supabaseClient
            .from('user_data')
            .select('fullname')
            .eq('id', user.id)
            .maybeSingle();

        if (error) {
            routing = false;
            document.body?.removeAttribute('hidden');
            if (typeof showError === 'function') {
                showError(error.message);
            }
            return;
        }

        const isComplete = Boolean(data && data.fullname);
        const currentPath = window.location.pathname;

        // التوجيه فقط إذا لم يكن المستخدم في الوجهة الصحيحة بالفعل لتجنب التكرار اللانهائي
        if (isComplete && !currentPath.includes('home')) {
            window.location.href = HOME_URL;
        } else if (!isComplete && !currentPath.includes('complete-login.html')) {
            window.location.href = COMPLETE_URL;
        } else {
            // إزالة الإخفاء فقط بعد التأكد من الجلسة واكتمال البيانات وأن المستخدم في الصفحة الصحيحة
            document.body?.removeAttribute('hidden');
        }
    } catch (err) {
        routing = false;
        console.error('Routing error:', err.message);
    }
}

async function logout() {
    await supabaseClient.auth.signOut();
}