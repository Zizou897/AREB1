/* ============================================================
   Sections : faisceaux d'architecture (Compétences), vignettes vidéo
   (Studio IA), sélecteur de témoignages.
   Tout reste lisible sans JS ; prefers-reduced-motion respecté.
   ============================================================ */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SVGNS = 'http://www.w3.org/2000/svg';

  /* ---------- Compétences : faisceaux autour de Django ---------- */
  function setupArch(root) {
    var stage = root.querySelector('[data-stk-stage]');
    var svg = root.querySelector('[data-stk-beams]');
    var hub = root.querySelector('[data-node="django"]');
    var nodes = Array.prototype.slice.call(root.querySelectorAll('[data-node]'));
    var panels = Array.prototype.slice.call(root.querySelectorAll('[data-panel]'));
    if (!stage || !svg || !hub || !nodes.length) return;

    root.setAttribute('data-js', '');
    var beams = {}; // nom du bloc -> tracé lumineux

    function select(name) {
      nodes.forEach(function (n) {
        var on = n.getAttribute('data-node') === name;
        n.classList.toggle('is-active', on);
        n.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      panels.forEach(function (p) { p.classList.toggle('is-active', p.getAttribute('data-panel') === name); });
      Object.keys(beams).forEach(function (k) {
        beams[k].classList.toggle('is-hot', k === name || name === 'django');
      });
    }

    function draw() {
      // On garde <defs>, on retire les anciens tracés
      Array.prototype.slice.call(svg.querySelectorAll('path')).forEach(function (p) { p.remove(); });
      beams = {};
      if (getComputedStyle(svg).display === 'none') return;
      var box = stage.getBoundingClientRect();
      var h = hub.getBoundingClientRect();
      nodes.forEach(function (n) {
        if (n === hub) return;
        var r = n.getBoundingClientRect();
        var left = r.right <= h.left;
        var x1 = (left ? r.right : r.left) - box.left;
        var y1 = r.top + r.height / 2 - box.top;
        var x2 = (left ? h.left : h.right) - box.left;
        var y2 = h.top + h.height / 2 - box.top;
        var mx = (x1 + x2) / 2;
        var d = 'M' + x1 + ',' + y1 + ' C' + mx + ',' + y1 + ' ' + mx + ',' + y2 + ' ' + x2 + ',' + y2;
        var base = document.createElementNS(SVGNS, 'path');
        base.setAttribute('d', d);
        base.setAttribute('class', 'stk-beam-base');
        var glow = document.createElementNS(SVGNS, 'path');
        glow.setAttribute('d', d);
        glow.setAttribute('pathLength', '100');
        // Côté droit : la requête repart du hub vers la base / le serveur
        glow.setAttribute('class', 'stk-beam-glow' + (left ? '' : ' is-reverse'));
        glow.style.animationDelay = (-Math.random() * 2.6).toFixed(2) + 's';
        svg.appendChild(base);
        svg.appendChild(glow);
        beams[n.getAttribute('data-node')] = glow;
      });
      var current = root.querySelector('[data-node].is-active');
      select(current ? current.getAttribute('data-node') : 'django');
    }

    nodes.forEach(function (n) {
      n.addEventListener('click', function () { select(n.getAttribute('data-node')); });
      n.addEventListener('mouseenter', function () {
        if (window.matchMedia('(hover: hover)').matches) select(n.getAttribute('data-node'));
      });
    });

    draw();
    if ('ResizeObserver' in window) new ResizeObserver(function () { draw(); }).observe(stage);
    else window.addEventListener('resize', draw, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  }

  /* ---------- Studio IA : lecture au survol, timecode en direct ---------- */
  function setupStudio() {
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-std-card]'));
    if (!cards.length || reduced) return;
    var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var hint = document.querySelector('[data-std-hint]');
    if (hint && canHover) hint.hidden = false;

    function pad(n) { return (n < 10 ? '0' : '') + n; }

    cards.forEach(function (card) {
      var video = card.querySelector('video');
      var tc = card.querySelector('[data-std-tc]');
      var state = card.querySelector('[data-std-state]');
      if (!video) return;
      var raf = null;

      function tick() {
        var t = video.currentTime || 0;
        var fr = Math.floor((t % 1) * 24);
        tc.textContent = pad(Math.floor(t / 60)) + ':' + pad(Math.floor(t % 60)) + ':' + pad(fr);
        raf = video.paused ? null : requestAnimationFrame(tick);
      }
      function play() {
        if (video.hasAttribute('data-src')) {
          video.src = video.getAttribute('data-src');
          video.removeAttribute('data-src');
        }
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      }
      function stop() { video.pause(); }

      video.addEventListener('playing', function () {
        card.classList.add('is-playing');
        if (state) state.textContent = 'PLAY';
        if (!raf) raf = requestAnimationFrame(tick);
      });
      video.addEventListener('pause', function () {
        card.classList.remove('is-playing');
        if (state) state.textContent = 'STANDBY';
      });

      // Écrans tactiles : pas de lecture automatique (fichiers lourds, forfaits mobiles) ;
      // l'affiche reste et un toucher ouvre le spot dans la fenêtre modale.
      if (canHover) {
        card.addEventListener('pointerenter', play);
        card.addEventListener('pointerleave', stop);
        card.addEventListener('focus', play);
        card.addEventListener('blur', stop);
      }
    });
  }

  /* ---------- Témoignages : une voix à la fois ---------- */
  function setupTestimonials(root) {
    var items = Array.prototype.slice.call(root.querySelectorAll('[data-tst-item]'));
    if (items.length < 2) return;
    var nav = root.querySelector('[data-tst-nav]');
    var indexEl = root.querySelector('[data-tst-index]');
    var bar = root.querySelector('[data-tst-bar]');
    var fill = root.querySelector('[data-tst-fill]');
    var DURATION = 7000;
    var current = 0, timer = null, paused = false, visible = false;

    root.setAttribute('data-js', '');
    if (nav) nav.hidden = false;

    function show(i) {
      current = (i + items.length) % items.length;
      items.forEach(function (el, k) {
        el.classList.toggle('is-active', k === current);
        el.setAttribute('aria-hidden', k === current ? 'false' : 'true');
      });
      if (indexEl) indexEl.textContent = (current < 9 ? '0' : '') + (current + 1);
      restart();
    }
    function restart() {
      clearTimeout(timer);
      timer = null;
      if (reduced || !fill) return;
      fill.style.transition = 'none';
      fill.style.transform = 'scaleX(0)';
      if (paused || !visible) return;
      void fill.offsetWidth; // relance la transition
      fill.style.transition = 'transform ' + DURATION + 'ms linear';
      fill.style.transform = 'scaleX(1)';
      timer = setTimeout(function () { show(current + 1); }, DURATION);
    }

    root.querySelector('[data-tst-prev]').addEventListener('click', function () { show(current - 1); });
    root.querySelector('[data-tst-next]').addEventListener('click', function () { show(current + 1); });

    if (!reduced && bar) {
      bar.hidden = false;
      root.addEventListener('pointerenter', function () { paused = true; restart(); });
      root.addEventListener('pointerleave', function () { paused = false; restart(); });
      root.addEventListener('focusin', function () { paused = true; restart(); });
      root.addEventListener('focusout', function () { paused = false; restart(); });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) { visible = e.isIntersecting; restart(); });
        }, { threshold: 0.4 }).observe(root);
      } else { visible = true; }
    }
    show(0);
  }

  /* ---------- Footer : heure d'Abidjan, apparition du nom, retour en haut ---------- */
  function setupFooter(root) {
    var wrap = root.querySelector('[data-ftr-clock-wrap]');
    var clock = root.querySelector('[data-ftr-clock]');
    if (wrap && clock && window.Intl && Intl.DateTimeFormat) {
      var fmt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Abidjan' });
      var tickClock = function () { clock.textContent = fmt.format(new Date()); };
      tickClock();
      wrap.hidden = false;
      setInterval(tickClock, 15000);
    }

    if (!reduced && 'IntersectionObserver' in window) {
      root.setAttribute('data-js', '');
      var mark = root.querySelector('.ftr__mark');
      new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          root.classList.add('is-in');
          obs.disconnect();
        });
      }, { threshold: 0.35 }).observe(mark || root);
    }

    var top = root.querySelector('[data-ftr-top]');
    if (top) top.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  function init() {
    var ftr = document.querySelector('[data-ftr]');
    if (ftr) setupFooter(ftr);
    var arch = document.querySelector('[data-stk-arch]');
    var tst = document.querySelector('[data-tst]');
    if (arch) setupArch(arch);
    setupStudio();
    if (tst) setupTestimonials(tst);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
