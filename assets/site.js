/* Kızılağaç İnşaat — interactions. No libraries, one rAF loop driven by scroll. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktop = window.matchMedia('(min-width: 901px)');
  doc.classList.add('js');

  /* ---------- Intro: wait for fonts (max 700ms) so text never jumps ---------- */
  var readyDone = false;
  function ready() {
    if (readyDone) return;
    readyDone = true;
    requestAnimationFrame(function () {
      doc.classList.add('is-ready');
    });
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(ready);
    setTimeout(ready, 700);
  } else {
    ready();
  }

  /* ---------- Header: solid after hero, hide on scroll down ---------- */
  var hdr = document.querySelector('.hdr');
  var lastY = window.scrollY;

  /* ---------- Mobile menu ---------- */
  var burger = document.querySelector('.burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.querySelectorAll('.menu a').forEach(function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('menu-open');
      });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('[data-r]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting || e.boundingClientRect.bottom < 0) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    revealEls.forEach(function (el) {
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add('in');
    });
  }

  /* ---------- Counters ---------- */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          cio.unobserve(e.target);
          var el = e.target;
          var end = parseInt(el.getAttribute('data-count'), 10);
          if (reduce) {
            el.textContent = end;
            return;
          }
          var t0 = performance.now();
          var dur = 1800;
          (function tick(t) {
            var k = Math.min(1, (t - t0) / dur);
            var eased = 1 - Math.pow(1 - k, 4);
            el.textContent = Math.round(end * eased);
            if (k < 1) requestAnimationFrame(tick);
          })(t0);
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach(function (c) {
      c.textContent = '0';
      cio.observe(c);
    });
  }

  /* ---------- Hero slider ---------- */
  var hero = document.querySelector('.hero');
  if (hero) {
    var slides = hero.querySelectorAll('.hero__slide');
    var bars = hero.querySelectorAll('.hero__bars button');
    var countEl = hero.querySelector('.hero__count b');
    var cur = 0;
    var timer = null;
    var MS = 6500;
    hero.style.setProperty('--slide-ms', MS + 'ms');

    var go = function (i) {
      slides[cur].classList.remove('is-on');
      bars[cur] && bars[cur].classList.remove('is-on');
      cur = (i + slides.length) % slides.length;
      var img = slides[cur].querySelector('img');
      if (img && img.dataset.src) {
        img.src = img.dataset.src;
        img.removeAttribute('data-src');
      }
      // restart bar animation
      if (bars[cur]) {
        void bars[cur].offsetWidth;
        bars[cur].classList.add('is-on');
      }
      slides[cur].classList.add('is-on');
      if (countEl) countEl.textContent = ('0' + (cur + 1)).slice(-2);
      clearTimeout(timer);
      if (!reduce) timer = setTimeout(function () { go(cur + 1); }, MS);
    };
    bars.forEach(function (b, i) {
      b.addEventListener('click', function () { go(i); });
    });
    // preload the other slides after the page is idle
    window.addEventListener('load', function () {
      setTimeout(function () {
        slides.forEach(function (s) {
          var im = s.querySelector('img[data-src]');
          if (im) { im.src = im.dataset.src; im.removeAttribute('data-src'); }
        });
      }, 1200);
    });
    if (slides.length > 1) {
      bars[0] && bars[0].classList.add('is-on');
      if (!reduce) timer = setTimeout(function () { go(1); }, MS);
    }
  }

  /* ---------- Manifesto words ---------- */
  var mani = document.querySelector('.manifesto__text');
  var maniWords = [];
  if (mani) {
    var words = mani.textContent.trim().split(/\s+/);
    mani.setAttribute('aria-label', mani.textContent.trim());
    mani.innerHTML = words.map(function (w) { return '<span class="w" aria-hidden="true">' + w + '</span>'; }).join(' ');
    maniWords = mani.querySelectorAll('.w');
  }

  /* ---------- Horizontal work section ---------- */
  var work = document.querySelector('.work');
  var track = work && work.querySelector('.work__track');
  var workBar = work && work.querySelector('.work__progress i');
  var workDist = 0;
  function sizeWork() {
    if (!work || !track) return;
    if (desktop.matches && !reduce) {
      workDist = Math.max(0, track.scrollWidth - window.innerWidth);
      work.style.height = window.innerHeight + workDist + 'px';
    } else {
      workDist = 0;
      work.style.height = '';
      track.style.transform = '';
    }
  }

  /* ---------- Process line ---------- */
  var proc = document.querySelector('.process');

  /* ---------- Progress bar ---------- */
  var bar = document.querySelector('.progress');

  /* ---------- One scroll loop ---------- */
  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY;
    var vh = window.innerHeight;

    if (hdr) {
      hdr.classList.toggle('is-solid', y > 40);
      if (!document.body.classList.contains('menu-open')) {
        hdr.classList.toggle('is-hidden', y > lastY && y > vh * 0.6);
      }
    }
    lastY = y;

    if (bar) {
      var max = doc.scrollHeight - vh;
      bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0).toFixed(4) + ')';
    }

    if (maniWords.length) {
      var r = mani.getBoundingClientRect();
      var p = (vh * 0.85 - r.top) / (r.height + vh * 0.35);
      p = Math.max(0, Math.min(1, p));
      var lit = Math.round(p * maniWords.length);
      for (var i = 0; i < maniWords.length; i++) {
        var on = i < lit;
        if (maniWords[i]._on !== on) {
          maniWords[i]._on = on;
          maniWords[i].classList.toggle('on', on);
        }
      }
    }

    if (workDist > 0) {
      var wr = work.getBoundingClientRect();
      var wp = Math.max(0, Math.min(1, -wr.top / workDist));
      track.style.transform = 'translate3d(' + (-wp * workDist).toFixed(1) + 'px,0,0)';
      if (workBar) workBar.style.transform = 'scaleX(' + wp.toFixed(4) + ')';
    }

    if (proc) {
      var pr = proc.getBoundingClientRect();
      var pp = Math.max(0, Math.min(1, (vh * 0.8 - pr.top) / (pr.height + vh * 0.2)));
      proc.style.setProperty('--p', pp.toFixed(3));
    }
  }
  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(frame);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    sizeWork();
    onScroll();
  });
  window.addEventListener('load', function () {
    sizeWork();
    onScroll();
  });
  sizeWork();
  frame();

  /* ---------- Project filter ---------- */
  var chips = document.querySelectorAll('.chip[data-f]');
  if (chips.length) {
    var cards = document.querySelectorAll('.pcard');
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var f = chip.getAttribute('data-f');
        chips.forEach(function (c) {
          c.classList.toggle('is-on', c === chip);
          c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
        });
        cards.forEach(function (card) {
          var show = f === 'all' || card.getAttribute('data-cat') === f;
          card.classList.toggle('is-out', !show);
          card.classList.toggle('is-wide', show && f === 'all' && card.hasAttribute('data-wide'));
          if (show) {
            card.classList.remove('in');
            requestAnimationFrame(function () { card.classList.add('in'); });
          }
        });
      });
    });
  }

  /* ---------- Lightbox ---------- */
  var gal = document.querySelectorAll('[data-lb]');
  if (gal.length) {
    var lb = document.createElement('div');
    lb.className = 'lb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    var ico = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>'; };
    lb.innerHTML =
      '<img alt="">' +
      '<button class="lb__btn lb__close" aria-label="Close">' + ico('M6 6l12 12M18 6L6 18') + '</button>' +
      '<button class="lb__btn lb__prev" aria-label="Previous">' + ico('M15 18l-6-6 6-6') + '</button>' +
      '<button class="lb__btn lb__next" aria-label="Next">' + ico('M9 6l6 6-6 6') + '</button>' +
      '<div class="lb__count"></div>';
    document.body.appendChild(lb);
    var lbImg = lb.querySelector('img');
    var lbCount = lb.querySelector('.lb__count');
    var idx = 0;
    var list = gal;
    var show = function (i) {
      idx = (i + list.length) % list.length;
      lbImg.src = list[idx].getAttribute('data-lb');
      lbCount.textContent = idx + 1 + ' / ' + list.length;
    };
    var close = function () { lb.classList.remove('is-open'); document.body.style.overflow = ''; };
    gal.forEach(function (g) {
      g.addEventListener('click', function () {
        list = Array.prototype.filter.call(gal, function (x) { return x.offsetParent !== null; });
        show(list.indexOf(g));
        lb.classList.add('is-open');
        document.body.style.overflow = 'hidden';
      });
    });
    lb.querySelector('.lb__close').addEventListener('click', close);
    lb.querySelector('.lb__prev').addEventListener('click', function () { show(idx - 1); });
    lb.querySelector('.lb__next').addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
    if (gal.length < 2) {
      lb.querySelector('.lb__prev').style.display = 'none';
      lb.querySelector('.lb__next').style.display = 'none';
    }
  }

  /* ---------- Contact form (Netlify Forms, no page reload) ---------- */
  var form = document.querySelector('form[data-netlify]');
  if (form && window.fetch) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          form.classList.add('is-sent');
          form.reset();
        })
        .catch(function () {
          form.submit();
        })
        .finally(function () {
          btn.disabled = false;
        });
    });
  }
})();
