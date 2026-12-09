/* Banner immersif — interaction (profondeur, projecteur, scroll, terminal, carte projet).
 * Aucune dépendance. Le banner est complet sans ce script : il n'ajoute que le mouvement.
 */
(function () {
  'use strict';

  var hero = document.querySelector('[data-ar-hero]');
  if (!hero) return;
  var stage = hero.querySelector('[data-ar-stage]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var desktop = window.matchMedia('(min-width: 1024px)');
  var onScreen = true;

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) { onScreen = entries[0].isIntersecting; }).observe(hero);
  }

  /* ---------- 1. Profondeur souris + projecteur « encre » ---------- */

  if (finePointer && !reduce) {
    var RADIUS = 170;
    var target = { dx: 0, dy: 0, sx: 0, sy: 0, sr: 0 };
    var cur = { dx: 0, dy: 0, sx: 0, sy: 0, sr: 0 };
    var raf = null;

    var lens = document.createElement('div');
    lens.className = 'ar-hero__lens';
    lens.setAttribute('aria-hidden', 'true');
    stage.appendChild(lens);

    var loop = function () {
      raf = null;
      cur.dx += (target.dx - cur.dx) * 0.07;
      cur.dy += (target.dy - cur.dy) * 0.07;
      cur.sx += (target.sx - cur.sx) * 0.22;
      cur.sy += (target.sy - cur.sy) * 0.22;
      cur.sr += (target.sr - cur.sr) * 0.14;
      stage.style.setProperty('--dx', cur.dx.toFixed(4));
      stage.style.setProperty('--dy', cur.dy.toFixed(4));
      stage.style.setProperty('--sx', cur.sx.toFixed(1) + 'px');
      stage.style.setProperty('--sy', cur.sy.toFixed(1) + 'px');
      stage.style.setProperty('--sr', Math.max(0, cur.sr).toFixed(1) + 'px');
      var moving =
        Math.abs(target.dx - cur.dx) + Math.abs(target.dy - cur.dy) > 0.001 ||
        Math.abs(target.sx - cur.sx) + Math.abs(target.sy - cur.sy) > 0.3 ||
        Math.abs(target.sr - cur.sr) > 0.3;
      if (moving) raf = requestAnimationFrame(loop);
    };
    var kick = function () { if (!raf) raf = requestAnimationFrame(loop); };

    hero.addEventListener('pointermove', function (e) {
      if (!desktop.matches || e.pointerType !== 'mouse') return;
      target.dx = (e.clientX / window.innerWidth) * 2 - 1;
      target.dy = (e.clientY / window.innerHeight) * 2 - 1;
      var r = stage.getBoundingClientRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      // Le projecteur s'efface au-dessus des blocs interactifs (texte, boutons, cartes)
      var overUi = e.target.closest('.ar-hero__intro, .ar-hero__term, .ar-hero__feature') || y > r.height;
      if (cur.sr < 1) { cur.sx = x; cur.sy = y; } // s'ouvre sous le curseur au lieu de glisser
      target.sx = x;
      target.sy = y;
      target.sr = overUi ? 0 : RADIUS;
      kick();
    }, { passive: true });

    hero.addEventListener('pointerleave', function () {
      target.dx = 0;
      target.dy = 0;
      target.sr = 0;
      kick();
    });
  }

  /* ---------- 2. Scroll : le nom s'écarte, le portrait descend ---------- */

  if (!reduce) {
    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var r = hero.getBoundingClientRect();
        var p = Math.min(1, Math.max(0, -r.top / (r.height || 1)));
        stage.style.setProperty('--sp', p.toFixed(4));
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 3. Terminal qui s'écrit ---------- */

  var typed = hero.querySelector('[data-ar-type]');
  var tpl = hero.querySelector('[data-ar-lines]');
  if (typed && tpl && tpl.content && !reduce) {
    var lines = Array.prototype.map.call(tpl.content.querySelectorAll('span'), function (s) { return s.textContent; });
    var li = 0;
    var wait = function (ms) { return new Promise(function (res) { setTimeout(res, ms); }); };
    var idle = async function () { while (!onScreen || document.hidden) await wait(400); };

    if (lines.length > 1) {
      (async function cycle() {
        for (;;) {
          await wait(2600);
          await idle();
          var text = typed.textContent;
          for (var i = text.length; i >= 0; i--) { typed.textContent = text.slice(0, i); await wait(16); }
          li = (li + 1) % lines.length;
          var next = lines[li];
          await wait(250);
          for (var j = 1; j <= next.length; j++) {
            typed.textContent = next.slice(0, j);
            await wait(35 + Math.random() * 45);
          }
        }
      })();
    }
  }

  /* ---------- 4. Carte projet 3D (rotation + inclinaison) ---------- */

  var feature = hero.querySelector('[data-ar-feature]');
  if (feature) {
    var cards = Array.prototype.slice.call(feature.querySelectorAll('.ar-hero__card'));
    var nextBtn = feature.querySelector('[data-ar-next]');
    var idx = 0;
    var hovering = false;

    if (cards.length < 2 && nextBtn) nextBtn.hidden = true;

    var show = function (n) {
      if (cards.length < 2) return;
      var prev = cards[idx];
      idx = (n + cards.length) % cards.length;
      var next = cards[idx];
      prev.classList.remove('is-active', 'is-tilting');
      prev.style.removeProperty('--tx');
      prev.style.removeProperty('--ty');
      prev.classList.add('is-leaving');
      prev.setAttribute('aria-hidden', 'true');
      prev.tabIndex = -1;
      setTimeout(function () { prev.classList.remove('is-leaving'); }, 800);
      next.classList.add('is-active');
      next.removeAttribute('aria-hidden');
      next.tabIndex = 0;
    };

    if (nextBtn) {
      nextBtn.addEventListener('click', function () { show(idx + 1); });
    }

    if (!reduce) {
      setInterval(function () {
        if (!hovering && onScreen && !document.hidden && desktop.matches) show(idx + 1);
      }, 5500);
    }

    feature.addEventListener('pointerenter', function () { hovering = true; });
    feature.addEventListener('pointerleave', function () {
      hovering = false;
      var card = cards[idx];
      card.classList.remove('is-tilting');
      card.style.removeProperty('--tx');
      card.style.removeProperty('--ty');
    });

    if (finePointer && !reduce) {
      feature.addEventListener('pointermove', function (e) {
        var card = cards[idx];
        if (!card.contains(e.target)) return;
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.classList.add('is-tilting');
        card.style.setProperty('--ty', (px * 14).toFixed(2));
        card.style.setProperty('--tx', (py * -10).toFixed(2));
      }, { passive: true });
    }
  }
})();
