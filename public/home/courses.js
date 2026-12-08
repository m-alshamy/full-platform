const TPL_IDS = [
    'course-card',
    'course-image',
    'course-name',
    'course-about',
    'price-container',
    'course-open-btn',
    'course-sub-btn',
];

async function fetchOwnedCourses() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return [];

    const { data: purchases, error: purchasesError } = await supabaseClient
        .from('purchases')
        .select('course_id')
        .order('course_id', { ascending: false })
        .limit(2);

    if (purchasesError) {
        console.error('تعذر جلب المشتريات:', purchasesError.message);
        return [];
    }

    const ownedIds = new Set(purchases.map((p) => p.course_id));
    if (!ownedIds.size) return [];

    const { data: courses, error: coursesError } = await supabaseClient
        .from('courses')
        .select('id, name, image, about')
        .order('id', { ascending: false });

    if (coursesError) {
        console.error('تعذر جلب الكورسات:', coursesError.message);
        return [];
    }

    return courses.filter((course) => ownedIds.has(course.id));
}
async function fetchAllCourses() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return [];

    const { data: purchases, error: purchasesError } = await supabaseClient
        .from('purchases')
        .select('course_id')
        .order('course_id', { ascending: false });

    if (purchasesError) {
        console.error('تعذر جلب المشتريات:', purchasesError.message);
        return [];
    }

    const ownedIds = new Set(purchases.map((p) => p.course_id));
    if (!ownedIds.size) return [];

    const { data: courses, error: coursesError } = await supabaseClient
        .from('courses')
        .select('id, name, image, about')
        .order('id', { ascending: false });

    if (coursesError) {
        console.error('تعذر جلب الكورسات:', coursesError.message);
        return [];
    }

    return courses.filter((course) => ownedIds.has(course.id));
}

function toCssUrl(rawUrl) {
    if (!rawUrl) return '';
    try {
        const url = new URL(rawUrl, document.baseURI);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
        return `url("${url.href.replace(/["\\\n\r]/g, encodeURIComponent)}")`;
    } catch {
        return '';
    }
}

function buildCourseCard(template, course) {

    const fragment = template.content.cloneNode(true);
    const el = (id) => fragment.getElementById(id);

    el('course-name').textContent = course.name ?? '';
    el('course-about').textContent = course.about ?? '';
    el('price-container').hidden = true;

    const image = el('course-image');
    const cssUrl = toCssUrl(course.image);
    if (cssUrl) {
        image.style.backgroundImage = cssUrl;
    }

    el('course-sub-btn').remove();
    el('course-open-btn').classList.add('bg-thr-item/10', 'dark:bg-pri-item/15', 'dark:border-thr-item/40');
    el('course-open-btn').classList.replace('border-sec-bg/40', 'border-sec-item/40');

    const card = el('course-card');
    card.dataset.courseId = course.id;
    el('course-open-btn').dataset.courseId = course.id;

    TPL_IDS.forEach((id) => el(id)?.removeAttribute('id'));

    return fragment;
}

function renderCourses(courses) {
    const container = document.getElementById('container');
    const template = document.getElementById('courseTemplate');
    if (!container || !template) return;

    if (!courses.length) {
        const empty = document.createElement('p');
        empty.textContent = 'لا توجد كورسات مملوكة حالياً';
        container.replaceChildren(empty);
        return;
    }

    container.replaceChildren(
        ...courses.map((course) => buildCourseCard(template, course))
    );
}

async function refreshCourses(num) {
    if (num == 'all') {
        renderCourses(await fetchAllCourses());
    }
    if (num == 'owend') {
        renderCourses(await fetchOwnedCourses());
    }
}

function openCourse(courseId) {
    window.location.href = `/course?id=${courseId}`;
    console.log('open', courseId);
}

document.addEventListener('DOMContentLoaded', () => {
    refreshCourses('owend');

    document.getElementById('container')?.addEventListener('click', (e) => {
        const openBtn = e.target.closest('.enterBtn');
        if (openBtn) return openCourse(openBtn.dataset.courseId);
    });
});
