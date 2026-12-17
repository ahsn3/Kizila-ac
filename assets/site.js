/* Kızılağaç İnşaat — interactions. No libraries.
   Everything animates transform / opacity only; scroll work runs in one rAF. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var scrollUntil = 0; // touch devices: time until which the page counts as "being scrolled"
  doc.classList.add('js');

  /* ---------- Intro: wait for fonts (max 700ms) so text never jumps ---------- */
  var readyDone = false;
  function ready() {
    if (readyDone) return;
    readyDone = true;
    requestAnimationFrame(function () { doc.classList.add('is-ready'); });
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(ready);
    setTimeout(ready, 700);
  } else {
    ready();
  }

  /* ---------- Mobile menu ---------- */
  var hdr = document.querySelector('.hdr');
  var burger = document.querySelector('.burger');
  var menu = document.querySelector('.menu');
  function setMenu(open) {
    body.classList.toggle('menu-open', open);
    if (burger) burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (menu) menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open && hdr) hdr.classList.remove('is-hidden');
  }
  if (burger && menu) {
    menu.setAttribute('aria-hidden', 'true');
    burger.addEventListener('click', function () {
      setMenu(!body.classList.contains('menu-open'));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && body.classList.contains('menu-open')) setMenu(false);
    });
    var menuLinks = menu.querySelectorAll('.menu__links a');
    // mark the current page
    menuLinks.forEach(function (a) {
      if (a.pathname === location.pathname) a.setAttribute('aria-current', 'page');
    });
    // picking a page: highlight it, fade the rest, then go
    menuLinks.forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        var href = a.href;
        if (a.pathname === location.pathname) {
          setMenu(false);
          window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
          return;
        }
        a.classList.add('is-picked');
        menu.classList.add('is-picking');
        setTimeout(function () { location.href = href; }, reduce ? 0 : 520);
      });
    });
    // coming back with the browser's back button: reset the menu
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) {
        menu.classList.remove('is-picking');
        menu.querySelectorAll('.is-picked').forEach(function (x) { x.classList.remove('is-picked'); });
        setMenu(false);
      }
    });
  }

  /* ---------- Headings: split into words for the rise-in ---------- */
  document.querySelectorAll('.h2[data-r]').forEach(function (h) {
    if (h.children.length) return;
    var words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = words.map(function (w, i) {
      return '<span class="wd" aria-hidden="true"><span style="--w:' + i + '">' + w + '</span></span>';
    }).join(' ');
    h.classList.add('wsplit');
  });

  /* ---------- Decode photos before they reach the screen ----------
     Photos that fade in start invisible, so the browser would decode them
     all in the frame they appear (a visible hitch on phones). Decoding them
     ahead of time, off the main thread, keeps scrolling smooth. */
  if ('IntersectionObserver' in window) {
    var dio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        dio.unobserve(e.target);
        var im = e.target;
        var go = function () { if (im.decode) im.decode().catch(function () {}); };
        if (im.complete) go(); else im.addEventListener('load', go, { once: true });
      });
    }, { rootMargin: '1500px 0px' });
    document.querySelectorAll('main img').forEach(function (im) { dio.observe(im); });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('[data-r]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting || e.boundingClientRect.bottom < 0) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Counters ---------- */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var el = e.target;
        var end = parseInt(el.getAttribute('data-count'), 10);
        if (reduce) { el.textContent = end; return; }
        var t0 = performance.now(), shown = -1, node = el.firstChild;
        (function tick(t) {
          var k = Math.min(1, (t - t0) / 1800);
          var v = Math.round(end * (1 - Math.pow(1 - k, 4)));
          // write only when the number really changes, straight into the text node
          if (v !== shown) { shown = v; node.nodeValue = v; }
          if (k < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) {
      // reserve the final width so the counting digits never move the layout
      c.style.minWidth = String(c.getAttribute('data-count')).length + 'ch';
      c.textContent = '0';
      cio.observe(c);
    });
  }

  /* ---------- Hero slider ---------- */
  var hero = document.querySelector('.hero');
  var heroSlides = hero && hero.querySelector('.hero__slides');
  var heroContent = hero && hero.querySelector('.hero__content');
  if (hero) {
    var slides = hero.querySelectorAll('.hero__slide');
    var bars = hero.querySelectorAll('.hero__bars button');
    var countEl = hero.querySelector('.hero__count b');
    var cur = 0;
    var timer = null;
    var MS = 6500;
    hero.style.setProperty('--slide-ms', MS + 'ms');
    var loadSlide = function (s) {
      var im = s.querySelector('img[data-src]');
      if (im) {
        if (im.dataset.srcset) { im.srcset = im.dataset.srcset; im.removeAttribute('data-srcset'); }
        im.src = im.dataset.src; im.removeAttribute('data-src');
      }
    };
    // decode the next photo in the background so the swap never stalls a frame
    var prepNext = function () {
      var nx = slides[(cur + 1) % slides.length];
      loadSlide(nx);
      var im = nx.querySelector('img');
      if (im && im.decode) im.decode().catch(function () {});
    };
    var heroOn = true;
    var arm = function () {
      clearTimeout(timer);
      if (!reduce && heroOn && slides.length > 1) timer = setTimeout(function () { go(cur + 1); }, MS);
    };
    var go = function (i) {
      slides[cur].classList.remove('is-on');
      if (bars[cur]) bars[cur].classList.remove('is-on');
      cur = (i + slides.length) % slides.length;
      loadSlide(slides[cur]);
      if (bars[cur]) { var bb = bars[cur]; requestAnimationFrame(function () { bb.classList.add('is-on'); }); }
      slides[cur].classList.add('is-on');
      if (countEl) countEl.textContent = ('0' + (cur + 1)).slice(-2);
      arm();
      setTimeout(prepNext, 1500);
    };
    bars.forEach(function (b, i) { b.addEventListener('click', function () { go(i); }); });
    window.addEventListener('load', function () {
      setTimeout(prepNext, 1200);
    });
    if (slides.length > 1) {
      if (bars[0]) bars[0].classList.add('is-on');
      arm();
    }
    // the slideshow rests while it is scrolled out of view
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        var vis = en[0].isIntersecting;
        if (vis === heroOn) return;
        heroOn = vis;
        hero.classList.toggle('is-paused', !vis);
        if (vis) go(cur + 1); else clearTimeout(timer);
      }, { threshold: 0.05 }).observe(hero);
    }
  }

  /* ---------- Manifesto words ---------- */
  var mani = document.querySelector('.manifesto__text');
  var maniWords = [];
  if (mani) {
    var mw = mani.textContent.trim().split(/\s+/);
    mani.setAttribute('aria-label', mani.textContent.trim());
    mani.innerHTML = mw.map(function (w) { return '<span class="w" aria-hidden="true">' + w + '</span>'; }).join(' ');
    maniWords = mani.querySelectorAll('.w');
  }

  /* ---------- Projects carousel: moves on its own, drag / swipe to steer ---------- */
  var vp = document.querySelector('.work__viewport');
  if (vp) {
    var track = vp.querySelector('.work__track');
    var speed = function () { return reduce ? 0 : (window.innerWidth < 901 ? 0.028 : 0.045); }; // px per ms
    var auto = speed();
    var x = 0, vel = 0, target = auto, half = 0, visible = false;
    var dragging = false, moved = 0, lastX = 0, lastT = 0, flick = 0;
    var last = 0, raf = 0;
    var hovering = false;

    var measure = function () {
      half = track.scrollWidth / 2;
      auto = speed();
      if (!dragging) target = hovering ? 0 : auto;
    };
    var loop = function (t) {
      raf = 0;
      var dt = last ? Math.min(48, t - last) : 16;
      last = t;
      // on touch screens the carousel rests while the page is being scrolled,
      // so the phone only has one moving thing to draw; it eases back in after
      if (!finePointer && !dragging && t < scrollUntil) {
        vel = 0;
        if (visible) raf = requestAnimationFrame(loop);
        return;
      }
      if (!dragging) {
        if (flick) {
          x += flick * dt;
          flick *= Math.pow(0.94, dt / 16);
          if (Math.abs(flick) < 0.01) flick = 0;
        }
        vel += (target - vel) * Math.min(1, dt / 260);
        x += vel * dt;
      }
      if (half > 0) x = ((x % half) + half) % half;
      track.style.transform = 'translate3d(' + (-x).toFixed(2) + 'px,0,0)';
      if (visible) raf = requestAnimationFrame(loop);
    };
    var start = function () { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible) start();
      }, { rootMargin: '100px 0px' }).observe(vp);
    } else {
      visible = true;
      start();
    }

    vp.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true; moved = 0; flick = 0;
      lastX = e.clientX; lastT = performance.now();
      vp.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var now = performance.now();
      x -= dx;
      moved += Math.abs(dx);
      flick = -dx / Math.max(8, now - lastT);
      lastX = e.clientX; lastT = now;
      vel = 0;
      start();
    });
    var endDrag = function () {
      if (!dragging) return;
      dragging = false;
      vp.classList.remove('is-dragging');
      flick = Math.max(-2.5, Math.min(2.5, flick));
      target = hovering ? 0 : auto;
      start();
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    // a drag must not open the card underneath
    vp.addEventListener('click', function (e) {
      if (moved > 6) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    vp.addEventListener('dragstart', function (e) { e.preventDefault(); });
    // keyboard users: tabbing to a card pauses the motion
    vp.addEventListener('focusin', function () { target = 0; });
    vp.addEventListener('focusout', function () { target = hovering ? 0 : auto; });

    window.addEventListener('load', measure);
    window.addEventListener('resize', measure);
    track.querySelectorAll('img').forEach(function (im) { im.addEventListener('load', measure); });
    measure();
  }

  /* ---------- Services switcher: auto-cycles, hover / tap to choose ---------- */
  var svc = document.querySelector('.svc');
  if (svc) {
    var sItems = svc.querySelectorAll('.svc__item');
    var sImgs = svc.querySelectorAll('.svc__img');
    var sIdx = 0, sTimer = 0, sSeen = false, sHold = false;
    var SMS = 5000;
    var sAct = function (i) {
      if (i === sIdx) return;
      sItems[sIdx].classList.remove('is-on');
      sImgs[sIdx].classList.remove('is-on');
      sItems[sIdx].querySelector('.svc__btn').setAttribute('aria-expanded', 'false');
      sIdx = (i + sItems.length) % sItems.length;
      sItems[sIdx].classList.add('is-on');
      sImgs[sIdx].classList.add('is-on');
      sItems[sIdx].querySelector('.svc__btn').setAttribute('aria-expanded', 'true');
    };
    var sRun = function () {
      clearTimeout(sTimer);
      var on = sSeen && !sHold && !reduce;
      svc.classList.toggle('is-auto', on);
      if (on) sTimer = setTimeout(function () { sAct(sIdx + 1); sRun(); }, SMS);
    };
    sItems.forEach(function (it, i) {
      var btn = it.querySelector('.svc__btn');
      btn.addEventListener('click', function () { sAct(i); sHold = true; sRun(); });
      if (finePointer) it.addEventListener('mouseenter', function () { sAct(i); });
    });
    if (finePointer) {
      svc.addEventListener('mouseenter', function () { sHold = true; sRun(); });
      svc.addEventListener('mouseleave', function () { sHold = false; sRun(); });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { sSeen = en[0].isIntersecting; sRun(); }, { threshold: 0.35 }).observe(svc);
    }
  }

  /* ---------- Marquee speeds up while you scroll ---------- */
  var mq = document.querySelector('.marquee__track');
  var mqAnim = mq && mq.getAnimations ? mq.getAnimations()[0] : null;
  var mqBoost = 0, mqRaf = 0;
  function mqTick() {
    mqRaf = 0;
    mqBoost *= 0.92;
    if (mqBoost < 0.02) mqBoost = 0;
    mqAnim.playbackRate = 1 + mqBoost;
    if (mqBoost) mqRaf = requestAnimationFrame(mqTick);
  }

  /* ---------- Parallax background on inner pages ---------- */
  var pbg = document.querySelector('.phero__bg');
  var phero = pbg && pbg.parentElement;

  /* ---------- Process line + progress bar ---------- */
  var proc = document.querySelector('.process');
  var procLine = proc && proc.querySelector('.process__line i');
  var procLast = -1;
  var bar = document.querySelector('.progress');

  /* ---------- One scroll loop ---------- */
  var lastY = window.scrollY;
  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY;
    var vh = window.innerHeight;
    var dy = y - lastY;

    if (hdr) {
      hdr.classList.toggle('is-solid', y > 40);
      if (!body.classList.contains('menu-open')) {
        if (dy > 0 && y > vh * 0.6) hdr.classList.add('is-hidden');
        else if (dy < 0 || y <= vh * 0.6) hdr.classList.remove('is-hidden');
      }
    }

    if (bar) {
      var max = doc.scrollHeight - vh;
      bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0).toFixed(4) + ')';
    }

    if (!reduce && hero && y < vh * 1.1) {
      heroSlides.style.transform = 'translate3d(0,' + (y * 0.35).toFixed(1) + 'px,0)';
      heroContent.style.transform = 'translate3d(0,' + (y * -0.12).toFixed(1) + 'px,0)';
      heroContent.style.opacity = Math.max(0, 1 - (y / vh) * 1.4).toFixed(3);
    }

    if (!reduce && pbg && y < phero.offsetHeight) {
      pbg.style.transform = 'translate3d(0,' + (y * 0.3).toFixed(1) + 'px,0)';
    }

    if (mqAnim && !reduce && finePointer && dy) {
      mqBoost = Math.min(5, mqBoost + Math.abs(dy) * 0.04);
      if (!mqRaf) mqRaf = requestAnimationFrame(mqTick);
    }

    if (maniWords.length) {
      var r = mani.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        var p = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
        var lit = Math.round(p * maniWords.length);
        for (var i = 0; i < maniWords.length; i++) {
          var on = i < lit;
          if (maniWords[i]._on !== on) {
            maniWords[i]._on = on;
            maniWords[i].classList.toggle('on', on);
          }
        }
      }
    }

    if (proc) {
      var pr = proc.getBoundingClientRect();
      if (pr.top < vh && pr.bottom > 0) {
        var pp = Math.max(0, Math.min(1, (vh * 0.8 - pr.top) / (pr.height + vh * 0.2)));
        // move only the red line (a CSS variable on .process would restyle every child)
        pp = Math.round(pp * 400) / 400;
        if (procLine && pp !== procLast) { procLast = pp; procLine.style.transform = 'scaleX(' + pp + ')'; }
      }
    }
    lastY = y;
  }
  function onScroll() {
    if (!finePointer) scrollUntil = performance.now() + 160;
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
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
        var n = 0;
        cards.forEach(function (card) {
          var show = f === 'all' || card.getAttribute('data-cat') === f;
          card.classList.toggle('is-out', !show);
          card.classList.toggle('is-wide', show && f === 'all' && card.hasAttribute('data-wide'));
          if (show) {
            card.classList.remove('in');
            card.style.setProperty('--d', (Math.min(n, 8) * 0.05).toFixed(2) + 's');
            n++;
          }
        });
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            cards.forEach(function (card) { if (!card.classList.contains('is-out')) card.classList.add('in'); });
          });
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
    body.appendChild(lb);
    var lbImg = lb.querySelector('img');
    var lbCount = lb.querySelector('.lb__count');
    var idx = 0;
    var list = gal;
    var show = function (i) {
      idx = (i + list.length) % list.length;
      lbImg.src = list[idx].getAttribute('data-lb');
      lbCount.textContent = idx + 1 + ' / ' + list.length;
    };
    var close = function () { lb.classList.remove('is-open'); body.style.overflow = ''; };
    gal.forEach(function (g) {
      g.addEventListener('click', function () {
        list = Array.prototype.filter.call(gal, function (el) { return el.offsetParent !== null; });
        show(list.indexOf(g));
        lb.classList.add('is-open');
        body.style.overflow = 'hidden';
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
    // swipe between photos on phones
    var sx = 0;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      var d = e.changedTouches[0].clientX - sx;
      if (Math.abs(d) > 50) show(idx + (d < 0 ? 1 : -1));
    });
  }
})();
