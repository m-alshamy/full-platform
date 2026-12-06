const TPL_IDS = [
    'course-card',
    'course-image',
    'course-name',
    'course-about',
    'price-container',
    'course-price',
    'course-open-btn',
    'course-sub-btn',
];

const COURSE_COLUMNS = 'id, name, image, about, price';

async function fetchOwnedIds() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return new Set();

    const { data, error } = await supabaseClient
        .from('purchases')
        .select('course_id');

    if (error) {
        console.error('تعذر جلب المشتريات:', error.message);
        return new Set();
    }
    return new Set(data.map((p) => p.course_id));
}

async function fetchCourses(limit) {
    let query = supabasePublic
        .from('courses')
        .select(COURSE_COLUMNS)
        .order('id', { ascending: false });

    if (limit) query = query.limit(limit);

    const [{ data: courses, error }, ownedIds] = await Promise.all([
        query,
        fetchOwnedIds(),
    ]);

    if (error) {
        console.error('تعذر جلب الكورسات:', error.message);
        return [];
    }

    return courses.map((course) => ({ ...course, owned: ownedIds.has(course.id) }));
}

const fetchLatestCourses = () => fetchCourses(4);
const fetchAllCourses = () => fetchCourses();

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

    const image = el('course-image');
    const cssUrl = toCssUrl(course.image);
    if (cssUrl) {
        image.style.backgroundImage = cssUrl;
    }

    const priceBox = el('price-container');
    const subBtn = el('course-sub-btn');

    if (course.owned) {

        priceBox.hidden = true;
        subBtn.remove();
        el('course-open-btn').classList.add('bg-thr-item/10', 'dark:bg-pri-item/20', 'dark:border-thr-item/40');
        el('course-open-btn').classList.replace('border-sec-bg/40', 'border-sec-item/40');
    } else {

        priceBox.hidden = false;
        el('course-price').textContent = course.price ?? '';
        subBtn.dataset.courseId = course.id;
    }

    el('course-card').dataset.courseId = course.id;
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
        empty.textContent = 'لا توجد كورسات حالياً';
        container.replaceChildren(empty);
        return;
    }

    container.replaceChildren(
        ...courses.map((course) => buildCourseCard(template, course))
    );
}

let currentMode = 'latest';

async function refreshCourses(mode = currentMode) {
    currentMode = mode;
    if (mode === 'all') renderCourses(await fetchAllCourses());
    else renderCourses(await fetchLatestCourses());
}

document.addEventListener('DOMContentLoaded', () => {
    refreshCourses('latest');

    document.getElementById('container')?.addEventListener('click', (e) => {
        const subBtn = e.target.closest('.subBtn');
        if (subBtn) return purchaseCourse(subBtn.dataset.courseId, subBtn);

        const openBtn = e.target.closest('.enterBtn');
        if (openBtn) return openCourse(openBtn.dataset.courseId);
    });
});

function openCourse(courseId) {
    window.location.href = `/course?id=${courseId}`;
    console.log('open', courseId);
}
