/* ==========================================================================
   Pangea — motion layer (Motion, motion.dev)
   Everything here is additive: the page is complete without it. The inline
   head script adds .m when motion is allowed; CSS keeps the animated
   elements hidden under .m until this file brings them in.
   ========================================================================== */
(function () {
  if (!window.Motion) return;
  window.__motion = true;

  var root = document.documentElement;
  if (!root.classList.contains('m')) return;   // reduced motion or no-JS path

  var animate = Motion.animate, scroll = Motion.scroll, inView = Motion.inView, stagger = Motion.stagger;

  var EASE_OUT = [0.23, 1, 0.32, 1];             // matches --ease-out
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  var wide = matchMedia('(min-width: 961px)');

  /* ---------------------------------------------------------------------
     1. Hero entrance — once, on load.
     Headline words resolve out of a soft blur one after another; supporting
     copy follows; the drawing fades up underneath on its own clock.
     ------------------------------------------------------------------- */
  function splitWords(el) {
    var words = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var span = document.createElement('span');
            span.className = 'w';
            span.textContent = part;
            frag.appendChild(span);
            words.push(span);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    })(el);
    return words;
  }

  var hero = $('.hero');
  var h1 = $('.hero h1');
  var heroVisual = $('.hero-visual');
  var words = splitWords(h1);

  function playHero() {
    h1.style.opacity = 1;
    animate($('.hero .eyebrow'), { opacity: [0, 1], y: [8, 0] }, { duration: 0.7, ease: EASE_OUT });
    animate(words,
      { opacity: [0, 1], y: ['0.22em', '0em'], filter: ['blur(10px)', 'blur(0px)'] },
      { duration: 1.1, ease: EASE_OUT, delay: stagger(0.05, { startDelay: 0.1 }) });
    animate($('.hero-intro'), { opacity: [0, 1], y: [12, 0] }, { duration: 0.9, ease: EASE_OUT, delay: 0.5 });
    animate($('.hero-actions'), { opacity: [0, 1], y: [12, 0] }, { duration: 0.9, ease: EASE_OUT, delay: 0.6 });
    animate(heroVisual, { opacity: [0, 1] }, { duration: 1.6, ease: 'easeOut', delay: 0.25 });
  }
  // Wait for the web fonts so the headline resolves in Cormorant rather than
  // animating in the fallback face and swapping — but never wait long.
  var played = false;
  function playOnce() { if (!played) { played = true; playHero(); } }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(playOnce);
  setTimeout(playOnce, document.fonts ? 800 : 0);

  /* ---------------------------------------------------------------------
     2. Scroll reveals — each block once, as it enters.
     Short travel (14px), one easing, small uneven stagger. Nothing waits on
     anything the reader needs.
     ------------------------------------------------------------------- */
  function once(target, fn, margin) {
    if (!target) return;
    var stop = inView(target, function () { fn(); stop(); }, { margin: margin || '0px 0px -12% 0px' });
  }
  function rise(items, opts) {
    opts = opts || {};
    return animate(items, { opacity: [0, 1], y: [opts.y || 14, 0] },
      { duration: opts.duration || 0.8, ease: EASE_OUT, delay: stagger(opts.gap || 0.07, { startDelay: opts.start || 0 }) });
  }

  once($('.about-inner'), function () { rise($$('.about-title > *, .about-col'), { gap: 0.08 }); });

  once($('#services .section-head'), function () {
    rise($$('#services .section-head > div > *, #services .section-head > .lead'), { gap: 0.08 });
  });
  once($('.service-grid'), function () {
    // Columns cascade left to right; within a column, heading then copy.
    $$('.service').forEach(function (cell, col) {
      rise($$(':scope > *', cell), { start: col * 0.08, gap: 0.05 });
    });
  });

  once($('.process .section'), function () {
    rise($$('.process .section > .eyebrow, .process .section > .h2'), { gap: 0.08 });
  });
  once($('.steps'), function () {
    // Text settles just behind the drafting line drawing in above it.
    $$('.steps li').forEach(function (li, i) {
      rise($$(':scope > *', li), { start: 0.25 + i * 0.09, gap: 0.05, y: 10 });
    });
  });

  once($('.stones-copy'), function () {
    rise($$('.stones-copy > div:first-child > *, .materials > div'), { gap: 0.08 });
  });

  once($('.clients .section'), function () {
    rise($$('.clients .section > .eyebrow, .clients .section > .h2'), { gap: 0.08 });
  });
  once($('.client-grid'), function () { rise($$('.client-card'), { gap: 0.1, y: 18, duration: 0.9 }); });

  once($('.why'), function () { rise($$('.why > .eyebrow, .why > .h2'), { gap: 0.08 }); });
  once($('.stats'), function () { rise($$('.stat'), { gap: 0.08 }); });

  once($('.contact-inner'), function () { rise($$('.contact-copy > *, .contact-actions'), { gap: 0.08 }); });

  /* ---------------------------------------------------------------------
     3. Scroll-linked depth — transform only, driven by the scroll timeline.
     The drawing trails the page slightly as the hero leaves; the stone tray
     drifts within its panel.
     ------------------------------------------------------------------- */
  scroll(animate(heroVisual, { y: [0, 64] }, { ease: 'linear' }),
    { target: hero, offset: ['start start', 'end start'] });

  var tray = $('.stones-visual svg');
  if (tray) {
    scroll(animate(tray, { y: [16, -16] }, { ease: 'linear' }),
      { target: $('.stones-visual'), offset: ['start end', 'end start'] });
  }

  /* ---------------------------------------------------------------------
     4. The ring — a drawing you can lean into.
     (a) Depth: on fine pointers the drawing tilts toward the cursor and its
         layers separate — grid furthest back, dimensions floating in front,
         the glow drifting across the stone like light. Springs, no bounce.
     (b) Stages: SKETCH / CAD / RENDER / FINISHED jump the drawing to that
         point of its timeline, masked by a brief blur so the cut reads as a
         single change.
     ------------------------------------------------------------------- */
  var tilt = $('.pgc-tilt');
  var svg = $('.pgc');
  var layers = $$('.pgc-layer').map(function (el) { return { el: el, d: parseFloat(el.getAttribute('data-depth')) }; });
  var SPRING = { type: 'spring', stiffness: 110, damping: 22, mass: 0.7 };

  var px = 0, py = 0, raf = 0, tracking = false;
  function applyTilt() {
    raf = 0;
    animate(tilt, { rotateY: px * 8, rotateX: -py * 6 }, SPRING);
    layers.forEach(function (l) { animate(l.el, { x: px * l.d * 14, y: py * l.d * 10 }, SPRING); });
  }
  function onMove(e) {
    var r = heroVisual.getBoundingClientRect();
    px = Math.max(-0.5, Math.min(0.5, (e.clientX - (r.left + r.width / 2)) / r.width));
    py = Math.max(-0.5, Math.min(0.5, (e.clientY - (r.top + r.height / 2)) / r.height));
    if (!raf) raf = requestAnimationFrame(applyTilt);
  }
  function onLeave() { px = 0; py = 0; if (!raf) raf = requestAnimationFrame(applyTilt); }
  function syncTracking() {
    var want = finePointer.matches && wide.matches;
    if (want === tracking) return;
    tracking = want;
    if (want) {
      hero.addEventListener('pointermove', onMove);
      hero.addEventListener('pointerleave', onLeave);
    } else {
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
      onLeave();
    }
  }
  syncTracking();
  wide.addEventListener('change', syncTracking);
  finePointer.addEventListener('change', syncTracking);

  $$('.pgc-stage').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var t = parseFloat(btn.getAttribute('data-t')) * 1000;
      svg.getAnimations({ subtree: true }).forEach(function (a) {
        if (typeof CSSAnimation !== 'undefined' && a instanceof CSSAnimation && a.animationName.indexOf('pgc-') === 0) {
          a.currentTime = t;
        }
      });
      animate(svg, { opacity: [0.5, 1], filter: ['blur(4px)', 'blur(0px)'] }, { duration: 0.5, ease: EASE_OUT });
    });
  });

  /* ---------------------------------------------------------------------
     5. Navigation — a single hairline glides between links on hover and
     rests under the section currently in view.
     ------------------------------------------------------------------- */
  var nav = $('.nav');
  var navLinks = $$('.nav-links a:not(.btn)');
  if (nav && navLinks.length) {
    var ind = document.createElement('span');
    ind.className = 'nav-ind';
    ind.setAttribute('aria-hidden', 'true');
    nav.appendChild(ind);

    var current = null, shown = false;
    var GLIDE = { type: 'spring', visualDuration: 0.35, bounce: 0 };

    var moveTo = function (link) {
      if (!link || !wide.matches) {
        if (shown) animate(ind, { opacity: 0 }, { duration: 0.2 });
        shown = false;
        return;
      }
      var nr = nav.getBoundingClientRect(), r = link.getBoundingClientRect();
      var to = { x: r.left - nr.left, y: r.bottom - nr.top + 6, scaleX: r.width / 100 };
      if (!shown) {
        animate(ind, to, { duration: 0 });                 // appear in place, don't slide in from 0
        animate(ind, { opacity: 1 }, { duration: 0.2 });
        shown = true;
      } else {
        animate(ind, to, GLIDE);
      }
    };

    navLinks.forEach(function (link) {
      link.addEventListener('pointerenter', function () { if (finePointer.matches) moveTo(link); });
      link.addEventListener('focus', function () { moveTo(link); });
      link.addEventListener('blur', function () { moveTo(current); });

      var section = document.querySelector(link.getAttribute('href'));
      if (!section) return;
      inView(section, function () {
        navLinks.forEach(function (l) { l.classList.toggle('is-current', l === link); });
        current = link;
        moveTo(link);
        return function () {
          if (current === link) {
            link.classList.remove('is-current');
            current = null;
            moveTo(null);
          }
        };
      }, { margin: '-45% 0px -50% 0px' });
    });
    $('.nav-links').addEventListener('pointerleave', function () { moveTo(current); });
    window.addEventListener('resize', function () { shown = false; moveTo(current); });
  }
})();
