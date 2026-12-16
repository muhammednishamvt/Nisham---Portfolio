/* fx.js: the second motion layer. Loads after site.js.
   1. [data-field]     live WebGL contour field (topographic lines that drift; lines near the pointer warm to orange)
   2. [data-scramble]  text decodes from random glyphs when it enters view; data-scramble="hover" also replays on hover
   3. [data-skew]      container leans with scroll velocity
   4. [data-tilt]      card media tilts toward the pointer (fine pointers only)
   5. .p-progress      reading progress line at the top of the page
   Everything respects prefers-reduced-motion and exits cleanly without WebGL. */
(function () {
  var d = document, h = d.documentElement, w = window;
  if (!d.querySelector('.p-page')) return;
  var RM = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = w.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var lerp = function (a, b, n) { return a + (b - a) * n; };
  /* ---------- 1. contour field ---------- */
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = [
    '#extension GL_OES_standard_derivatives : enable',
    'precision mediump float;',
    'uniform vec2 r;uniform float t;uniform vec2 m;uniform float mi;uniform float amt;',
    'uniform vec3 cBg;uniform vec3 cLine;uniform vec3 cMajor;uniform vec3 cHot;',
    'float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}',
    'float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);',
    ' return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 q){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(q);q=q*2.03+vec2(1.7,9.2);a*=.5;}return s;}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/r.y;',
    ' vec2 wp=vec2(fbm(uv*1.1+t*.012),fbm(uv*1.1-t*.01+4.3));',
    ' float n=fbm(uv*1.35+wp*.9+vec2(t*.018,-t*.012));',
    ' vec2 mp=m/r.y;float dm=distance(uv,mp);',
    ' n+=exp(-dm*dm*14.)*.22*mi;',
    ' float k=n*18.;float fw=max(fwidth(k),1e-4);',
    ' float dl=abs(fract(k+.5)-.5)/fw;',
    ' float line=1.-smoothstep(.0,1.15,dl);',
    ' float major=1.-step(.5,mod(floor(k+.5),5.));',
    ' vec3 lc=mix(cLine,cMajor,major*.55);',
    ' float hot=exp(-dm*dm*9.)*mi;',
    ' lc=mix(lc,cHot,hot*.9);',
    ' gl_FragColor=vec4(mix(cBg,lc,line*amt*(.75+.25*major+hot*.4)),1.);',
    '}'
  ].join('\n');

  function hex(v) {
    v = (v || '').trim().replace('#', '');
    if (v.length !== 6) return [0, 0, 0];
    return [0, 2, 4].map(function (i) { return parseInt(v.substr(i, 2), 16) / 255; });
  }
  var css = getComputedStyle(h);
  var tok = function (n) { return hex(css.getPropertyValue(n)); };

  function field(host) {
    var cv = d.createElement('canvas');
    cv.className = 'p-field-canvas'; cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'low-power' });
    if (!gl || !gl.getExtension('OES_standard_derivatives')) return;
    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['r', 't', 'm', 'mi', 'amt', 'cBg', 'cLine', 'cMajor', 'cHot'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    gl.uniform3fv(U.cBg, tok('--color-bg'));
    gl.uniform3fv(U.cLine, tok('--color-border'));
    gl.uniform3fv(U.cMajor, tok('--color-text-muted'));
    gl.uniform3fv(U.cHot, tok('--color-primary'));
    gl.uniform1f(U.amt, parseFloat(host.getAttribute('data-field')) || 1);
    host.insertBefore(cv, host.firstChild);
    host.classList.add('p-has-field');

    var dpr = Math.min(w.devicePixelRatio || 1, FINE ? 1.5 : 1), W = 0, H = 0;
    function size() {
      var rc = host.getBoundingClientRect();
      W = Math.max(1, Math.round(rc.width * dpr)); H = Math.max(1, Math.round(rc.height * dpr));
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
      gl.uniform2f(U.r, W, H);
    }
    var tx = -9999, ty = -9999, px = tx, py = ty, inten = 0, want = 0;
    function point(x, y) {
      var rc = host.getBoundingClientRect();
      tx = (x - rc.left) * dpr; ty = (rc.bottom - y) * dpr;
      if (px < -9000) { px = tx; py = ty; }
      want = 1;
    }
    host.addEventListener('pointermove', function (e) { point(e.clientX, e.clientY); }, { passive: true });
    host.addEventListener('pointerleave', function () { want = 0; });
    host.addEventListener('touchmove', function (e) { var t = e.touches[0]; point(t.clientX, t.clientY); }, { passive: true });
    host.addEventListener('touchend', function () { want = 0; }, { passive: true });

    var t0 = performance.now(), seed = Math.random() * 200, visible = true, raf = 0;
    function draw(now) {
      raf = 0;
      if (!visible || d.hidden || !cv.offsetWidth) return;
      px = lerp(px, tx, 0.08); py = lerp(py, ty, 0.08); inten = lerp(inten, want, 0.05);
      gl.uniform1f(U.t, seed + (now - t0) / 1000);
      gl.uniform2f(U.m, px, py); gl.uniform1f(U.mi, inten);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!RM) raf = requestAnimationFrame(draw);
    }
    function kick() { if (!raf && visible && !d.hidden) raf = requestAnimationFrame(draw); }
    size();
    if (RM) { draw(t0); cv.classList.add('is-on'); }
    else kick();
    requestAnimationFrame(function () { cv.classList.add('is-on'); });
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }).observe(host);
    d.addEventListener('visibilitychange', kick);
    var rt; w.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { size(); if (RM) draw(performance.now()); else kick(); }, 120); });
    /* a canvas hidden by CSS (the hero on phones) stops drawing; kick() restarts it if the window grows */
    if (RM) host.addEventListener('pointermove', function () { if (!raf) raf = requestAnimationFrame(draw); }, { passive: true });
  }
  $$('[data-field]').forEach(field);

  /* ---------- 2. scramble text ---------- */
  var GL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789×/#+*';
  function scramble(el) {
    if (el._sc) return;
    var final = el._final || (el._final = el.textContent);
    if (RM || !final.trim()) { el.textContent = final; return; }
    el._sc = true;
    var len = final.length, start = performance.now(), dur = Math.min(900, 280 + len * 32);
    (function step(now) {
      var p = Math.min(1, (now - start) / dur), out = '';
      for (var i = 0; i < len; i++) {
        var c = final.charAt(i);
        if (c === ' ' || p >= (i + 1) / len * 0.85 + 0.15 * p) out += c;
        else out += GL.charAt((Math.random() * GL.length) | 0);
      }
      el.textContent = p < 1 ? out : final;
      if (p < 1) requestAnimationFrame(step); else el._sc = false;
    })(start);
  }
  var scEls = $$('[data-scramble]').filter(function (el) { return !el.children.length; });
  scEls.forEach(function (el) { el.setAttribute('aria-label', el.textContent.trim()); });
  var sio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      sio.unobserve(e.target);
      var delay = h.classList.contains('p-loaded') ? 120 : 900;
      setTimeout(function () { scramble(e.target); }, delay);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  scEls.forEach(function (el) { sio.observe(el); });
  if (FINE && !RM) scEls.forEach(function (el) {
    var trigger = el.closest('[data-scramble-host]') || (el.getAttribute('data-scramble') === 'hover' ? el : null);
    if (trigger) trigger.addEventListener('pointerenter', function () { scramble(el); });
  });

  /* ---------- 3–5. scroll skew, progress, tilt ---------- */
  var skews = RM ? [] : $$('[data-skew]');
  var bar = d.querySelector('.p-progress');
  var lastY = w.scrollY, sk = 0;
  function loop() {
    var y = w.scrollY, dy = y - lastY; lastY = y;
    if (skews.length) {
      sk = lerp(sk, Math.max(-3, Math.min(3, dy * -0.12)), 0.12);
      if (Math.abs(sk) < 0.01) sk = 0;
      var v = 'skewY(' + sk.toFixed(3) + 'deg)';
      skews.forEach(function (el) { el.style.transform = sk ? v : ''; });
    }
    if (bar) {
      var max = d.documentElement.scrollHeight - w.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0).toFixed(4) + ')';
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  if (FINE && !RM) $$('[data-tilt]').forEach(function (el) {
    var media = el.querySelector('.p-card-media') || el;
    el.addEventListener('pointermove', function (e) {
      var rc = media.getBoundingClientRect();
      var x = (e.clientX - rc.left) / rc.width - 0.5, y = (e.clientY - rc.top) / rc.height - 0.5;
      media.style.transition = 'transform .2s ease-out';
      media.style.transform = 'perspective(900px) rotateX(' + (-y * 6).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg)';
    });
    el.addEventListener('pointerleave', function () {
      media.style.transition = 'transform .9s cubic-bezier(.16,1,.3,1)';
      media.style.transform = '';
    });
  });
  /* ---------- 10. touch layer: what hover does on a mouse, scroll position does on a phone ----------
     The element nearest the middle of the screen gets .is-focus (work rows, services, cards, dishes, next link):
     same lean, rule and dim as hover. Marquee: the word crossing the centre outlines and its star turns.
     Cards tilt with their position in the viewport. Services replay their number scramble on focus. */
  if (!FINE && !RM) (function () {
    h.classList.add('p-touch');
    var groups = [
      { items: $$('.p-work-row'), parent: '.p-work-list' },
      { items: $$('.p-service') },
      { items: $$('.p-card') },
      { items: $$('.p-cs-dish') },
      { items: $$('.p-cs-next-link') }
    ];
    var mqItems = $$('[data-marquee] .p-marquee-item'), mqCur = null;
    var stars = $$('[data-marquee] .p-star');
    var tilts = $$('[data-tilt]').map(function (el) { return el.querySelector('.p-card-media') || el; });
    var vh = w.innerHeight, vw = w.innerWidth;
    w.addEventListener('resize', function () { vh = w.innerHeight; vw = w.innerWidth; });
    function pick(items) {
      var best = null, bd = Infinity;
      items.forEach(function (el) {
        var r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
        var c = (r.top + r.bottom) / 2, dd = Math.abs(c - vh * 0.5);
        if (dd < bd && dd < Math.max(r.height * 0.75, vh * 0.22)) { bd = dd; best = el; }
      });
      return best;
    }
    groups.forEach(function (g) { g.cur = null; });
    function frame() {
      groups.forEach(function (g) {
        if (!g.items.length) return;
        var b = pick(g.items);
        if (b !== g.cur) {
          if (g.cur) g.cur.classList.remove('is-focus');
          if (b) {
            b.classList.add('is-focus');
            var sc = b.matches('[data-scramble-host]') ? b.querySelector('[data-scramble]') : null;
            if (sc) scramble(sc);
          }
          if (g.parent) { var par = (b || g.cur || g.items[0]).closest(g.parent); if (par) par.classList.toggle('has-focus', !!b); }
          g.cur = b;
        }
      });
      if (mqItems.length) {
        var best = null, bd = Infinity, cx = vw / 2;
        mqItems.forEach(function (el) {
          var r = el.getBoundingClientRect(); var dd = Math.abs((r.left + r.right) / 2 - cx);
          if (dd < bd) { bd = dd; best = el; }
        });
        if (best !== mqCur) { if (mqCur) mqCur.classList.remove('is-focus'); if (best) best.classList.add('is-focus'); mqCur = best; }
      }
      if (stars.length) { var rot = 'rotate(' + ((w.scrollY * 0.3) % 360).toFixed(1) + 'deg)'; stars.forEach(function (st) { st.style.transform = rot; }); }
      tilts.forEach(function (m) {
        var r = m.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
        var o = ((r.top + r.bottom) / 2 - vh / 2) / vh;  /* -0.5 .. 0.5 */
        m.style.transform = 'perspective(900px) rotateX(' + (o * 10).toFixed(2) + 'deg)';
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  /* ---------- 8. hero focus lens ---------- */
  $$('[data-lens]').forEach(function (host) {
    var img = host.querySelector('.p-lens-img'), ring = host.querySelector('.p-lens-ring');
    if (!img) return;
    var R = function () { return w.innerWidth <= 767 ? 78 : w.innerWidth <= 991 ? 96 : 120; };
    var tx = 0, ty = 0, x = 0, y = 0, r = 0, wantR = 0, held = false, raf = 0, hideT = 0, placed = false;
    function point(cx, cy) {
      var rc = host.getBoundingClientRect();
      tx = cx - rc.left; ty = cy - rc.top;
      if (!placed) { x = tx; y = ty; placed = true; }
      wantR = held ? Math.hypot(rc.width, rc.height) : R();
      host.classList.add('is-lens'); kick();
    }
    function off() { wantR = 0; held = false; host.classList.remove('is-lens'); kick(); }
    function frame() {
      raf = 0;
      var k = RM ? 1 : 0.2, kr = RM ? 1 : 0.12;
      x = lerp(x, tx, k); y = lerp(y, ty, k); r = lerp(r, wantR, kr);
      if (Math.abs(r - wantR) < 0.3) r = wantR;
      var hr = host.getBoundingClientRect(), ir = img.getBoundingClientRect();
      var s = img.offsetWidth / (ir.width || 1);
      var lx = (hr.left + x - ir.left) * s, ly = (hr.top + y - ir.top) * s;
      img.style.clipPath = 'circle(' + (r * s).toFixed(1) + 'px at ' + lx.toFixed(1) + 'px ' + ly.toFixed(1) + 'px)';
      if (ring) { ring.style.setProperty('--lx', x.toFixed(1)); ring.style.setProperty('--ly', y.toFixed(1)); ring.style.setProperty('--lr', held ? 0 : r.toFixed(1)); }
      if (r === 0 && wantR === 0) { placed = false; return; }
      if (Math.abs(x - tx) > 0.2 || Math.abs(y - ty) > 0.2 || r !== wantR || host.classList.contains('is-lens')) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    if (FINE) {
      host.addEventListener('pointermove', function (e) { point(e.clientX, e.clientY); });
      host.addEventListener('pointerleave', off);
      host.addEventListener('pointerdown', function (e) { held = true; point(e.clientX, e.clientY); });
      w.addEventListener('pointerup', function () { if (held) { held = false; wantR = host.classList.contains('is-lens') ? R() : 0; kick(); } });
      w.addEventListener('scroll', function () { if (host.classList.contains('is-lens')) kick(); }, { passive: true });
    } else {
      host.addEventListener('touchstart', function (e) { clearTimeout(hideT); var t = e.touches[0]; point(t.clientX, t.clientY); }, { passive: true });
      host.addEventListener('touchmove', function (e) { var t = e.touches[0]; point(t.clientX, t.clientY); }, { passive: true });
      host.addEventListener('touchend', function () { clearTimeout(hideT); hideT = setTimeout(off, 700); }, { passive: true });
    }
  });
  /* ---------- 9. fly through the N, then the photo floats into its place in the hero ---------- */
  (function () {
    var z = d.querySelector('[data-zoom]'); if (!z || RM) return;
    var svg = z.querySelector('.p-zoom-svg'), ns = $$('.p-zoom-n', z), photo = z.querySelector('.p-zoom-photo');
    var cover = z.querySelector('.p-zoom-cover'), ui = z.querySelector('.p-zoom-ui');
    var media = z.querySelector('.p-hero-media'), role = z.querySelector('.p-hero-role'), mq = z.querySelector('.p-marquee');
    if (!svg || !ns.length || !photo || !media) return;
    z.classList.add('is-on');
    var scrim = d.createElement('span'); scrim.className = 'p-zoom-scrim'; photo.appendChild(scrim);
    var NW = 986, NH = 1097, FX = 493, FY = 560, vw = 0, vh = 0, s0 = 1, s1 = 1, last = -1;
    var Z = 0.56, F0 = 0.58, F1 = 0.93;   /* zoom ends at Z; the float runs F0..F1; handover after */
    function size() {
      vw = w.innerWidth; vh = w.innerHeight;
      s0 = Math.min(0.13 * vh / NH, 0.155 * vw / NW);  /* small N at rest: about the size of the cursor ring */
      s1 = Math.hypot(vw, vh) / 120;  /* big enough that the N's window covers the screen */
      last = -1;
    }
    var cub = function (t) { return t * t * t; };
    var io = function (t) { return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; };  /* ease-in-out quart */
    var cl = function (v) { return Math.min(1, Math.max(0, v)); };
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    function clearIn() {
      if (role) { role.style.opacity = ''; role.style.transform = ''; }
      if (mq) { mq.style.opacity = ''; mq.style.transform = ''; }
    }
    function tick() {
      var span = z.offsetHeight - vh, top = -z.getBoundingClientRect().top;
      var p = span > 0 ? cl(top / span) : 1;
      if (p !== last) {
        last = p;
        var zp = cl(p / Z), sc = s0 * Math.pow(s1 / s0, cub(zp));
        var t = 'translate(' + (vw / 2).toFixed(1) + ' ' + (vh / 2).toFixed(1) + ') scale(' + sc.toFixed(4) + ') translate(' + (-FX) + ' ' + (-FY) + ')';
        ns.forEach(function (n) { n.setAttribute('transform', t); });
        svg.style.opacity = zp < 1 ? 1 : 0;
        if (ui) ui.style.opacity = Math.max(0, 1 - p * 8).toFixed(3);
        var fp = cl((p - F0) / (F1 - F0)), e = io(fp);
        if (fp <= 0) {
          photo.style.cssText = 'transform:scale(' + (1.35 - 0.35 * zp).toFixed(4) + ')';
          scrim.style.opacity = 0;
        } else {
          /* float: the full-screen photo glides and shrinks into the hero's photo frame */
          var cr = cover.getBoundingClientRect(), mr = media.getBoundingClientRect();
          var L = lerp(0, mr.left - cr.left, e), T = lerp(0, mr.top - cr.top, e);
          var W = lerp(cr.width, mr.width, e), H = lerp(cr.height, mr.height, e);
          var lift = Math.sin(Math.PI * fp);  /* a slight lift mid-flight, gone on landing */
          photo.style.cssText = 'inset:auto;left:' + L.toFixed(1) + 'px;top:' + T.toFixed(1) + 'px;width:' + W.toFixed(1) + 'px;height:' + H.toFixed(1) +
            'px;transform:translate3d(0,' + (-14 * lift).toFixed(1) + 'px,0) scale(' + (1 + 0.025 * lift).toFixed(4) + ')';
          scrim.style.opacity = e.toFixed(3);
        }
        /* the left column and the marquee arrive as the photo moves away */
        var inE = io(cl((p - F0 - 0.08) / (F1 - F0 - 0.04)));
        if (p < 1) {
          if (role) { role.style.opacity = inE.toFixed(3); role.style.transform = 'translate3d(' + (-56 * (1 - inE)).toFixed(1) + 'px,0,0)'; }
          if (mq) { mq.style.opacity = inE.toFixed(3); mq.style.transform = 'translate3d(0,' + (48 * (1 - inE)).toFixed(1) + 'px,0)'; }
        } else clearIn();
        cover.style.opacity = p < F1 ? 1 : Math.max(0, 1 - (p - F1) / 0.05).toFixed(3);
        cover.style.visibility = p >= F1 + 0.05 ? 'hidden' : '';
      }
      requestAnimationFrame(tick);
    }
    z.style.setProperty('--zoom-dist', '200vh');
    size(); requestAnimationFrame(tick);
    w.addEventListener('resize', size);
  })();

  /* ---------- 6. horizontal gallery: pinned, scrubbed by vertical scroll (desktop, motion allowed) ---------- */
  $$('[data-hscroll]').forEach(function (sec) {
    var track = sec.querySelector('.p-cs-track'); if (!track) return;
    var mq = w.matchMedia('(min-width: 992px)'), on = false, dist = 0;
    function setup() {
      on = !RM && (FINE ? mq.matches : true);
      sec.classList.toggle('is-pinned', on);
      track.style.transform = ''; sec.style.height = '';
      if (!on) return;
      dist = Math.max(0, track.scrollWidth - w.innerWidth + 40);
      sec.style.height = (w.innerHeight + dist) + 'px';
    }
    function tick() {
      if (on) {
        var r = sec.getBoundingClientRect(), span = sec.offsetHeight - w.innerHeight;
        var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
        track.style.transform = 'translate3d(' + (-p * dist).toFixed(1) + 'px,0,0)';
      }
      requestAnimationFrame(tick);
    }
    setup(); requestAnimationFrame(tick);
    var t; w.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(setup, 150); });
    w.addEventListener('load', setup);
  });

  /* ---------- 7. click to copy (palette swatches) ---------- */
  $$('[data-copy]').forEach(function (el) {
    el.addEventListener('click', function () {
      var v = el.getAttribute('data-copy'), hint = d.querySelector('.p-cs-hint');
      var done = function () {
        el.classList.add('is-copied'); if (hint) hint.textContent = v + ' copied.';
        setTimeout(function () { el.classList.remove('is-copied'); }, 1600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, function () {}); else done();
    });
  });
})();
