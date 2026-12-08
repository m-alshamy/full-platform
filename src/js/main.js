const SUPABASE_URL = 'https://whiiadjocmkppzfpbkeh.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndoaWlhZGpvY21rcHB6ZnBia2VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzOTk1NzQsImV4cCI6MjEwNDk3NTU3NH0.1IipeBlRqwehixssS-xCDTP0JB8Fj5ajBuKE8AVKlqA';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const HOME_URL = '/home/';
const LOGIN_URL = '/login/';
const COMPLETE_URL = '/login/complete-login';

let routing = false;

// توحيد المسار: يزيل index.html و .html والشرطة الأخيرة
function normalize(path) {
    return path
        .replace(/\/index\.html$/, '/')
        .replace(/\.html$/, '')
        .replace(/(.)\/$/, '$1');
}
const currentPath = () => normalize(window.location.pathname);
const isAt = (url) => currentPath() === normalize(url);

function go(url) {
    window.location.replace(url);
}

supabaseClient.auth.onAuthStateChange((event, session) => {
    if (!session) {
        const target = (event === 'SIGNED_OUT') ? '/' : LOGIN_URL;
        // إذا كان الزائر في الصفحة المناسبة بدون جلسة: أظهر الصفحة ولا تحوّل
        if (isAt(LOGIN_URL) || isAt(target)) {
            document.body?.removeAttribute('hidden');
        } else {
            go(target);
        }
        return;
    }

    if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') {
        // setTimeout لتجنب استدعاء Supabase داخل الـ callback مباشرة
        setTimeout(() => routeUser(session.user), 0);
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
            if (typeof showError === 'function') showError(error.message);
            return;
        }

        const isComplete = Boolean(data && data.fullname);

        if (isComplete && !currentPath().startsWith('/home')) {
            go(HOME_URL);
        } else if (!isComplete && !isAt(COMPLETE_URL)) {
            go(COMPLETE_URL);
        } else {
            routing = false;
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