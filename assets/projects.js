/* Kızılağaç — project albums: entrance, 3D tilt, open/close gallery */
(function () {
  var root = document.querySelector('[data-pj]');
  if (!root) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var albumsEl = root.querySelector('[data-albums]');
  var albums = Array.prototype.slice.call(root.querySelectorAll('.album'));
  var gals = Array.prototype.slice.call(root.querySelectorAll('.gal'));
  var ease = 'cubic-bezier(.2,.8,.2,1)';
  var anim = function (el, kf, o) { return el.animate ? el.animate(kf, Object.assign({ fill: 'both', easing: ease }, o)) : { finished: Promise.resolve() }; };
  var wait = function (a) { return a && a.finished ? a.finished.catch(function () {}) : Promise.resolve(); };
  var topOf = function () { var y = root.getBoundingClientRect().top + window.scrollY - 140; if (window.scrollY > y + 40 || window.scrollY < y - 400) window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); };

  /* entrance: cards rise in with a 3D settle, then the decks fan open */
  function enterAlbums(delay) {
    albums.forEach(function (a, i) {
      if (reduce) { a.style.opacity = 1; return; }
      var d = (delay || 0) + i * 90;
      anim(a, [{ opacity: 0, transform: 'translateY(80px) rotateX(18deg) scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 1100, delay: d, fill: 'backwards' });
      var c2 = a.querySelector('.album__card--2'), c3 = a.querySelector('.album__card--3');
      anim(c2, [{ transform: 'translate(0,0) rotate(0)' }, { transform: 'translate(10px,-10px) rotate(2.2deg)' }], { duration: 900, delay: d + 500, fill: 'backwards' });
      anim(c3, [{ transform: 'translate(0,0) rotate(0)' }, { transform: 'translate(-10px,-16px) rotate(-3deg)' }], { duration: 900, delay: d + 580, fill: 'backwards' });
    });
  }
  // start entrance when the grid comes into view
  if ('IntersectionObserver' in window && !reduce) {
    albums.forEach(function (a) { a.style.opacity = 0; });
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); albums.forEach(function (a) { a.style.opacity = ''; }); if (!location.hash.slice(1)) enterAlbums(0); }
    }, { threshold: 0.12 });
    io.observe(albumsEl);
  }

  /* 3D tilt following the pointer */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    albums.forEach(function (a) {
      var deck = a.querySelector('.album__deck');
      a.addEventListener('pointermove', function (e) {
        var r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        deck.style.transition = 'transform .15s linear';
        deck.style.transform = 'rotateY(' + (x * 10).toFixed(2) + 'deg) rotateX(' + (-y * 8).toFixed(2) + 'deg)';
      });
      a.addEventListener('pointerleave', function () { deck.style.transition = 'transform .8s ' + ease; deck.style.transform = ''; });
    });
  }

  /* gallery tiles cascade in as they scroll into view */
  var tio = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    var n = 0;
    es.forEach(function (e) { if (e.isIntersecting) { var t = e.target; t.style.transitionDelay = (n++ % 6) * 70 + 'ms'; t.classList.add('is-in'); tio.unobserve(t); setTimeout(function () { t.style.transitionDelay = ''; }, 1400); } });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;

  var current = null, busy = false;
  function showGal(id, fromCard) {
    var g = root.querySelector('.gal[data-gal="' + id + '"]');
    if (!g) return Promise.resolve();
    gals.forEach(function (x) { x.hidden = x !== g; x.classList.remove('is-in'); });
    var tiles = g.querySelectorAll('.gtile');
    tiles.forEach(function (t) { t.classList.remove('is-in'); });
    albumsEl.style.display = 'none';
    current = id;
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      g.classList.add('is-in');
      if (!reduce) anim(g.querySelector('.gal__back'), [{ opacity: 0, transform: 'translateX(-30px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 150 });
      tiles.forEach(function (t) { if (reduce || !tio) t.classList.add('is-in'); else tio.observe(t); });
    }); });
    return Promise.resolve();
  }
  function open(id, card) {
    if (busy || current === id) return;
    busy = true;
    var others = albums.filter(function (a) { return a !== card; });
    var outs = reduce ? [] : others.map(function (a, i) {
      return anim(a, [{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: 'translateY(40px) scale(.9)', filter: 'blur(6px)' }], { duration: 450, delay: i * 35, easing: 'ease-in' });
    });
    if (card && !reduce) outs.push(anim(card, [{ transform: 'translateY(-10px) scale(1.035)', opacity: 1 }, { transform: 'translateY(-30px) scale(1.12)', opacity: 0, filter: 'blur(4px)' }], { duration: 600, delay: 120, easing: 'cubic-bezier(.6,0,.4,1)' }));
    Promise.all(outs.map(wait)).then(function () {
      albums.forEach(function (a) { a.getAnimations && a.getAnimations().forEach(function (x) { x.cancel(); }); });
      topOf(); return showGal(id);
    }).then(function () { busy = false; });
  }
  function close() {
    if (busy || !current) return;
    busy = true;
    var g = root.querySelector('.gal[data-gal="' + current + '"]');
    var a = reduce ? null : anim(g, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(30px)' }], { duration: 380, easing: 'ease-in' });
    wait(a).then(function () {
      g.getAnimations && g.getAnimations().forEach(function (x) { x.cancel(); });
      g.hidden = true; g.classList.remove('is-in'); current = null;
      albumsEl.style.display = '';
      topOf(); enterAlbums(80); busy = false;
    });
  }
  albums.forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); history.pushState(null, '', '#' + a.dataset.album); open(a.dataset.album, a); });
  });
  root.querySelectorAll('[data-back]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); history.pushState(null, '', location.pathname); close(); });
  });
  window.addEventListener('popstate', function () { var h = location.hash.slice(1); if (h) open(h, null); else close(); });
  var h0 = location.hash.slice(1);
  if (h0 && root.querySelector('.gal[data-gal="' + h0 + '"]')) { albums.forEach(function (a) { a.style.opacity = ''; }); showGal(h0); }
})();
