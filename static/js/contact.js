/* Section Contact — globe en pointillés, horloge d'Abidjan, copie de l'email, jauge du formulaire.
 * Aucune dépendance ; la section reste complète sans ce script.
 */
(function () {
  'use strict';

  var section = document.getElementById('contact');
  if (!section) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Horloge (Abidjan = GMT, sans heure d'été) ---------- */

  var clock = section.querySelector('[data-contact-clock]');
  var clockWrap = section.querySelector('[data-contact-clock-wrap]');
  if (clock && clockWrap && window.Intl) {
    var fmt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Abidjan' });
    var tick = function () {
      var now = new Date();
      clock.textContent = fmt.format(now);
      clock.setAttribute('datetime', now.toISOString());
    };
    tick();
    setInterval(tick, 15000);
    clockWrap.hidden = false;
  }

  /* ---------- Copier l'email ---------- */

  if (navigator.clipboard && window.isSecureContext) {
    section.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.hidden = false;
      btn.addEventListener('click', function () {
        navigator.clipboard.writeText(btn.getAttribute('data-copy')).then(function () {
          btn.textContent = btn.getAttribute('data-done');
          btn.classList.add('is-done');
          setTimeout(function () {
            btn.textContent = btn.getAttribute('data-label');
            btn.classList.remove('is-done');
          }, 1800);
        });
      });
    });
  }

  /* ---------- Jauge de remplissage du formulaire ---------- */

  var card = section.querySelector('[data-contact-card]');
  var progress = section.querySelector('[data-contact-progress]');
  if (card && progress) {
    var bar = progress.querySelector('[data-progress-bar]');
    var count = progress.querySelector('[data-progress-count]');
    var update = function () {
      var form = card.querySelector('#contact-form');
      if (!form) { progress.hidden = true; return; } // message de succès affiché
      progress.hidden = false;
      var filled = 0;
      ['full_name', 'email', 'message'].forEach(function (name) {
        var field = form.elements[name];
        if (!field) return;
        var v = field.value.trim();
        if (name === 'email' ? /.+@.+\..+/.test(v) : v.length > 1) filled++;
      });
      count.textContent = filled;
      bar.style.setProperty('--p', (filled / 3).toFixed(3));
    };
    card.addEventListener('input', update);
    // Le formulaire est remplacé en outerHTML : la cible d'origine est détachée,
    // donc on recalcule après chaque swap (coût négligeable).
    document.body.addEventListener('htmx:afterSettle', update);
    update();
  }

  /* ---------- Globe en pointillés avec Abidjan ---------- */

  var canvas = section.querySelector('[data-contact-globe]');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var DEG = Math.PI / 180;
  var HOME = { lat: 5.36 * DEG, lon: -4.01 * DEG };
  var TILT = -16 * DEG;

  // Points répartis uniformément sur la sphère (spirale de Fibonacci)
  var N = 900;
  var points = [];
  var golden = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < N; i++) {
    var y = 1 - (i / (N - 1)) * 2;
    var r = Math.sqrt(1 - y * y);
    var th = golden * i;
    points.push([Math.cos(th) * r, y, Math.sin(th) * r]);
  }

  var rot = -HOME.lon; // commence face à Abidjan
  var dragging = false, lastX = 0, velocity = 0, visible = true, raf = null, t0 = 0;
  var W = 0, H = 0, dpr = 1;

  function resize() {
    var rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function project(x, y, z) {
    // rotation autour de l'axe vertical, puis inclinaison
    var cr = Math.cos(rot), sr = Math.sin(rot);
    var x1 = x * cr + z * sr;
    var z1 = -x * sr + z * cr;
    var ct = Math.cos(TILT), st = Math.sin(TILT);
    var y2 = y * ct - z1 * st;
    var z2 = y * st + z1 * ct;
    return [x1, y2, z2];
  }

  function draw(time) {
    var R = Math.min(W, H) * 0.44;
    var cx = W / 2, cy = H / 2;
    ctx.clearRect(0, 0, W, H);

    // halo du globe
    var g = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 1.15);
    g.addColorStop(0, 'rgba(34,211,238,0)');
    g.addColorStop(0.85, 'rgba(34,211,238,0.06)');
    g.addColorStop(1, 'rgba(34,211,238,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

    for (var i = 0; i < N; i++) {
      var p = points[i];
      var q = project(p[0], p[1], p[2]);
      if (q[2] < -0.05) continue;
      var a = 0.12 + q[2] * 0.55;
      ctx.fillStyle = 'rgba(196,199,200,' + a.toFixed(3) + ')';
      ctx.fillRect(cx + q[0] * R - 0.9, cy - q[1] * R - 0.9, 1.8, 1.8);
    }

    // Abidjan
    var hx = Math.cos(HOME.lat) * Math.sin(HOME.lon);
    var hy = Math.sin(HOME.lat);
    var hz = Math.cos(HOME.lat) * Math.cos(HOME.lon);
    // même convention que les points : x = sin(lon), z = cos(lon)
    var h = project(hx, hy, hz);
    if (h[2] > 0) {
      var px = cx + h[0] * R, py = cy - h[1] * R;
      var pulse = reduce ? 0.5 : ((time || 0) % 2000) / 2000;
      ctx.strokeStyle = 'rgba(34,211,238,' + (0.7 * (1 - pulse)).toFixed(3) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(px, py, 4 + pulse * 16, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#22D3EE';
      ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(245,245,247,0.9)';
      ctx.fillText('ABIDJAN', px + 10, py - 8);
    }
  }

  function loop(time) {
    raf = null;
    if (!visible || document.hidden) return;
    var dt = t0 ? Math.min((time - t0) / 1000, 0.05) : 0.016;
    t0 = time;
    if (!dragging) {
      velocity *= 0.95;
      rot += (0.12 + velocity) * dt;
    }
    draw(time);
    raf = requestAnimationFrame(loop);
  }

  function start() { if (!raf && !reduce) { t0 = 0; raf = requestAnimationFrame(loop); } }

  resize();
  draw(0);
  window.addEventListener('resize', function () { resize(); draw(performance.now()); });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) start();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });

  // Glisser pour faire tourner le globe
  canvas.addEventListener('pointerdown', function (e) {
    dragging = true; lastX = e.clientX; velocity = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var dx = e.clientX - lastX;
    lastX = e.clientX;
    rot += dx * 0.008;
    velocity = dx * 0.4;
    if (reduce) draw(0);
  });
  var release = function () { dragging = false; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
})();
