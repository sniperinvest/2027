(function () {
  'use strict';
  var doc = document.documentElement, main = document.querySelector('main'), intro = document.getElementById('c1');
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var trk = document.createElement('div'); trk.className = 'trk';
  while (main.firstChild) trk.appendChild(main.firstChild);
  main.appendChild(trk); doc.classList.add('js');
  // inside the club app (?app=1) the links to the app and to joining lead nowhere: the reader is already there
  if (/[?&]app=1/.test(location.search)) trk.querySelectorAll('a[href*="t.me/"], .eo, .ej').forEach(function (n) { n.remove(); });
  var S = Array.prototype.slice.call(trk.querySelectorAll('.tc')), at = 0, busy = 0;

  function fit() {               // a slide taller than the screen shrinks a little; only then it scrolls inside
    S.forEach(function (s) {
      s.style.zoom = ''; s.style.height = ''; s.classList.remove('long');
      if (s === intro) return;
      var H = main.clientHeight, z = 1;
      while (s.scrollHeight > s.clientHeight + 1 && z > .74) { z -= .02; s.style.zoom = z; s.style.height = H / z + 'px'; }
      if (s.scrollHeight > s.clientHeight + 1) s.classList.add('long');
    });
    place();
  }
  function place() { trk.style.transform = 'translate3d(0,' + -at * main.clientHeight + 'px,0)'; }
  function go(i) {
    i = Math.max(0, Math.min(S.length - 1, i));
    if (i === at || Date.now() < busy) return;
    if (at === 0) quiet();
    at = i; busy = Date.now() + 450; S[at].classList.add('on'); place();
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var i = S.indexOf(document.getElementById(a.getAttribute('href').slice(1)));
    if (i >= 0) { e.preventDefault(); busy = 0; go(i); }
  });
  var y0 = null, x0 = 0, top0 = true, end0 = true;
  main.addEventListener('touchstart', function (e) {
    if (e.touches.length > 1) { y0 = null; return; }
    var s = S[at]; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX;
    top0 = s.scrollTop <= 0; end0 = s.scrollTop + s.clientHeight >= s.scrollHeight - 2;
  }, {passive: true});
  main.addEventListener('touchmove', function (e) {
    if (y0 === null) return;
    var d = e.touches[0].clientY - y0;
    if (!S[at].classList.contains('long') || (d < 0 && end0) || (d > 0 && top0)) e.preventDefault();
  }, {passive: false});
  main.addEventListener('touchend', function (e) {
    if (y0 === null) return;
    var d = e.changedTouches[0].clientY - y0, x = e.changedTouches[0].clientX - x0; y0 = null;
    if (Math.abs(d) < 45 || Math.abs(d) < Math.abs(x)) return;
    if (at === 0 && !intro.classList.contains('arm') && !calm) { start(); return; }
    if (d < 0 && end0) go(at + 1); else if (d > 0 && top0) go(at - 1);
  }, {passive: true});
  var wh = 0;
  main.addEventListener('wheel', function (e) {
    if (S[at].classList.contains('long')) return;
    e.preventDefault(); if (Math.abs(e.deltaY) < 12 || Date.now() < wh) return;
    wh = Date.now() + 900; if (at || intro.classList.contains('arm') || calm) go(at + (e.deltaY > 0 ? 1 : -1));
  }, {passive: false});
  addEventListener('keydown', function (e) {
    if (document.querySelector(':popover-open')) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') go(at + 1);
    if (e.key === 'ArrowUp' || e.key === 'PageUp') go(at - 1);
  });
  addEventListener('resize', fit); fit(); if (document.fonts) document.fonts.ready.then(fit);

  // an open panel follows the finger down and closes past 70 px, like the sheets in the app
  document.querySelectorAll('.pop').forEach(function (p) {
    var y = null, d = 0;
    p.addEventListener('touchstart', function (e) { y = e.touches.length === 1 && p.scrollTop <= 0 ? e.touches[0].clientY : null; d = 0; }, {passive: true});
    p.addEventListener('touchmove', function (e) {
      if (y === null) return;
      d = e.touches[0].clientY - y;
      if (d <= 0 && p.scrollTop > 0) { y = null; p.style.transform = ''; return; }
      if (d > 0) { if (e.cancelable) e.preventDefault(); p.style.transition = 'none'; p.style.transform = 'translateY(' + d + 'px)'; } else { p.style.transform = ''; }
    }, {passive: false});
    function end(e) {
      if (y === null) return; y = null;
      var shut = e.type === 'touchend' && d > 70; if (d <= 0) return;
      p.style.transition = 'transform .22s ease-out'; p.style.transform = shut ? 'translateY(100%)' : 'none';
      setTimeout(function () { if (shut) p.hidePopover(); p.style.transition = p.style.transform = ''; }, calm ? 0 : 230);
    }
    p.addEventListener('touchend', end); p.addEventListener('touchcancel', end);
  });

  // ---- sound: one bed plus hits tied to the picture, gone when the intro is left
  var ac = null, out = null, buf = {}, live = {}, timers = [], NAMES = ['drone', 'shiver', 'laser', 'hit', 'big', 'shine'];
  var raw = {}; if (!calm) NAMES.forEach(function (n) { raw[n] = fetch(n + '.mp3').then(function (r) { return r.arrayBuffer(); }).catch(function () {}); });
  function play(n, vol, loop) {
    if (!ac || !buf[n]) return;
    var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; g.gain.value = vol;
    if (loop) { s.loop = true; s.loopStart = .1; s.loopEnd = 23.1; g.gain.value = 0; g.gain.linearRampToValueAtTime(vol, ac.currentTime + 2.5); }
    s.connect(g); g.connect(out); s.start(); live[n] = [s, g];
  }
  function cut(n) { var l = live[n]; if (l) { l[1].gain.setTargetAtTime(0, ac.currentTime, .08); delete live[n]; } }
  function plan(list) { timers.forEach(clearTimeout); timers = list.map(function (x) { return setTimeout(x[1], x[0]); }); }
  function quiet() {
    plan([]); intro.classList.add('arm', 'run'); document.getElementById('t2').checked = true;
    if (!ac) return; cut('shiver'); cut('laser'); play('big', 1); var a = ac; ac = null;   // one last deep hit, then the fade
    // a long tail under the first slides (even in dB: half as loud about every 2.5 s, silent after 16 s)
    var t = a.currentTime, g = out.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(0, t + 1.2, 3.6); g.setTargetAtTime(0, t + 15.2, .5);
    var end = function () { if (a.state !== 'closed') a.close(); };
    setTimeout(end, 17500); document.addEventListener('visibilitychange', function () { if (document.hidden) end(); }); window.__snd = 'faded';
  }
  // the fill: orange comes up in soft random patches, different on every visit (without a canvas the plain fade in the css stays)
  function ember() {
    var cv = intro.querySelector('.ember'), im = intro.querySelector('.cv img'), x = cv && cv.getContext && cv.getContext('2d');
    if (!x || !cv.getAnimations || !im.complete || !im.naturalWidth) return;
    var w = 258, h = 72, W = cv.width, H = cv.height, N = new Float32Array(w * h), i, m = document.createElement('canvas'); m.width = w; m.height = h;
    [[20, 1], [9, .5], [4, .22]].forEach(function (o) {
      var c = o[0], gw = Math.ceil(w / c) + 2, g = [], k; for (k = 0; k < gw * (Math.ceil(h / c) + 2); k++) g.push(Math.random());
      for (var y = 0; y < h; y++) for (var q = 0; q < w; q++) {
        var a = Math.floor(q / c), b = Math.floor(y / c), u = q / c - a, v = y / c - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); k = b * gw + a;
        N[y * w + q] += o[1] * ((g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + gw] * (1 - u) + g[k + gw + 1] * u) * v);
      }
    });
    for (i = 0; i < N.length; i++) N[i] += .6 * (i % w) / w;   // leaning left to right, as the outlines fade in that order
    var S = Float32Array.from(N).sort(), T = new Uint8Array(w * h), lut = new Uint8Array(256), mx = m.getContext('2d'), d = mx.createImageData(w, h);
    for (i = 0; i < N.length; i++) { var lo = 0, hi = S.length - 1; while (lo < hi) { var c = (lo + hi) >> 1; if (S[c] < N[i]) lo = c + 1; else hi = c; } T[i] = 255 * lo / S.length; }   // an even pace over the whole logo
    intro.classList.add('emb');
    (function f() {
      var a = cv.getAnimations().filter(function (q) { return q.animationName === 'ember'; })[0], t = a ? (a.currentTime || 0) / 1000 : 9;
      if (t < 5.7 && at === 0) requestAnimationFrame(f);
      if (t < 3.3 || t > 5.7) return;
      for (var i = 0; i < 256; i++) { var q = Math.max(0, Math.min(1, (t - 3.4 - i / 255 * 1.2) / .9)); lut[i] = 255 * q * q * (3 - 2 * q); }
      for (i = 0; i < T.length; i++) d.data[i * 4 + 3] = lut[T[i]];
      mx.putImageData(d, 0, 0); x.globalCompositeOperation = 'copy'; x.drawImage(m, 0, 0, W, H); x.globalCompositeOperation = 'source-in'; x.drawImage(im, 0, 0, W, H);
    })();
  }
  function carve() {
    intro.classList.add('run');
    plan([[640, function () { cut('shiver'); play('laser', .85); }], [4150, function () { play('hit', .8); }], [6350, function () { play('shine', .8); }],
          [10650, function () { play('hit', 1); }], [14000, function () { play('big', 1); }]]);
  }
  function start() {
    if (intro.classList.contains('arm')) return;
    intro.classList.add('arm'); ember();
    {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
      ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); var lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .2; out.connect(lim); lim.connect(ac.destination); ac.resume(); window.__snd = 'on';
      var a = ac;
      NAMES.forEach(function (n) {
        raw[n].then(function (b) { return b && new Promise(function (ok, no) { a.decodeAudioData(b, ok, no); }); }).then(function (x) {
          if (!x || ac !== a) return; buf[n] = x;
          if (n === 'drone') play('drone', .5, true);
          if (n === 'shiver' && !intro.classList.contains('run')) play('shiver', .8);
        }).catch(function () {});
      });
    }
    plan([[2450, carve]]);
  }
  intro.querySelector('.gate').addEventListener('click', start);
  ['touchend', 'click'].forEach(function (n) { document.addEventListener(n, function () { if (ac && ac.state !== 'running') ac.resume(); }, true); });
  document.getElementById('t1').addEventListener('change', function () { intro.classList.add('run'); cut('shiver'); cut('laser'); plan([[750, function () { play('hit', 1); }], [4100, function () { play('big', 1); }]]); });
  document.getElementById('t2').addEventListener('change', function () { intro.classList.add('run'); cut('laser'); plan([[380, function () { play('big', 1); }]]); });
})();
