/* ==========================================================================
   Pangea — motion layer (Motion, motion.dev)
   Additive only: the page is complete without it. The inline head script
   adds .m when motion is allowed; CSS holds animated elements hidden under
   .m until this file brings them in.
   ========================================================================== */
(function () {
  if (!window.Motion) return;
  window.__motion = true;

  var root = document.documentElement;
  if (!root.classList.contains('m')) return;   // reduced motion / fallback path

  var animate = Motion.animate, scroll = Motion.scroll, inView = Motion.inView, stagger = Motion.stagger;
  var EASE_OUT = [0.23, 1, 0.32, 1];
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

  function splitWords(el) {
    var words = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span'); s.className = 'w'; s.textContent = part;
            frag.appendChild(s); words.push(s);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) { walk(child); }
      });
    })(el);
    return words;
  }

  /* ---------------------------------------------------------------------
     1. Hero — words resolve out of a soft blur, then the supporting copy.
        Waits for the web fonts (max 0.8s) so nothing swaps mid-animation.
     ------------------------------------------------------------------- */
  var title = $('.hero-title');
  var titleWords = splitWords(title);
  var played = false;
  function playHero() {
    if (played) return; played = true;
    title.style.opacity = 1;
    animate($('.hero .kicker'), { opacity: [0, 1], y: [8, 0] }, { duration: 0.8, ease: EASE_OUT });
    animate(titleWords,
      { opacity: [0, 1], y: ['0.2em', '0em'], filter: ['blur(12px)', 'blur(0px)'] },
      { duration: 1.2, ease: EASE_OUT, delay: stagger(0.06, { startDelay: 0.12 }) });
    animate($('.hero-intro'), { opacity: [0, 1], y: [14, 0] }, { duration: 1, ease: EASE_OUT, delay: 0.6 });
    animate($('.hero .hero-actions'), { opacity: [0, 1], y: [14, 0] }, { duration: 1, ease: EASE_OUT, delay: 0.72 });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(playHero);
  setTimeout(playHero, 800);

  /* ---------------------------------------------------------------------
     2. Reveals — each .rv rises 16px and fades in once, staggered against
        its .rv siblings. One curve, short travel.
     ------------------------------------------------------------------- */
  $$('.rv').forEach(function (el) {
    if (el.closest('.hero')) return;
    var sibs = $$(':scope > .rv', el.parentElement);
    var i = Math.max(0, sibs.indexOf(el));
    var stop = inView(el, function () {
      animate(el, { opacity: [0, 1], y: [16, 0] }, { duration: 0.9, ease: EASE_OUT, delay: i * 0.08 });
      stop();
    }, { margin: '0px 0px -10% 0px' });
  });

  /* ---------------------------------------------------------------------
     3. The story — the ring's own CSS timeline is paused and driven by
        scroll. Sketch → CAD → Render → Finished, with captions and a
        progress bar following the drawing. The playhead eases toward the
        scroll position, so it glides rather than ticks.
     ------------------------------------------------------------------- */
  var svg = $('.pgc');
  var track = $('.story-track');
  var anims = svg.getAnimations({ subtree: true }).filter(function (a) {
    return a.animationName && a.animationName.indexOf('pgc-') === 0;
  });
  anims.forEach(function (a) { a.pause(); });

  var T0 = 2800, T1 = 12800;                       // ms on the 16s drawing timeline
  var BOUNDS = [T0, 4480, 7360, 9760, T1];        // stage starts (CAD, Render, Finished) from the keyframes
  var captions = $$('.caption');
  var bars = $$('.stage-bar li');
  var fills = $$('.stage-fill');
  var target = T0, playhead = T0, raf = 0, activeStage = -1;

  function render() {
    raf = 0;
    playhead += (target - playhead) * 0.14;
    if (Math.abs(target - playhead) < 2) playhead = target;
    anims.forEach(function (a) { a.currentTime = playhead; });

    var stage = 0;
    for (var s = 1; s < 4; s++) if (playhead >= BOUNDS[s]) stage = s;
    if (stage !== activeStage) {
      activeStage = stage;
      captions.forEach(function (c, i) { c.classList.toggle('is-active', i === stage); });
      bars.forEach(function (b, i) { b.classList.toggle('is-active', i === stage); });
    }
    fills.forEach(function (f, i) {
      f.style.transform = 'scaleX(' + clamp01((playhead - BOUNDS[i]) / (BOUNDS[i + 1] - BOUNDS[i])) + ')';
    });
    if (playhead !== target) raf = requestAnimationFrame(render);
  }
  scroll(function (p) {
    target = T0 + clamp01(p) * (T1 - T0);
    if (!raf) raf = requestAnimationFrame(render);
  }, { target: track, offset: ['start start', 'end end'] });
  render();

  // Stage labels jump to their stage: scroll to the point in the track whose progress maps to that stage's start.
  $$('.stage-jump').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var i = Number(btn.getAttribute('data-stage'));
      var frac = i === 0 ? 0 : clamp01((BOUNDS[i] - T0) / (T1 - T0) + 0.03);
      var top = track.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + frac * (track.offsetHeight - window.innerHeight), behavior: 'smooth' });
    });
  });

  /* ---------------------------------------------------------------------
     4. Statement — words brighten in reading order as it scrolls through.
     ------------------------------------------------------------------- */
  var statement = $('.statement');
  if (statement) {
    var sw = splitWords(statement);
    var n = sw.length;
    scroll(function (p) {
      var pos = clamp01(p) * (n + 2);
      for (var i = 0; i < n; i++) {
        var a = 0.16 + 0.84 * clamp01(pos - i);
        sw[i].style.color = 'rgba(56, 47, 41,' + a.toFixed(3) + ')';
      }
    }, { target: statement, offset: ['start 0.85', 'end 0.4'] });
  }

  /* ---------------------------------------------------------------------
     5. Hero film — the bench fades up behind the headline, then drifts
        (slow push-in, copy lifts away) as the hero scrolls off.
        Scroll-linked, so it is always reversible.
     ------------------------------------------------------------------- */
  var hero = $('.hero');
  var heroBg = $('.hero-bg');
  if (heroBg) {
    animate(heroBg, { opacity: [0, 1] }, { duration: 1.8, ease: EASE_OUT, delay: 0.2 });
    animate($('.hero-film-ui'), { opacity: [0, 1] }, { duration: 1, ease: EASE_OUT, delay: 1.2 });
    var offs = { target: hero, offset: ['start start', 'end start'] };
    scroll(animate(heroBg.querySelector('video'), { scale: [1, 1.12] }, { ease: 'linear' }), offs);
    scroll(animate($('.hero-inner'), { y: [0, -80], opacity: [1, 0.15] }, { ease: 'linear' }), offs);
  }

  /* ---------------------------------------------------------------------
     6. Images — open out of a soft inset while the photo settles from a
        slight zoom. Once each, on enter.
     ------------------------------------------------------------------- */
  $$('.reveal').forEach(function (el) {
    var img = el.querySelector('img');
    var r = getComputedStyle(el).borderTopLeftRadius || '0px';
    var stop = inView(el, function () {
      animate(el, { clipPath: ['inset(7% 7% 7% 7% round ' + r + ')', 'inset(0% 0% 0% 0% round ' + r + ')'] },
        { duration: 1.1, ease: [0.77, 0, 0.175, 1] });
      if (img) animate(img, { scale: [1.12, 1] }, { duration: 1.5, ease: EASE_OUT });
      stop();
    }, { margin: '0px 0px -12% 0px' });
  });

  /* ---------------------------------------------------------------------
     7. Navigation — the link for the section in view is lit.
     ------------------------------------------------------------------- */
  var navLinks = $$('.nav-links a');
  navLinks.forEach(function (link) {
    var section = document.querySelector(link.getAttribute('href'));
    if (!section) return;
    inView(section, function () {
      navLinks.forEach(function (l) { l.classList.toggle('is-current', l === link); });
      return function () { link.classList.remove('is-current'); };
    }, { margin: '-45% 0px -50% 0px' });
  });
})();
