/**
 * Kızılağaç İnşaat — motion layer.
 * Scroll-triggered reveals (presentation-style), hero intro + parallax,
 * velocity marquee, custom cursor, magnetic buttons, page transitions.
 * No dependencies. Runs after static-fix.js.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var isEn = /^\/en(\/|$)/.test(location.pathname);

  if (!reduce && 'IntersectionObserver' in window) {
    root.classList.add('m-on');
  }

  var SKIP = '#colophon, .elementor-location-header, .elementor-location-footer, header, footer, sr7-module, .m-marquee, .site-search-popup, .mobile-nav, nav';

  function skip(el) {
    return !el || !!el.closest(SKIP);
  }

  /* ---------- helpers ---------- */
  function splitWords(el) {
    if (!el || el.dataset.mSplit) return;
    el.dataset.mSplit = '1';
    // Keep screen readers reading the heading as one phrase, not word by word
    var isHeading = /^H[1-6]$/.test(el.tagName);
    if (isHeading && !el.querySelector('a, button')) {
      el.setAttribute('aria-label', (el.textContent || '').replace(/\s+/g, ' ').trim());
    }
    var i = 0;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var text = node.nodeValue;
      if (!text.trim()) return;
      var frag = document.createDocumentFragment();
      text.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(' '));
          return;
        }
        var w = document.createElement('span');
        w.className = 'm-word';
        if (isHeading && el.hasAttribute('aria-label')) w.setAttribute('aria-hidden', 'true');
        var inner = document.createElement('span');
        inner.style.setProperty('--i', i++);
        inner.textContent = part;
        w.appendChild(inner);
        frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
  }

  function mark(el, type, delay) {
    if (!el || el.hasAttribute('data-m')) return;
    el.classList.remove('kiz-fade-up', 'is-visible', 'elementor-invisible');
    el.style.transitionDelay = '';
    el.setAttribute('data-m', type);
    if (delay) el.style.setProperty('--m-delay', delay + 's');
  }

  /* ---------- reveal observer ---------- */
  var io = null;
  function observe(el) {
    if (!io) {
      el.classList.add('m-in');
      return;
    }
    io.observe(el);
  }

  function initReveals() {
    if (!root.classList.contains('m-on')) return;

    io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting || e.boundingClientRect.bottom < 0) {
            e.target.classList.add('m-in');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );

    // Old fade-up helper from static-fix.js is replaced by this layer
    document.querySelectorAll('.kiz-fade-up').forEach(function (el) {
      el.classList.remove('kiz-fade-up');
      el.style.transitionDelay = '';
    });

    // 1. Headlines — masked word-by-word
    document.querySelectorAll('h1, h2, .elementor-heading-title, .m-section-intro h2').forEach(function (h) {
      if (skip(h) || h.closest('[data-m]') || h.offsetParent === null) return;
      if ((h.textContent || '').trim().length > 140) {
        mark(h, 'up');
      } else {
        splitWords(h);
        mark(h, 'words');
      }
      observe(h);
    });

    // 2. Project / loop cards — staggered rise
    var cardGroups = new Map();
    document.querySelectorAll('.e-loop-item, .elementor-gallery-item, .e-gallery-item').forEach(function (card) {
      if (skip(card) || card.closest('[data-m]')) return;
      var parent = card.parentElement;
      var n = cardGroups.get(parent) || 0;
      cardGroups.set(parent, n + 1);
      mark(card, 'card', Math.min((n % 4) * 0.09, 0.36));
      observe(card);
    });

    // 3. Standalone images — curtain wipe
    document.querySelectorAll('.elementor-widget-image img, .elementor-widget-theme-post-featured-image img, .wp-block-image img, article img').forEach(function (img) {
      if (skip(img) || img.closest('[data-m="card"]') || img.closest('[data-m]')) return;
      if (img.naturalWidth && img.naturalWidth < 120) return;
      var box = img.parentElement;
      if (box) box.style.overflow = 'hidden';
      mark(img, 'img');
      observe(img);
    });

    // 4. Text blocks, icon boxes, buttons, lists — soft rise
    var soft = '.elementor-widget-text-editor, .elementor-widget-icon-box, .elementor-widget-icon-list, .elementor-widget-button, .elementor-widget-image-box, .elementor-widget-counter, .elementor-widget-accordion, .elementor-widget-toggle, .elementor-widget-nested-accordion, .elementor-widget-form, .elementor-widget-google_maps, .elementor-widget-taxonomy-filter, .elementor-widget-antra-heading, .elementor-widget-video, .entry-content > p, .entry-content > ul, .m-section-intro p, .m-eyebrow';
    var softIndex = new Map();
    document.querySelectorAll(soft).forEach(function (el) {
      if (skip(el) || el.closest('[data-m]') || el.querySelector('[data-m]')) return;
      var parent = el.parentElement;
      var n = softIndex.get(parent) || 0;
      softIndex.set(parent, n + 1);
      mark(el, 'up', Math.min(n * 0.08, 0.32));
      observe(el);
    });

    // Anything that was hidden by Elementor and is still not handled
    document.querySelectorAll('.elementor-invisible').forEach(function (el) {
      if (skip(el)) {
        el.classList.remove('elementor-invisible');
        return;
      }
      mark(el, 'up');
      observe(el);
    });

    // Safety: never leave content hidden (e.g. elements in closed tabs)
    window.setTimeout(function () {
      document.querySelectorAll('[data-m]:not(.m-in)').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('m-in');
      });
    }, 2500);
  }

  /* ---------- home: section intros + marquee ---------- */
  function buildIntro(eyebrow, title, text) {
    var wrap = document.createElement('div');
    wrap.className = 'm-section-intro';
    wrap.innerHTML =
      '<div><div class="m-eyebrow"></div><h2></h2></div><p></p>';
    wrap.querySelector('.m-eyebrow').textContent = eyebrow;
    wrap.querySelector('h2').textContent = title;
    wrap.querySelector('p').textContent = text;
    return wrap;
  }

  function initHomeExtras() {
    if (!document.body.classList.contains('home')) return;
    var page = document.querySelector('[data-elementor-type="wp-page"]');
    if (!page || page.dataset.mExtras) return;
    page.dataset.mExtras = '1';

    var hero = page.querySelector(':scope > .e-con');
    var projects = page.querySelector('.elementor-element-85ced9b');
    var services = page.querySelector('.elementor-element-654d16e');

    // Marquee right after the hero
    if (hero) {
      var words = isEn
        ? ['Architecture', 'Interior Design', 'Facade Design', 'Renovation', 'Project Management', 'Turnkey Delivery']
        : ['Mimarlık', 'İç Mimarlık', 'Cephe Tasarımı', 'Uygulama & Tadilat', 'Proje Yönetimi', 'Anahtar Teslim'];
      var mq = document.createElement('div');
      mq.className = 'm-marquee';
      mq.setAttribute('aria-hidden', 'true');
      var track = document.createElement('div');
      track.className = 'm-marquee__track';
      var html = '';
      for (var r = 0; r < 2; r++) {
        words.forEach(function (w) {
          html += '<span class="m-marquee__item">' + w + '<i class="m-marquee__dot"></i></span>';
        });
      }
      track.innerHTML = html;
      mq.appendChild(track);
      hero.insertAdjacentElement('afterend', mq);
      initMarquee(mq, track);
    }

    if (projects) {
      projects.insertAdjacentElement(
        'beforebegin',
        isEn
          ? buildIntro('Selected work', 'Our Projects', 'Kitchens, living rooms, villas, offices and hotel facades — every space designed and built end to end.')
          : buildIntro('Seçili işler', 'Projelerimiz', 'Mutfaktan salona, villadan otel cephesine — her mekânı uçtan uca tasarlıyor ve hayata geçiriyoruz.')
      );
    }
    if (services) {
      var svcIntro = isEn
        ? buildIntro('What we do', 'Our Services', 'From the first free survey to the last detail on site, one team handles the whole process.')
        : buildIntro('Neler yapıyoruz', 'Hizmetlerimiz', 'Ücretsiz keşiften sahadaki son detaya kadar tüm süreci tek ekip olarak yönetiyoruz.');
      svcIntro.classList.add('m-section-intro--inside');
      var svcInner = services.querySelector(':scope > .e-con-inner') || services;
      svcInner.insertBefore(svcIntro, svcInner.firstChild);
      services.classList.add('m-has-intro');
    }
  }

  function initMarquee(mq, track) {
    var x = 0;
    var half = 0;
    var base = reduce ? 0 : 0.6; // px per frame
    var boost = 0;
    var lastY = window.scrollY;
    var visible = true;

    function measure() {
      half = track.scrollWidth / 2;
    }
    measure();
    window.addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        visible = e[0].isIntersecting;
      }).observe(mq);
    }

    function frame() {
      var y = window.scrollY;
      var dy = y - lastY;
      lastY = y;
      boost += (Math.max(-30, Math.min(30, dy)) * 0.35 - boost) * 0.1;
      if (visible && half) {
        x -= base + Math.abs(boost);
        if (x <= -half) x += half;
        track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0) skewX(' + (-boost * 0.6).toFixed(2) + 'deg)';
      }
      requestAnimationFrame(frame);
    }
    if (!reduce) requestAnimationFrame(frame);
  }

  /* ---------- home hero ---------- */
  function initHero() {
    var module = document.querySelector('body.home sr7-module');
    if (!module) return;

    if (root.classList.contains('m-on')) {
      module.querySelectorAll('sr7-slide sr7-txt').forEach(function (t) {
        if (t.id === 'SR7_1_1-3-10') return;
        splitWords(t);
      });
    }

    if (!module.querySelector('.m-hero-dim')) {
      var dim = document.createElement('div');
      dim.className = 'm-hero-dim';
      module.appendChild(dim);
      var cue = document.createElement('div');
      cue.className = 'm-scroll-cue';
      cue.setAttribute('aria-hidden', 'true');
      module.appendChild(cue);
    }

    // Restart Ken Burns + word intro each time the slider changes slide
    var slides = module.querySelectorAll('sr7-slide');
    if ('MutationObserver' in window) {
      var mo = new MutationObserver(function (list) {
        list.forEach(function (m) {
          var s = m.target;
          if (s.classList.contains('sr7-static-active') && m.oldValue && m.oldValue.indexOf('sr7-static-active') === -1) {
            var bg = s.querySelector('sr7-bg');
            if (bg) {
              bg.style.animation = 'none';
              void bg.offsetWidth;
              bg.style.animation = '';
            }
          }
        });
      });
      slides.forEach(function (s) {
        mo.observe(s, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
      });
    }
  }

  /* ---------- scroll loop: progress + hero parallax ---------- */
  function initScrollEffects() {
    var bar = document.createElement('div');
    bar.className = 'm-progress';
    document.body.appendChild(bar);

    var hero = document.querySelector('body.home sr7-module');
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.scrollY;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
      if (hero && !reduce) {
        var h = hero.offsetHeight || 1;
        var p = Math.max(0, Math.min(1, y / h));
        hero.style.setProperty('--m-hero', p.toFixed(3));
      }
    }
    window.addEventListener(
      'scroll',
      function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- custom cursor + magnetic buttons ---------- */
  function initCursor() {
    if (!finePointer || reduce) return;
    var c = document.createElement('div');
    c.className = 'm-cursor';
    c.innerHTML = '<span>' + (isEn ? 'View' : 'İncele') + '</span>';
    document.body.appendChild(c);

    var tx = -100, ty = -100, cx = -100, cy = -100, running = false;

    function loop() {
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      c.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      if (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) {
        requestAnimationFrame(loop);
      } else {
        running = false;
      }
    }

    document.addEventListener(
      'mousemove',
      function (e) {
        tx = e.clientX;
        ty = e.clientY;
        c.classList.add('is-visible');
        if (!running) {
          running = true;
          requestAnimationFrame(loop);
        }
      },
      { passive: true }
    );
    document.addEventListener('mouseleave', function () {
      c.classList.remove('is-visible');
    });
    document.addEventListener('mouseover', function (e) {
      var t = e.target;
      var card = t.closest && t.closest('.e-loop-item, .elementor-gallery-item, .e-gallery-item');
      c.classList.toggle('is-view', !!card);
      c.classList.toggle('is-link', !card && !!(t.closest && t.closest('a, button, [role="button"], input, textarea, select')));
    });

    // Magnetic CTAs
    document.querySelectorAll('.kiz-hero-cta, .elementor-button, .e-filter-item').forEach(function (b) {
      if (b.closest('#colophon')) return;
      b.classList.add('m-magnet');
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.25;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.35;
        b.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0)';
      });
      b.addEventListener('mouseleave', function () {
        b.style.transform = '';
      });
    });
  }

  /* ---------- page transitions ---------- */
  function initTransitions() {
    if (reduce) return;
    var curtain = document.createElement('div');
    curtain.className = 'm-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(curtain);

    // Intro wipe — only when arriving from another page of this site
    var internal = false;
    try {
      internal = document.referrer && new URL(document.referrer).origin === location.origin;
    } catch (e) {}
    if (internal) {
      var intro = document.createElement('div');
      intro.className = 'm-intro';
      intro.setAttribute('aria-hidden', 'true');
      document.body.appendChild(intro);
      intro.addEventListener('animationend', function () {
        intro.remove();
      });
      window.setTimeout(function () {
        if (intro.parentNode) intro.remove();
      }, 4000);
    }

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto|tel|javascript|whatsapp):/i.test(href)) return;
      var url;
      try {
        url = new URL(a.href, location.href);
      } catch (err) {
        return;
      }
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.hash) return;
      if (/\.(jpe?g|png|webp|gif|pdf|zip|mp4)$/i.test(url.pathname)) return;
      if (a.closest('.e-filter, .elementor-lightbox, [data-elementor-open-lightbox="yes"]')) return;

      e.preventDefault();
      curtain.classList.add('is-leaving');
      window.setTimeout(function () {
        location.href = url.href;
      }, 480);
    });

    // Back/forward cache: make sure the curtain is gone
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) curtain.classList.remove('is-leaving');
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    initHomeExtras();
    initHero();
    initReveals();
    initScrollEffects();
    initCursor();
    initTransitions();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
