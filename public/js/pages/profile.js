document.addEventListener('DOMContentLoaded', async function () {
  const [client] = await window.SiteSupabase.ready;
  const setText = function (id, value) { window.SiteDom.setText(id, value); };
  try {
    const sessionResult = await client.auth.getSession();
    const session = sessionResult.data.session;
    if (sessionResult.error || !session) return;

    setText('header_email', session.user.email);
    const metadata = session.user.user_metadata || {};
    const avatarUrl = metadata.avatar_url || metadata.picture;
    const userImage = window.SiteDom.get('user_img');
    if (avatarUrl && userImage) {
      userImage.referrerPolicy = 'no-referrer';
      userImage.onerror = function () { userImage.onerror = null; userImage.src = '../img/default_user.webp'; };
      userImage.src = avatarUrl.replace(/=s\d+(-c)?$/, '=s192-c');
    }

    const { data, error } = await client.from('user_data')
      .select('fullname, phone, branch, parent_phone, level')
      .eq('id', session.user.id).maybeSingle();
    if (error) throw error;
    if (!data) return;

    setText('header_name', data.fullname);
    setText('acc_fullname', data.fullname);
    setText('acc_phone', data.phone);
    setText('acc_parent_phone', data.parent_phone);
    setText('acc_level', data.level);
    setText('acc_branch', data.branch);
  } catch (error) {
    console.error('فشل جلب بيانات الحساب:', error);
  }
});
