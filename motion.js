/**
 * Kızılağaç İnşaat — light motion + homepage layout.
 * One IntersectionObserver, opacity/transform fades only, no scroll-jacking.
 * Runs after static-fix.js.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isEn = /^\/en(\/|$)/.test(location.pathname);

  if (!reduce && 'IntersectionObserver' in window) root.classList.add('m-on');

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ---------------- Homepage blocks ---------------- */
  function intro(eyebrow, title, text) {
    var w = el('div', 'm-section-intro');
    w.innerHTML =
      '<div><div class="m-eyebrow">' + esc(eyebrow) + '</div><h2>' + esc(title) + '</h2></div><p>' + esc(text) + '</p>';
    return w;
  }

  function buildHome() {
    if (!document.body.classList.contains('home')) return;
    var page = document.querySelector('[data-elementor-type="wp-page"]');
    if (!page || page.dataset.tBuilt) return;
    page.dataset.tBuilt = '1';

    var hero = page.querySelector(':scope > .e-con');
    var projects = page.querySelector('.elementor-element-85ced9b');
    var services = page.querySelector('.elementor-element-654d16e');
    var contactHref = isEn ? './contact/index.html' : './iletisim/index.html';

    // Marquee
    if (hero) {
      var words = isEn
        ? ['Architecture', 'Interior Design', 'Facade Design', 'Renovation', 'Project Management', 'Turnkey']
        : ['Mimarlık', 'İç Mimarlık', 'Cephe Tasarımı', 'Uygulama & Tadilat', 'Proje Yönetimi', 'Anahtar Teslim'];
      var items = '';
      for (var r = 0; r < 2; r++) {
        words.forEach(function (w) {
          items += '<span class="m-marquee__item">' + esc(w) + '<i class="m-marquee__dot"></i></span>';
        });
      }
      var mq = el('div', 'm-marquee', '<div class="m-marquee__track">' + items + '</div>');
      mq.setAttribute('aria-hidden', 'true');
      hero.insertAdjacentElement('afterend', mq);
    }

    // Projects intro
    if (projects) {
      projects.insertAdjacentElement(
        'beforebegin',
        isEn
          ? intro('Selected work', 'Our Projects', 'Kitchens, living rooms, villas, offices and hotel facades — every space designed and built end to end.')
          : intro('Seçili işler', 'Projelerimiz', 'Mutfaktan salona, villadan otel cephesine — her mekânı uçtan uca tasarlıyor ve hayata geçiriyoruz.')
      );
    }

    // Why us (after projects)
    var feats = isEn
      ? [
          ['Free site survey', 'Before anything starts we inspect your space on site and clarify exactly what you need.'],
          ['BIM-driven design', 'We design with data-rich 3D models, so problems are solved before they reach the site.'],
          ['Turnkey delivery', 'From the first sketch to the final detail, one team runs the whole process.'],
          ['Quality & trust', 'Every project is built around quality workmanship and your satisfaction.']
        ]
      : [
          ['Ücretsiz keşif', 'Projeye başlamadan önce mekânınızı yerinde inceliyor, ihtiyaçlarınızı birlikte netleştiriyoruz.'],
          ['BIM odaklı tasarım', 'Tasarımı veriye dayalı 3B modellerle kurguluyor, sorunları sahaya çıkmadan çözüyoruz.'],
          ['Anahtar teslim', 'İlk çizimden son detaya kadar tüm süreci tek ekip olarak yönetiyoruz.'],
          ['Güven & kalite', 'Her projede kaliteli uygulamayı ve müşteri memnuniyetini ön planda tutuyoruz.']
        ];
    var why = el('section', 't-why');
    var grid = feats
      .map(function (f, i) {
        return '<div class="t-feat"><span class="t-feat__num">0' + (i + 1) + '</span><h3>' + esc(f[0]) + '</h3><p>' + esc(f[1]) + '</p></div>';
      })
      .join('');
    why.innerHTML =
      '<div class="t-why__head"><div><div class="m-eyebrow">' +
      (isEn ? 'Why Kızılağaç' : 'Neden Kızılağaç') +
      '</div><h2>' +
      (isEn ? 'Built with care,<br><em>delivered with trust.</em>' : 'Özenle tasarlar,<br><em>güvenle teslim ederiz.</em>') +
      '</h2></div><p>' +
      (isEn
        ? 'Modern architecture, quality workmanship and turnkey solutions for homes and commercial spaces.'
        : 'Konut ve ticari alanlarda modern mimari, kaliteli uygulama ve anahtar teslim çözümler sunuyoruz.') +
      '</p></div><div class="t-why__grid">' + grid + '</div>';
    if (projects) projects.insertAdjacentElement('afterend', why);

    // Services intro inside the grey panel
    if (services) {
      var svcIntro = isEn
        ? intro('What we do', 'Our Services', 'From the first free survey to the last detail on site, one team handles the whole process.')
        : intro('Neler yapıyoruz', 'Hizmetlerimiz', 'Ücretsiz keşiften sahadaki son detaya kadar tüm süreci tek ekip olarak yönetiyoruz.');
      svcIntro.classList.add('m-section-intro--inside');
      var inner = services.querySelector(':scope > .e-con-inner') || services;
      inner.insertBefore(svcIntro, inner.firstChild);
      services.classList.add('m-has-intro');
    }

    // Closing call-to-action
    var tel = document.querySelector('a[href^="tel:"]');
    var cta = el('section', 't-cta');
    cta.innerHTML =
      '<div class="t-cta__box"><div><h2>' +
      (isEn ? 'Let’s build your dream space.' : 'Hayalinizdeki mekânı birlikte inşa edelim.') +
      '</h2><p>' +
      (isEn
        ? 'Tell us about your project — we’ll come for a free survey and plan the next steps together.'
        : 'Projenizi anlatın; ücretsiz keşfe gelelim ve sonraki adımları birlikte planlayalım.') +
      '</p></div><div class="t-cta__actions"><a class="t-btn t-btn--primary" href="' + contactHref + '">' +
      (isEn ? 'Get in touch' : 'Bize Ulaşın') +
      '</a>' +
      (tel ? '<a class="t-btn t-btn--light" href="' + esc(tel.getAttribute('href')) + '">' + (isEn ? 'Call us' : 'Hemen Arayın') + '</a>' : '') +
      '</div></div>';
    var last = services || why;
    last.insertAdjacentElement('afterend', cta);
  }

  /* ---------------- Scroll reveal ---------------- */
  var SKIP = '#colophon, .elementor-location-header, sr7-module, .m-marquee, nav, .site-search-popup';

  function initReveal() {
    if (!root.classList.contains('m-on')) return;

    // retire the older fade helper from static-fix.js
    document.querySelectorAll('.kiz-fade-up').forEach(function (n) {
      n.classList.remove('kiz-fade-up', 'is-visible');
      n.style.transitionDelay = '';
    });

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting || e.boundingClientRect.bottom < 0) {
            e.target.classList.add('r-in');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -6% 0px' }
    );

    var groups = new Map();
    function add(n, stagger) {
      if (!n || n.hasAttribute('data-r') || n.closest(SKIP) || n.closest('[data-r]')) return;
      if (n.offsetParent === null && getComputedStyle(n).position !== 'fixed') return;
      n.classList.remove('elementor-invisible');
      if (stagger) {
        var p = n.parentElement;
        var i = groups.get(p) || 0;
        groups.set(p, i + 1);
        n.style.setProperty('--r-d', Math.min(i % 4, 3) * 0.08 + 's');
      }
      n.setAttribute('data-r', '');
      io.observe(n);
    }

    // cards first (staggered), then blocks
    document
      .querySelectorAll('.e-loop-item, .t-feat, .elementor-widget-antra-services-list, .elementor-gallery-item, .e-gallery-item')
      .forEach(function (n) { add(n, true); });
    document
      .querySelectorAll(
        '.m-section-intro, .t-why__head, .t-cta__box, #content .elementor-widget-heading, #content .elementor-widget-antra-heading, #content .elementor-widget-text-editor, #content .elementor-widget-image, #content .elementor-widget-icon-box, #content .elementor-widget-icon-list, #content .elementor-widget-button, #content .elementor-widget-image-box, #content .elementor-widget-nested-accordion, #content .elementor-widget-accordion, #content .elementor-widget-toggle, #content .elementor-widget-form, #content .elementor-widget-google_maps, #content .elementor-widget-taxonomy-filter, #content .elementor-widget-video'
      )
      .forEach(function (n) { add(n, false); });

    // anything Elementor still hides
    document.querySelectorAll('.elementor-invisible').forEach(function (n) {
      n.classList.remove('elementor-invisible');
    });

    // never leave content hidden
    window.setTimeout(function () {
      document.querySelectorAll('[data-r]:not(.r-in)').forEach(function (n) {
        var b = n.getBoundingClientRect();
        if (b.top < window.innerHeight && b.bottom > 0) n.classList.add('r-in');
      });
    }, 1800);
  }

  /* ---------------- Scroll progress ---------------- */
  function initProgress() {
    var bar = el('div', 'm-progress');
    document.body.appendChild(bar);
    var ticking = false;
    function update() {
      ticking = false;
      var max = root.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
    }
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  function boot() {
    buildHome();
    initReveal();
    initProgress();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
