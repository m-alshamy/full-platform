(function (global) {
  const TPL_IDS = [
    'course-card', 'course-image', 'course-name', 'course-about',
    'price-container', 'course-price', 'course-open-btn', 'course-sub-btn'
  ];

  function toCssUrl(rawUrl) {
    if (!rawUrl) return '';
    try {
      const url = new URL(rawUrl, document.baseURI);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
      return 'url("' + url.href.replace(/["\\\n\r]/g, encodeURIComponent) + '")';
    } catch (_) {
      return '';
    }
  }

  global.SiteCourses = {
    init(options) {
      const settings = Object.assign({
        containerId: 'container',
        templateId: 'courseTemplate',
        limit: undefined,
        defaultMode: 'latest',
        ownedOnly: false,
        showSubscription: true,
        emptyText: 'لا توجد كورسات حالياً'
      }, options || {});

      let currentMode = settings.defaultMode;
      let privateClient;
      let publicClient;

      function fetchOwnedIds(client) {
        return client.auth.getSession().then(function (sessionResult) {
          const session = sessionResult.data.session;
          if (!session) return new Set();
          return client.from('purchases').select('course_id').then(function (result) {
            if (result.error) {
              console.error('تعذر جلب المشتريات:', result.error.message);
              return new Set();
            }
            return new Set(result.data.map(function (purchase) { return purchase.course_id; }));
          });
        });
      }

      async function fetchCourses(limit) {
        const [{ data: courses, error }, ownedIds] = await Promise.all([
          (function () {
            let query = publicClient.from('courses')
              .select(settings.ownedOnly ? 'id, name, image, about' : 'id, name, image, about, price')
              .order('id', { ascending: false });
            if (limit) query = query.limit(limit);
            return query;
          })(),
          fetchOwnedIds(privateClient)
        ]);

        if (error) {
          console.error('تعذر جلب الكورسات:', error.message);
          return [];
        }

        const mapped = courses.map(function (course) {
          return Object.assign({}, course, { owned: ownedIds.has(course.id) });
        });
        return settings.ownedOnly ? mapped.filter(function (course) { return course.owned; }) : mapped;
      }

      function buildCourseCard(template, course) {
        const fragment = template.content.cloneNode(true);
        const el = function (id) { return fragment.getElementById(id); };

        el('course-name').textContent = course.name || '';
        el('course-about').textContent = course.about || '';

        const image = el('course-image');
        const cssUrl = toCssUrl(course.image);
        if (cssUrl) image.style.backgroundImage = cssUrl;

        const priceBox = el('price-container');
        const subBtn = el('course-sub-btn');

        if (course.owned) {
          if (priceBox) priceBox.hidden = true;
          subBtn?.remove();
          const openBtn = el('course-open-btn');
          openBtn?.classList.add('bg-thr-item/10', 'dark:bg-pri-item/20', 'dark:border-thr-item/40');
          openBtn?.classList.replace('border-sec-bg/40', 'border-sec-item/40');
        } else if (settings.showSubscription && subBtn) {
          if (priceBox) priceBox.hidden = false;
          const price = el('course-price');
          if (price) price.textContent = course.price || '';
          subBtn.dataset.courseId = course.id;
        } else if (priceBox) {
          priceBox.hidden = true;
        }

        el('course-card').dataset.courseId = course.id;
        el('course-open-btn').dataset.courseId = course.id;
        TPL_IDS.forEach(function (id) { el(id)?.removeAttribute('id'); });
        return fragment;
      }

      function renderCourses(courses) {
        const container = window.SiteDom.get(settings.containerId);
        const template = window.SiteDom.get(settings.templateId);
        if (!container || !template) return;

        if (!courses.length) {
          const empty = document.createElement('p');
          empty.textContent = settings.emptyText;
          container.replaceChildren(empty);
          return;
        }

        container.replaceChildren.apply(container,
          courses.map(function (course) { return buildCourseCard(template, course); }));
      }

      async function refreshCourses(mode) {
        currentMode = mode || currentMode;
        if (currentMode === 'all') renderCourses(await fetchCourses());
        else renderCourses(await fetchCourses(settings.limit));
      }

      window.refreshCourses = refreshCourses;
      window.fetchAllCourses = function () { return fetchCourses(); };
      window.fetchLatestCourses = function () { return fetchCourses(settings.limit); };

      window.SiteSupabase.ready.then(function ([privateClientReady, publicClientReady]) {
        privateClient = privateClientReady;
        publicClient = publicClientReady;
        refreshCourses(currentMode);

        window.SiteDom.get(settings.containerId)?.addEventListener('click', function (event) {
          const subBtn = event.target.closest('.subBtn');
          if (subBtn && typeof global.purchaseCourse === 'function') {
            return global.purchaseCourse(subBtn.dataset.courseId, subBtn);
          }
          const openBtn = event.target.closest('.enterBtn');
          if (openBtn) global.location.href = '/course?id=' + openBtn.dataset.courseId;
        });
      });

      global.SiteCourses.current = function () { return currentMode; };
    }
  };
})(window);
