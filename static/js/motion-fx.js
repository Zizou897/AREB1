/* Portfolio Azeez — couche d'effets Motion (progressive enhancement).
 * Dépend de motion-lite.js (window.MotionLite). Sans lui, ou avec
 * prefers-reduced-motion, le site reste 100 % fonctionnel et statique.
 */
(function () {
  'use strict';

  var M = window.MotionLite;
  if (!M) return;

  var animate = M.animate;
  var scroll = M.scroll;
  var inView = M.inView;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var EASE = [0.16, 1, 0.3, 1]; // out-expo, cohérent avec --ease-out-expo

  /* ---------- Spotlight : liseré lumineux qui suit le curseur (cartes) ---------- */

  function setupSpotlight() {
    if (!finePointer) return;
    document.addEventListener('pointermove', function (e) {
      var card = e.target.closest && e.target.closest('.bento-card');
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  if (reduce) { setupSpotlight(); return; }

  /* ---------- Titres : révélation mot par mot ---------- */

  function splitWords(el) {
    var words = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span');
            w.className = 'fx-word';
            w.textContent = part;
            frag.appendChild(w);
            words.push(w);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child);
        }
      });
    })(el);
    return words;
  }

  function revealWords(words, startDelay) {
    words.forEach(function (w, i) {
      animate(
        w,
        { opacity: [0, 1], transform: ['translateY(0.55em)', 'translateY(0)'] },
        { duration: 0.8, delay: (startDelay || 0) + i * 0.06, ease: EASE }
      );
    });
  }

  function setupHeadings() {
    var vh = window.innerHeight;
    var heading = document.querySelector('#accueil h1:not(.ar-hero__name)');
    if (heading) {
      var heroWords = splitWords(heading);
      heroWords.forEach(function (w) { w.style.opacity = '0'; });
      revealWords(heroWords, 0.1);
    }
    document.querySelectorAll('main h2').forEach(function (h) {
      var words = splitWords(h);
      if (!words.length) return;
      if (h.getBoundingClientRect().top < vh * 0.9) return; // déjà visible : on ne masque pas
      words.forEach(function (w) { w.style.opacity = '0'; });
      inView(h, function () { revealWords(words, 0); }, { amount: 0.6 });
    });
  }

  /* ---------- Barre de progression de lecture ---------- */

  function setupProgress() {
    var bar = document.createElement('div');
    bar.setAttribute('aria-hidden', 'true');
    bar.style.cssText =
      'position:fixed;top:0;left:0;right:0;height:2px;z-index:70;pointer-events:none;' +
      'transform-origin:0 50%;transform:scaleX(0);' +
      'background:linear-gradient(90deg,var(--violet,#8b5cf6),var(--cyan,#22d3ee))';
    document.body.appendChild(bar);
    scroll(animate(bar, { transform: ['scaleX(0)', 'scaleX(1)'] }, { ease: 'linear' }));
  }

  /* ---------- Hero : profondeur au scroll ---------- */

  function setupHeroParallax() {
    var hero = document.getElementById('accueil');
    if (!hero) return;
    hero.querySelectorAll('[data-fx-parallax]').forEach(function (el) {
      var dist = parseFloat(el.getAttribute('data-fx-parallax')) || 40;
      scroll(
        animate(el, { transform: ['translateY(0px)', 'translateY(-' + dist + 'px)'] }, { ease: 'linear' }),
        { target: hero, offset: ['start start', 'end start'] }
      );
    });
  }

  /* ---------- Projets : pile de cartes collantes (desktop) ---------- */

  var deckStops = [];

  function teardownDeck() {
    deckStops.forEach(function (stop) { stop(); });
    deckStops = [];
    document.querySelectorAll('[data-stack-deck] > *').forEach(function (c) {
      c.style.transform = '';
      c.style.filter = '';
    });
  }

  /* Cartes plus hautes que l'écran (services sur téléphone) : on les colle par le bas
     (top négatif) pour qu'elles défilent entièrement avant d'être recouvertes. */
  function fitDeckTops(decks) {
    var vh = window.innerHeight;
    decks.forEach(function (deck) {
      Array.prototype.forEach.call(deck.children, function (card) {
        card.style.removeProperty('--deck-top');
        var top = parseFloat(getComputedStyle(card).top) || 0;
        var h = card.offsetHeight;
        if (h + top > vh - 16) card.style.setProperty('--deck-top', (vh - h - 16) + 'px');
      });
    });
  }

  function setupDeck() {
    var decks = document.querySelectorAll('[data-stack-deck]');
    if (!decks.length) return;
    var lg = window.matchMedia('(min-width: 1024px)');
    var lastWidth = window.innerWidth;

    function build() {
      teardownDeck();
      fitDeckTops(decks);
      decks.forEach(function (deck) {
        var cards = Array.prototype.slice.call(deck.children);
        // Même effet partout ; recul un peu plus doux sur petit écran.
        var depth = lg.matches ? 0.05 : 0.04;
        cards.forEach(function (card, i) {
          var next = cards[i + 1];
          if (!next) return;
          deckStops.push(scroll(
            animate(card, {
              transform: ['scale(1)', 'scale(' + (1 - depth - i * 0.005) + ')'],
              filter: ['brightness(1)', 'brightness(0.5)']
            }, { ease: 'linear' }),
            { target: next, offset: ['start end', 'start start'] }
          ));
        });
      });
    }

    build();
    if (lg.addEventListener) lg.addEventListener('change', build);
    // Recalcule si la largeur change (rotation) ; ignore la barre d'adresse mobile qui ne change que la hauteur.
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      build();
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitDeckTops(decks); });
  }

  /* ---------- Bandeau technos : la vitesse suit celle du scroll ---------- */

  function setupMarquee() {
    var root = document.querySelector('[data-tech-marquee]');
    if (!root) return;
    var track = root.querySelector('.tech-marquee__track');
    var group = track && track.firstElementChild;
    if (!group || !('IntersectionObserver' in window)) return;

    root.setAttribute('data-js', ''); // coupe l'animation CSS de secours
    var BASE = 48;      // px/s au repos
    var x = 0, width = group.getBoundingClientRect().width;
    var boost = 0, lastY = window.scrollY, last = 0, visible = false, running = false;

    if ('ResizeObserver' in window) {
      new ResizeObserver(function () { width = group.getBoundingClientRect().width; }).observe(group);
    }

    function tick(now) {
      if (!visible) { running = false; return; }
      var dt = Math.min((now - last) / 1000, 0.05) || 0.016;
      last = now;
      var y = window.scrollY;
      var velocity = Math.abs(y - lastY) / dt;          // px/s
      lastY = y;
      boost += (Math.min(velocity * 0.4, 1100) - boost) * Math.min(1, dt * 6);
      x -= (BASE + boost) * dt;
      if (width && x <= -width) x += width;
      track.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
      requestAnimationFrame(tick);
    }

    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && !running) {
        running = true;
        last = performance.now();
        lastY = window.scrollY;
        requestAnimationFrame(tick);
      }
    }, { rootMargin: '100px' }).observe(root);
  }

  /* ---------- À propos : le manifeste s'allume mot à mot au scroll ---------- */

  function onScrollFrame(fn) {
    var ticking = false;
    var handler = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; fn(); });
    };
    window.addEventListener('scroll', handler, { passive: true });
    window.addEventListener('resize', handler, { passive: true });
    fn();
  }

  function setupScrollText() {
    document.querySelectorAll('[data-scroll-text]').forEach(function (el) {
      var words = splitWords(el);
      var n = words.length;
      if (!n) return;
      onScrollFrame(function () {
        var r = el.getBoundingClientRect();
        var vh = window.innerHeight;
        var start = vh * 0.85; // le premier mot s'allume quand le texte entre ici
        var end = vh * 0.35;   // tout est allumé quand le bas du texte atteint ce point
        var p = (start - r.top) / (start - end + r.height);
        var lit = Math.max(0, Math.min(1, p)) * n;
        for (var i = 0; i < n; i++) {
          words[i].style.opacity = Math.max(0.16, Math.min(1, lit - i + 0.5)).toFixed(2);
        }
      });
    });
  }

  /* ---------- À propos : visuels qui dérivent chacun à leur vitesse ---------- */

  function setupScatter() {
    var root = document.querySelector('[data-about-scatter]');
    if (!root) return;
    var items = Array.prototype.slice.call(root.querySelectorAll('[data-speed]'));
    if (!items.length) return;
    var mq = window.matchMedia('(min-width: 1024px)');
    onScrollFrame(function () {
      if (!mq.matches) {
        items.forEach(function (it) { it.style.removeProperty('--drift'); });
        return;
      }
      var r = root.getBoundingClientRect();
      var vh = window.innerHeight;
      if (r.bottom < -200 || r.top > vh + 200) return;
      var p = ((vh - r.top) / (vh + r.height)) * 2 - 1; // -1 → 1 pendant la traversée
      items.forEach(function (it) {
        it.style.setProperty('--drift', (p * parseFloat(it.getAttribute('data-speed'))).toFixed(1));
      });
    });
  }

  /* ---------- Init ---------- */

  function init() {
    setupSpotlight();
    setupHeadings();
    setupProgress();
    setupHeroParallax();
    setupDeck();
    setupMarquee();
    setupScrollText();
    setupScatter();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
