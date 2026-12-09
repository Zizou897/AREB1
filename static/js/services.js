/* ============================================================
   Services — pipeline de déploiement qui s'exécute en boucle
   et frise de production synchronisée sur la vidéo.
   Sans JS : toutes les étapes sont cochées, la frise est pleine.
   ============================================================ */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function onVisible(el, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { cb(e.isIntersecting); });
    }, { threshold: 0.25 }).observe(el);
  }

  /* ---------- Pipeline : les étapes de deploy.sh se cochent une à une ---------- */
  function setupPipeline(root) {
    var steps = Array.prototype.slice.call(root.querySelectorAll('[data-step]'));
    var live = root.querySelector('[data-pipe-live]');
    if (!steps.length) return;

    // Durées réalistes (secondes) affichées une fois l'étape terminée
    var durations = [0.9, 4.2, 1.3, 2.6, 1.1];
    function fmt(s) { return s.toFixed(1) + 's'; }

    if (reduced) {
      steps.forEach(function (s, i) { s.querySelector('[data-step-time]').textContent = fmt(durations[i] || 1); });
      return;
    }

    var visible = false, timer = null, index = -1;

    function reset() {
      steps.forEach(function (s) {
        s.classList.remove('is-done', 'is-running');
        s.querySelector('[data-step-time]').textContent = '';
      });
      if (live) live.classList.add('is-off');
      index = -1;
    }

    function next() {
      timer = null;
      if (!visible) return;
      if (index >= 0) {
        var cur = steps[index];
        cur.classList.remove('is-running');
        cur.classList.add('is-done');
        cur.querySelector('[data-step-time]').textContent = fmt(durations[index] || 1);
      }
      index++;
      if (index < steps.length) {
        steps[index].classList.add('is-running');
        timer = setTimeout(next, 450 + (durations[index] || 1) * 160);
      } else {
        if (live) live.classList.remove('is-off');
        timer = setTimeout(function () { reset(); next(); }, 3200);
      }
    }

    onVisible(root, function (isIn) {
      visible = isIn;
      if (isIn && !timer) { reset(); next(); }
      if (!isIn && timer) { clearTimeout(timer); timer = null; }
    });
  }

  /* ---------- Frise : avance avec la lecture de la vidéo ---------- */
  function setupReel(root) {
    var video = root.querySelector('video');
    var fill = root.querySelector('[data-reel-fill]');
    var stages = Array.prototype.slice.call(root.querySelectorAll('[data-reel-stage]'));
    if (!video || !fill || !stages.length) return;

    function paint(p) {
      fill.style.setProperty('--p', p.toFixed(4));
      var active = Math.min(stages.length - 1, Math.floor(p * stages.length));
      stages.forEach(function (li, i) {
        li.classList.toggle('is-active', i === active);
        li.classList.toggle('is-past', i < active);
      });
    }

    if (reduced) { paint(1); return; }

    var raf = null;
    function loop() {
      if (video.duration) paint(video.currentTime / video.duration);
      raf = video.paused ? null : requestAnimationFrame(loop);
    }
    video.addEventListener('play', function () { if (!raf) raf = requestAnimationFrame(loop); });
    video.addEventListener('seeked', loop);
    paint(0);
    if (!video.paused) raf = requestAnimationFrame(loop);
  }

  function init() {
    var pipe = document.querySelector('[data-svc-pipeline]');
    var reel = document.querySelector('[data-svc-reel]');
    if (pipe) setupPipeline(pipe);
    if (reel) setupReel(reel);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
