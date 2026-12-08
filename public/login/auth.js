const SUPABASE_URL = 'https://whiiadjocmkppzfpbkeh.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndoaWlhZGpvY21rcHB6ZnBia2VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzOTk1NzQsImV4cCI6MjEwNDk3NTU3NH0.1IipeBlRqwehixssS-xCDTP0JB8Fj5ajBuKE8AVKlqA';

const HOME_URL = '../home';
const COMPLETE_URL = '/login/complete-login.html';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const errorMessage = document.getElementById('error-message');
const googleBtn = document.getElementById('google-btn');

let routing = false;

supabaseClient.auth.onAuthStateChange((event, session) => {
    if (session) {

        setTimeout(() => routeUser(session.user), 0);
    } else {
        document.body.removeAttribute('hidden');
    }
});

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

async function loginWithProvider(provider, btnElement) {

    if (btnElement) btnElement.disabled = true;

    const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: provider,
        options: {
            redirectTo: window.location.origin + window.location.pathname
        }
    });

    if (error) {

        if (btnElement) btnElement.disabled = false;
        showError(error.message);
    }
}

function showError(msg, isSuccess = false) {
    errorMessage.textContent = msg;
    errorMessage.classList.remove('hidden', 'text-red-500', 'text-green-500');
    errorMessage.classList.add(isSuccess ? 'text-green-500' : 'text-red-500');
}
