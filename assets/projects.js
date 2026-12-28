/* Kızılağaç — project albums. Motion uses transform/opacity only. */
(function () {
  var root = document.querySelector('[data-pj]');
  if (!root) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var albums = Array.prototype.slice.call(root.querySelectorAll('.album'));
  var panel = root.querySelector('[data-galleries]');
  var gals = Array.prototype.slice.call(panel.querySelectorAll('.gal'));
  document.body.appendChild(panel); // fixed panel lives at body level
  var EASE = 'cubic-bezier(.2,.8,.2,1)';

  /* entrance: rise + 3D settle, then decks fan out */
  function enter() {
    albums.forEach(function (a, i) {
      if (reduce || !a.animate) return;
      var d = i * 80;
      a.animate([{ opacity: 0, transform: 'translate3d(0,70px,0) rotateX(14deg) scale(.94)' }, { opacity: 1, transform: 'none' }],
        { duration: 1000, delay: d, easing: EASE, fill: 'backwards' });
      [['.album__card--2', 'translate(10px,-10px) rotate(2.2deg)'], ['.album__card--3', 'translate(-10px,-16px) rotate(-3deg)']].forEach(function (p, k) {
        a.querySelector(p[0]).animate([{ transform: 'none' }, { transform: p[1] }], { duration: 800, delay: d + 450 + k * 70, easing: EASE, fill: 'backwards' });
      });
    });
  }
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); enter(); }
    }, { threshold: 0.1 });
    io.observe(root);
  }

  /* pointer tilt, batched to one write per frame */
  if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    albums.forEach(function (a) {
      var deck = a.querySelector('.album__deck'), raf = 0, x = 0, y = 0;
      a.addEventListener('pointermove', function (e) {
        var r = a.getBoundingClientRect(); x = (e.clientX - r.left) / r.width - .5; y = (e.clientY - r.top) / r.height - .5;
        if (!raf) raf = requestAnimationFrame(function () {
          raf = 0; deck.style.transition = 'transform .2s ease-out';
          deck.style.transform = 'rotateY(' + (x * 9).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg)';
        });
      });
      a.addEventListener('pointerleave', function () { deck.style.transition = 'transform .7s ' + EASE; deck.style.transform = ''; });
    });
  }

  /* tiles fade up as they scroll into view inside the panel */
  var tio = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    var n = 0;
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var t = e.target; t.style.transitionDelay = (n++ % 6) * 60 + 'ms'; t.classList.add('is-in'); tio.unobserve(t);
      setTimeout(function () { t.style.transitionDelay = ''; }, 1300);
    });
  }, { root: panel, rootMargin: '0px 0px -6% 0px' }) : null;

  var current = null;
  function open(id, instant) {
    var g = panel.querySelector('.gal[data-gal="' + id + '"]');
    if (!g) return;
    gals.forEach(function (x) { x.hidden = x !== g; x.classList.remove('is-in'); });
    g.querySelectorAll('.gtile').forEach(function (t) { t.classList.remove('is-in'); if (tio && !reduce) tio.observe(t); else t.classList.add('is-in'); });
    panel.scrollTop = 0;
    document.documentElement.classList.add('pj-lock');
    if (instant) { panel.style.transition = 'none'; }
    panel.classList.add('is-open');
    current = id;
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      panel.style.transition = '';
      g.classList.add('is-in');
      var back = g.querySelector('.gal__back');
      if (!reduce && back.animate) back.animate([{ opacity: 0, transform: 'translateX(-24px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 250, easing: EASE, fill: 'backwards' });
    }); });
  }
  function close() {
    if (!current) return;
    panel.classList.remove('is-open');
    document.documentElement.classList.remove('pj-lock');
    current = null;
  }
  albums.forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (!reduce && a.animate) a.animate([{ transform: 'scale(1.035) translateY(-10px)' }, { transform: 'scale(.97)' }, { transform: 'none' }], { duration: 420, easing: EASE });
      history.pushState({ pj: a.dataset.album }, '', '#' + a.dataset.album);
      open(a.dataset.album);
    });
  });
  panel.querySelectorAll('[data-back]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      if (history.state && history.state.pj) history.back(); else { history.replaceState(null, '', location.pathname); close(); }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && current && !document.querySelector('.lb.is-open')) { history.state && history.state.pj ? history.back() : close(); }
  });
  window.addEventListener('popstate', function () { var h = location.hash.slice(1); if (h && panel.querySelector('.gal[data-gal="' + h + '"]')) open(h); else close(); });
  var h0 = location.hash.slice(1);
  if (h0 && panel.querySelector('.gal[data-gal="' + h0 + '"]')) open(h0, true);
})();
