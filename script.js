/* for you 🤍 — all the moving parts. Personal text lives in config.js */
(() => {
  "use strict";
  const C = window.LOVE || {};
  const $ = (s, r = document) => r.querySelector(s);
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const isTouch = matchMedia("(hover: none)").matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const herName = C.herName || "my love";
  const photos = C.photos || [];

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
  document.querySelectorAll(".her-name").forEach(e => (e.textContent = herName));

  function onView(el, fn, threshold = 0.35) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { io.disconnect(); fn(); }
    }), { threshold });
    io.observe(el);
  }
  function watch(el, cb) {
    new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { threshold: 0 }).observe(el);
  }
  function ramp(stops, n) {
    const rgb = stops.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1)) * (rgb.length - 1);
      const k = Math.min(Math.floor(t), rgb.length - 2), f = t - k;
      const c = rgb[k].map((v, j) => Math.round(v + (rgb[k + 1][j] - v) * f));
      out.push(`rgb(${c[0]},${c[1]},${c[2]})`);
    }
    return out;
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* ───────────── night sky (stars + drifting hearts) ───────────── */
  (() => {
    const cv = $("#sky"), ctx = cv.getContext("2d");
    let W, H, stars = [], hearts = [];
    const heart = any => ({
      x: Math.random() * W, y: any ? Math.random() * H : -20,
      v: rand(0.15, 0.5), s: rand(8, 18), sw: rand(0, 6.28), a: rand(0.06, 0.2),
    });
    function resize() {
      W = innerWidth; H = innerHeight;
      cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      stars = Array.from({ length: Math.round((W * H) / 7000) }, () => ({
        x: Math.random() * W, y: Math.random() * H, r: rand(0.4, 1.6), p: rand(0, 6.28), s: rand(0.5, 2),
      }));
      hearts = Array.from({ length: W < 600 ? 8 : 14 }, () => heart(true));
    }
    function frame(t) {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#fff";
      for (const s of stars) {
        ctx.globalAlpha = 0.15 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.001 * s.s + s.p));
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }
      ctx.fillStyle = "#ff7aa8";
      for (const h of hearts) {
        h.y += h.v; h.sw += 0.01;
        if (h.y > H + 20) Object.assign(h, heart(false));
        ctx.globalAlpha = h.a;
        ctx.font = `${h.s}px serif`;
        ctx.fillText("\u2665\uFE0E", h.x + Math.sin(h.sw) * 20, h.y);
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    addEventListener("resize", resize);
    resize();
    requestAnimationFrame(frame);
  })();

  /* ───────────── tap anywhere → little hearts ───────────── */
  const POPS = ["\u2665", "\u2764", "\u2661", "\u273F", "\u2665"];
  const POP_COLORS = ["#ff7aa8", "#ff3d7f", "#ffc2d9", "#ffd59e", "#e0457b"];
  function burst(x, y, n = 9) {
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span");
      s.className = "pop-heart";
      s.textContent = POPS[i % POPS.length] + "\uFE0E";
      const a = rand(0, Math.PI * 2), d = rand(40, 120);
      s.style.cssText =
        `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 30}px;` +
        `--rot:${rand(-40, 40)}deg;--s:${rand(12, 26)}px;--c:${POP_COLORS[i % POP_COLORS.length]}`;
      document.body.appendChild(s);
      s.addEventListener("animationend", () => s.remove());
    }
  }
  document.addEventListener("pointerdown", e => {
    if (document.body.classList.contains("locked")) return;
    if (e.target.closest("button, .polaroid, #lightbox, a, #rose, #face, #finale")) return;
    burst(e.clientX, e.clientY, 7);
  });

  /* ───────────── music box (original melody, made live with Web Audio) ───────────── */
  const music = (() => {
    const btn = $("#musicBtn");
    let ac, master, verb, timer, nextT = 0, step = 0, on = false, audioEl = null;
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    const CHORDS = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]; // C  Am  F  G
    const ARP = [0, 1, 2, 3, 2, 1, 2, 3];
    const MEL = [
      [76, 0, 79, 0, 76, 0, 74, 72],
      [72, 0, 76, 0, 74, 0, 72, 69],
      [69, 0, 72, 0, 77, 0, 76, 74],
      [74, 0, 71, 0, 74, 0, 79, 0],
    ];
    const STEP = 0.3;

    function bell(f, t, vol, dur) {
      const o = ac.createOscillator(), o2 = ac.createOscillator();
      const g = ac.createGain(), g2 = ac.createGain();
      o.type = "sine"; o.frequency.value = f;
      o2.type = "sine"; o2.frequency.value = f * 3.01;
      g2.gain.value = 0.16;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); o2.connect(g2); g2.connect(g);
      g.connect(master); g.connect(verb);
      o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
    }
    function tick() {
      while (nextT < ac.currentTime + 0.2) {
        const bar = Math.floor(step / 8) % 4, s = step % 8, loop = Math.floor(step / 32);
        const ch = CHORDS[bar], idx = ARP[s];
        bell(mtof(idx === 3 ? ch[0] + 12 : ch[idx]), nextT, 0.05, 1.4);
        if (s === 0) bell(mtof(ch[0] - 12), nextT, 0.07, 3);
        const m = MEL[bar][s];
        if (m && loop % 2 === 0) bell(mtof(m), nextT, 0.085, 2.2);
        else if (m && s % 4 === 0) bell(mtof(m + 12), nextT, 0.035, 2.6);
        nextT += STEP; step++;
      }
    }
    function start() {
      try {
        if (C.song) {
          audioEl = new Audio(C.song);
          audioEl.loop = true; audioEl.volume = 0.7;
          audioEl.play().catch(() => {});
        } else {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          master = ac.createGain(); master.gain.value = 0.0001;
          master.connect(ac.destination);
          verb = ac.createConvolver();
          const len = ac.sampleRate * 2.8, buf = ac.createBuffer(2, len, ac.sampleRate);
          for (let c = 0; c < 2; c++) {
            const d = buf.getChannelData(c);
            for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
          }
          verb.buffer = buf;
          const vg = ac.createGain(); vg.gain.value = 0.45;
          verb.disconnect(); verb.connect(vg); vg.connect(master);
          ac.resume();
          master.gain.exponentialRampToValueAtTime(0.6, ac.currentTime + 2.5);
          nextT = ac.currentTime + 0.15;
          timer = setInterval(tick, 50);
        }
        on = true; btn.classList.add("on");
      } catch (e) { /* no audio, no problem */ }
    }
    function toggle() {
      on = !on;
      if (audioEl) on ? audioEl.play() : audioEl.pause();
      if (ac) on ? ac.resume() : ac.suspend();
      btn.classList.toggle("on", on); btn.classList.toggle("off", !on);
    }
    btn.addEventListener("click", toggle);
    document.addEventListener("visibilitychange", () => {
      if (!on) return;
      if (document.hidden) { ac && ac.suspend(); audioEl && audioEl.pause(); }
      else { ac && ac.resume(); audioEl && audioEl.play().catch(() => {}); }
    });
    return { start };
  })();

  /* ───────────── the rose — a 3D flower drawn entirely out of "iloveyou" ───────────── */
  const rose = (() => {
    const sec = $("#bloom"), cv = $("#rose"), ctx = cv.getContext("2d");
    const WORD = "iloveyou", WORDU = "ILOVEYOU", GLITCH = "@#%&*+=<>/$";
    const PINK = ramp(["#2a0616", "#7a1840", "#d23a74", "#ff8db7", "#ffe6f0"], 24);
    const GREEN = ramp(["#041a0c", "#145a2c", "#2f9a52", "#a6f0b4"], 14);
    // petal layers, inside → out. c/o = closed/open lean angle, curl = how much the tips roll back
    const LAYERS = [
      { n: 3, r0: 0.0, len: 0.4, c: 0.05, o: 0.1, curl: 0.1 },
      { n: 4, r0: 0.03, len: 0.5, c: 0.08, o: 0.25, curl: 0.3 },
      { n: 5, r0: 0.06, len: 0.6, c: 0.12, o: 0.45, curl: 0.55 },
      { n: 5, r0: 0.09, len: 0.7, c: 0.16, o: 0.68, curl: 0.8 },
      { n: 6, r0: 0.12, len: 0.8, c: 0.22, o: 0.9, curl: 0.95 },
      { n: 6, r0: 0.15, len: 0.86, c: 0.3, o: 1.12, curl: 1.05 },
    ];
    let seed = 7;
    const srand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); // same "random" rose every time
    LAYERS.forEach((L, i) => {
      const outer = i >= 4;
      L.sp = (Math.PI / L.n) * (outer ? 1.08 : 1.3); L.off = i * 1.17; L.dim = 0.5 + 0.1 * i;
      L.delay = (LAYERS.length - 1 - i) * 0.08;
      // every petal a little different, so the silhouette looks like a real flower
      L.v = Array.from({ length: L.n }, () => ({
        len: 0.88 + srand() * 0.24, ph: (srand() - 0.5) * (outer ? 0.35 : 0.15), off: (srand() - 0.5) * 0.25,
      }));
    });
    const SEPAL = { n: 5, r0: 0.04, len: 0.3, sp: (Math.PI / 5) * 0.45, off: 0.3, dim: 0.8 };
    const LX = -0.45, LY = 0.65, LZ = 0.62; // light from upper-front-left
    const tR = new Float32Array(130), tY = new Float32Array(130), tA = new Float32Array(130);
    const buckets = Array.from({ length: PINK.length + GREEN.length }, () => []);
    const el = { ily: $("#ily"), sub: $("#ilySub"), tap: $("#tapRose"), hint: $("#scrollHint") };

    let W = 0, H = 0, font = "", cw = 6, chh = 10, cols = 0, rows = 0;
    let zb, bb, kb, touched, tc = 0, S = 100, SS = 100, cx = 0, cy = 0;
    let cyw = 1, syw = 0, cp = 1, sp = 0;
    let t0 = 0, started = false, visible = true, raf = 0, parts = null, pT0 = 0, shown = 0;

    function resize() {
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const fs = W < 520 ? 8.5 : W < 1000 ? 10 : 11;
      font = `700 ${fs}px "JetBrains Mono", ui-monospace, Menlo, monospace`;
      ctx.font = font;
      cw = ctx.measureText("M").width; chh = fs * 1.12;
      cols = Math.ceil(W / cw); rows = Math.ceil(H / chh);
      const n = cols * rows;
      zb = new Float32Array(n); bb = new Float32Array(n); kb = new Uint8Array(n); touched = new Int32Array(n);
      tc = 0;
      S = Math.min(W * 0.44, H * 0.26);
      cx = W / 2; cy = H * 0.55;
    }

    // rotate a point + its normal, project it, keep it if it's the closest thing in its text cell
    function plot(x, y, z, nx, ny, nz, base, kind) {
      const x1 = x * cyw - z * syw, z1 = x * syw + z * cyw;
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const per = 4 / (4 - z2);
      const sx = cx + x1 * SS * per, sy = cy - y2 * SS * per;
      if (sx < 0 || sy < 0) return;
      const c = (sx / cw) | 0, r = (sy / chh) | 0;
      if (c >= cols || r >= rows) return;
      const i = r * cols + c;
      if (kb[i]) { if (zb[i] >= z2) return; } else touched[tc++] = i;
      const nx1 = nx * cyw - nz * syw, nz1 = nx * syw + nz * cyw;
      const ny2 = ny * cp - nz1 * sp, nz2 = ny * sp + nz1 * cp;
      const d = Math.abs(nx1 * LX + ny2 * LY + nz2 * LZ);
      const depth = 0.6 + 0.4 * clamp((z2 + 0.9) / 1.8, 0, 1); // farther = darker
      zb[i] = z2; kb[i] = kind; bb[i] = base * depth * (0.12 + 1.05 * Math.pow(d, 1.3));
    }

    function petalSet(L, ph, cu, kind) {
      const nu = Math.min(120, Math.ceil((L.len * SS) / cw * 1.4) + 3);
      const arc = (L.r0 + L.len * Math.max(Math.abs(Math.sin(ph)), 0.3)) * SS * L.sp * 2;
      const nv = Math.min(110, Math.ceil((arc / cw) * 1.3) + 3);
      for (let p = 0; p < L.n; p++) {
        const pv = L.v ? L.v[p] : { len: 1, ph: 0, off: 0 };
        const th = (p * 6.2832) / L.n + L.off + pv.off;
        let r = L.r0, y = 0;
        const dl = (L.len * pv.len) / nu, ph2 = ph + pv.ph * (ph / 1.3);
        for (let k = 0; k <= nu; k++) { // walk up the petal's spine as it curls back
          const u = k / nu, a = ph2 + cu * u * u;
          tR[k] = r; tY[k] = y; tA[k] = a;
          r += dl * Math.sin(a); y += dl * Math.cos(a);
        }
        for (let k = 1; k <= nu; k++) {
          const u = k / nu;
          const s = Math.sqrt(Math.max(0.05, 1 - ((u - 0.58) / 0.62) ** 2)); // rounded petal outline
          const ca = Math.cos(tA[k]), sa = Math.sin(tA[k]);
          const base = (0.28 + 0.72 * u * u) * L.dim * (u > 0.9 ? 1.25 : 1); // dark heart, bright rims
          for (let q = 0; q <= nv; q++) {
            const v = (q / nv) * 2 - 1, av = Math.abs(v), a = th + v * s * L.sp;
            const co = Math.cos(a), si = Math.sin(a), rr = tR[k] + 0.05 * v * v * u;
            const edge = av > 0.8 ? 1 - (av - 0.8) * 2.6 : 1; // shadowed seams between petals
            plot(rr * co, tY[k], rr * si, ca * co, -sa, ca * si, base * edge, kind);
          }
        }
      }
    }

    function stem(len) {
      const nk = Math.ceil(((len * SS) / chh) * 1.6) + 2, nr = 10, rad = 0.035;
      for (let k = 0; k <= nk; k++) {
        const t = k / nk, y = -t * len, xo = 0.05 * Math.sin(t * 3.2);
        for (let j = 0; j < nr; j++) {
          const a = (j / nr) * 6.2832, co = Math.cos(a), si = Math.sin(a);
          plot(xo + rad * co, y, rad * si, co, 0, si, 0.75, 2);
        }
      }
    }

    function leaf(yb, side, rot, len) {
      const nu = Math.ceil(((0.55 * SS) / cw) * 1.5) + 3, nv = Math.ceil(((0.3 * SS) / cw) * 1.4) + 3;
      const xo = 0.05 * Math.sin((-yb / len) * 3.2), cr = Math.cos(rot), sr = Math.sin(rot);
      for (let k = 1; k <= nu; k++) {
        const u = k / nu, w = 0.15 * Math.sin(Math.PI * Math.min(1, u * 1.05));
        const lx = side * u * 0.5 * 0.88, ly = yb + u * 0.5 * 0.48 - 0.14 * u * u;
        for (let q = 0; q <= nv; q++) {
          const v = (q / nv) * 2 - 1, z = v * w, y = ly + 0.03 * Math.abs(v);
          const x = lx * cr - z * sr, zz = lx * sr + z * cr;
          const rib = Math.abs(v) < 0.12 ? 1.25 : 1;
          plot(xo + x, y, zz, -side * 0.45 * cr, 0.89, -side * 0.45 * sr, (0.55 + 0.45 * u) * rib, 2);
        }
      }
    }

    function dot(t) {
      const R = 0.6 + Math.min(t, 1) * 1.5 + 0.35 * Math.sin(t * 8);
      const c0 = cx / cw, r0 = cy / chh, rc = (R * chh) / cw;
      ctx.font = font; ctx.textBaseline = "top";
      for (let r = Math.floor(r0 - R); r <= r0 + R; r++) {
        for (let c = Math.floor(c0 - rc); c <= c0 + rc; c++) {
          const d = Math.hypot((c - c0) * cw, (r - r0) * chh) / (R * chh);
          if (d > 1) continue;
          ctx.fillStyle = PINK[Math.round((1 - d * 0.6) * (PINK.length - 1))];
          ctx.fillText(WORD[(c + r) & 7], c * cw, r * chh);
        }
      }
    }

    function paint() {
      for (const bk of buckets) bk.length = 0;
      const np = PINK.length, ng = GREEN.length;
      for (let j = 0; j < tc; j++) {
        const i = touched[j], v = Math.min(1, bb[i]);
        if (kb[i] === 1) buckets[(v * (np - 1)) | 0].push(i);
        else buckets[np + ((v * (ng - 1)) | 0)].push(i);
      }
      ctx.font = font; ctx.textBaseline = "top";
      for (let k = 0; k < buckets.length; k++) {
        const bk = buckets[k];
        if (!bk.length) continue;
        ctx.fillStyle = k < np ? PINK[k] : GREEN[k - np];
        const word = k > np * 0.8 && k < np ? WORDU : WORD;
        for (const i of bk) {
          const c = i % cols, r = (i / cols) | 0;
          let ch = word[(c + r * 3) & 7];
          if (Math.random() < 0.003) ch = GLITCH[(Math.random() * GLITCH.length) | 0];
          ctx.fillText(ch, c * cw, r * chh);
        }
      }
    }

    function drawRose(t) {
      for (let j = 0; j < tc; j++) kb[touched[j]] = 0;
      tc = 0;
      ctx.clearRect(0, 0, W, H);
      const grow = easeOut(clamp((t - 0.9) / 2.2, 0, 1));
      const b = easeInOut(clamp((t - 2.4) / 6.5, 0, 1));
      const yaw = t * 0.42, pit = 0.4 + 0.06 * Math.sin(t * 0.6);
      cyw = Math.cos(yaw); syw = Math.sin(yaw); cp = Math.cos(pit); sp = Math.sin(pit);

      const gy = cy - S * 0.35, gr = ctx.createRadialGradient(cx, gy, 0, cx, gy, S * 1.8);
      gr.addColorStop(0, `rgba(255,61,127,${0.05 + 0.17 * Math.max(b, grow * 0.3)})`);
      gr.addColorStop(1, "rgba(255,61,127,0)");
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);

      if (grow <= 0.02) { dot(t); return; }
      SS = S * grow;
      stem(1.55);
      leaf(-0.72, 1, 0.35, 1.55);
      leaf(-1.08, -1, -0.45, 1.55);
      petalSet(SEPAL, 1.9 + 0.3 * b, 0.4, 2);
      for (const L of LAYERS) {
        const e = easeInOut(clamp((b - L.delay) / 0.6, 0, 1));
        petalSet(L, L.c + (L.o - L.c) * e, -0.35 + (L.curl + 0.35) * e, 1);
      }
      paint();

      if (shown < 1 && t > 5) { shown = 1; el.ily.classList.add("show"); el.sub.classList.add("show"); }
      if (shown < 2 && t > 9.2) { shown = 2; el.tap.classList.add("show"); el.hint.classList.add("show"); }
    }

    // tap the rose → it blows away into golden sparks, then blooms again
    function dissolve() {
      if (parts || !started || performance.now() - t0 < 4000) return false;
      const np = PINK.length, ng = GREEN.length;
      let minC = 1e9, maxC = -1e9;
      for (let j = 0; j < tc; j++) { const c = touched[j] % cols; if (c < minC) minC = c; if (c > maxC) maxC = c; }
      parts = [];
      for (let j = 0; j < tc; j++) {
        const i = touched[j], c = i % cols, r = (i / cols) | 0, v = Math.min(1, bb[i]);
        if (v < 0.1) continue;
        parts.push({
          x: c * cw, y: r * chh, vx: rand(0.6, 2.6), vy: rand(-1.6, 0.4),
          d: (1 - (c - minC) / Math.max(1, maxC - minC)) * 0.9 + rand(0, 0.25),
          col: kb[i] === 1 ? PINK[(v * (np - 1)) | 0] : GREEN[(v * (ng - 1)) | 0],
          ch: WORD[(c + r * 3) & 7],
        });
      }
      pT0 = performance.now();
      kick();
      return true;
    }
    function drawParts(t) {
      ctx.clearRect(0, 0, W, H);
      ctx.font = font; ctx.textBaseline = "top";
      let alive = 0;
      for (const p of parts) {
        const a = t - p.d;
        let x = p.x, y = p.y, al = 1;
        if (a > 0) {
          x += p.vx * a * 60 * (0.6 + a);
          y += p.vy * a * 50 - a * a * 18;
          al = 1 - a / 1.5;
        }
        if (al <= 0) continue;
        alive++;
        ctx.globalAlpha = al;
        ctx.fillStyle = a > 0.25 ? (Math.random() < 0.5 ? "#ffd59e" : "#ffb35c") : p.col;
        ctx.fillText(p.ch, x, y);
      }
      ctx.globalAlpha = 1;
      if (!alive && t > 1) { parts = null; t0 = performance.now(); }
    }

    function frame(now) {
      raf = 0;
      if (!visible && !parts) return;
      if (parts) drawParts((now - pT0) / 1000);
      else drawRose((now - t0) / 1000);
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && started) raf = requestAnimationFrame(frame); }
    function start() { started = true; resize(); t0 = performance.now(); kick(); }

    cv.addEventListener("pointerdown", e => {
      burst(e.clientX, e.clientY, dissolve() ? 14 : 6);
    });
    watch(sec, v => { visible = v; if (v) kick(); });
    addEventListener("resize", () => {
      if (!started) return;
      if (cv.clientWidth !== W || Math.abs(cv.clientHeight - H) > 80) resize();
    });
    if (document.fonts) document.fonts.ready.then(() => started && resize());
    return { start };
  })();

  /* ───────────── "i miss you" + the miss-o-meter ───────────── */
  (() => {
    const h = $("#missLine"), m = $("#meter"), fill = $("#meterFill"), val = $("#meterVal");
    function meter() {
      const t0 = performance.now();
      (function f(now) {
        const t = (now - t0) / 1000;
        let v;
        if (t < 2.2) v = 100 * easeOut(t / 2.2);
        else if (t < 3) v = 100;
        else v = 100 * Math.pow(10, (t - 3) * 1.6);
        if (v > 1e7) {
          val.textContent = "∞"; fill.style.width = "108%"; m.classList.add("over");
          return;
        }
        if (v > 100) m.classList.add("over");
        fill.style.width = (v <= 100 ? v : 100 + Math.min(8, Math.log10(v / 100) * 1.6)) + "%";
        val.textContent = Math.floor(v).toLocaleString() + "%";
        requestAnimationFrame(f);
      })(t0);
    }
    onView($("#miss"), async () => {
      for (const ch of Array.from(h.dataset.text)) { h.textContent += ch; await sleep(ch === " " ? 70 : 42); }
      h.classList.add("done");
      await sleep(400);
      meter();
    }, 0.45);

    const target = C.nextVisit ? new Date(C.nextVisit) : null;
    if (target && !isNaN(target) && target > Date.now()) {
      $("#countdown").classList.remove("hidden");
      const pad = n => String(n).padStart(2, "0");
      const tick = () => {
        const s = Math.max(0, Math.floor((target - Date.now()) / 1000));
        $("#cdD").textContent = Math.floor(s / 86400);
        $("#cdH").textContent = pad(Math.floor(s / 3600) % 24);
        $("#cdM").textContent = pad(Math.floor(s / 60) % 60);
        $("#cdS").textContent = pad(s % 60);
      };
      tick(); setInterval(tick, 1000);
    }
  })();

  /* ───────────── soft reveal for headings ───────────── */
  document.querySelectorAll(".panel .eyebrow, .panel h2:not(.typed), .panel .hint").forEach(e => {
    e.classList.add("reveal");
    onView(e, () => e.classList.add("in"), 0.2);
  });

  /* ───────────── lightbox ───────────── */
  const lightbox = (() => {
    const lb = $("#lightbox"), img = $("img", lb), cap = $("figcaption", lb);
    let i = 0, x0 = null;
    function show(n) {
      i = (n + photos.length) % photos.length;
      img.src = photos[i].src; img.alt = photos[i].caption; cap.textContent = photos[i].caption;
    }
    function open(n) { show(n); lb.classList.add("open"); lb.setAttribute("aria-hidden", "false"); }
    function close() { lb.classList.remove("open"); lb.setAttribute("aria-hidden", "true"); }
    $(".lb-close", lb).addEventListener("click", close);
    $(".lb-prev", lb).addEventListener("click", e => { e.stopPropagation(); show(i - 1); });
    $(".lb-next", lb).addEventListener("click", e => { e.stopPropagation(); show(i + 1); });
    lb.addEventListener("click", e => { if (e.target === lb) close(); });
    lb.addEventListener("pointerdown", e => (x0 = e.clientX));
    lb.addEventListener("pointerup", e => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
    });
    addEventListener("keydown", e => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(i - 1);
      if (e.key === "ArrowRight") show(i + 1);
    });
    return { open };
  })();

  /* ───────────── polaroid collage ───────────── */
  (() => {
    const wrap = $("#collage");
    let z = 5;
    if (isTouch) $("#collageHint").textContent = "tap a photo to look closer";
    photos.forEach((p, i) => {
      const f = document.createElement("figure");
      f.className = "polaroid";
      f.style.setProperty("--r", rand(-6, 6).toFixed(1) + "deg");
      f.style.setProperty("--tape", rand(-8, 8).toFixed(1) + "deg");
      f.style.transitionDelay = (i % 4) * 0.1 + "s";
      const img = new Image();
      img.src = p.src; img.alt = p.caption; img.loading = "lazy"; img.draggable = false;
      const cap = document.createElement("figcaption");
      cap.textContent = p.caption;
      f.append(img, cap);
      wrap.append(f);
      onView(f, () => { f.classList.add("in"); setTimeout(() => (f.style.transitionDelay = ""), 1500); }, 0.12);

      let sx = 0, sy = 0, ox = 0, oy = 0, moved = false, down = false;
      f.addEventListener("pointerdown", e => {
        down = true; moved = false; sx = e.clientX; sy = e.clientY;
        if (e.pointerType === "mouse") f.setPointerCapture(e.pointerId);
      });
      f.addEventListener("pointermove", e => {
        if (!down || e.pointerType !== "mouse") return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!moved && Math.hypot(dx, dy) > 6) { moved = true; f.classList.add("dragging"); f.style.zIndex = ++z; }
        if (moved) { f.style.setProperty("--x", ox + dx + "px"); f.style.setProperty("--y", oy + dy + "px"); }
      });
      const end = e => {
        if (!down) return;
        down = false;
        if (moved) { ox += e.clientX - sx; oy += e.clientY - sy; f.classList.remove("dragging"); }
        else if (e.type === "pointerup" && Math.hypot(e.clientX - sx, e.clientY - sy) < 10) lightbox.open(i);
      };
      f.addEventListener("pointerup", end);
      f.addEventListener("pointercancel", end);
    });
  })();

  /* ───────────── her portrait, written in "iloveyou" (data in portrait.js) ───────────── */
  (() => {
    const D = window.PORTRAIT, sec = $("#portrait"), cv = $("#face");
    if (!sec) return;
    if (!D) { sec.remove(); return; }
    const ctx = cv.getContext("2d");
    const WORD = "iloveyou", WORDU = "ILOVEYOU";
    const RAMPS = { // skin = rose pinks, leaves = stem greens, roses + lips = deep reds
      ".": ramp(["#0c0408", "#4a0f2a", "#b8336a", "#ff94bd", "#fff3f8"], 24),
      g: ramp(["#020a05", "#0f4a24", "#2a9150", "#b5f5c2"], 24),
      r: ramp(["#0e0104", "#6e0a20", "#d8173f", "#ff6f8e", "#ffd6df"], 24),
    };
    const lvl = ch => { const c = ch.charCodeAt(0); return c <= 57 ? c - 48 : c - 87; };
    let W = 0, H = 0, font = "", cw = 4, chh = 7, cells = [], stat = null;
    let built = false, started = false, visible = false, raf = 0, t0 = 0, ripples = [];
    const REVEAL = 2.6;

    function build() {
      W = cv.parentElement.clientWidth;
      const fs = W < 420 ? 5 : 6;
      font = `700 ${fs}px "JetBrains Mono", ui-monospace, Menlo, monospace`;
      ctx.font = font; cw = ctx.measureText("M").width; chh = fs * 1.02;
      const cols = Math.floor(W / cw);
      H = Math.round((W * D.h) / D.w);
      const rows = Math.floor(H / chh);
      cv.style.height = H + "px";
      cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      cells = [];
      for (let r = 0; r < rows; r++) {
        const y0 = Math.floor((r * D.h) / rows), y1 = Math.max(y0 + 1, Math.floor(((r + 1) * D.h) / rows));
        for (let c = 0; c < cols; c++) {
          const x0 = Math.floor((c * D.w) / cols), x1 = Math.max(x0 + 1, Math.floor(((c + 1) * D.w) / cols));
          let n = 0, inside = 0, sum = 0, tg = 0, tr = 0;
          for (let y = y0; y < y1; y++) {
            const row = D.rows[y], trow = D.tint[y];
            for (let x = x0; x < x1; x++) {
              n++;
              const ch = row[x];
              if (!ch || ch === " ") continue;
              inside++; sum += lvl(ch);
              if (trow[x] === "g") tg++; else if (trow[x] === "r") tr++;
            }
          }
          if (inside * 2 < n) continue;
          const v = Math.pow(clamp((sum / inside / 31 - 0.12) / 0.8, 0, 1), 1.15); // more contrast: shadows fade out
          const tint = tg * 2 > inside ? "g" : tr * 2 > inside ? "r" : ".";
          const R = RAMPS[tint], k = Math.min(R.length - 1, Math.round(v * (R.length - 1)));
          cells.push({
            x: c * cw, y: r * chh, col: R[k], hi: R[Math.min(R.length - 1, k + 9)],
            ch: (v > 0.82 ? WORDU : WORD)[(c + r * 3) & 7],
            sx: rand(-W * 0.2, W * 1.2), sy: rand(-H * 0.3, H * 1.3), d: 0,
          });
        }
      }
      // letters land on her face first, then spread outward
      const fx = W * 0.5, fy = H * 0.36;
      let maxD = 1;
      for (const e of cells) { e.d = Math.hypot(e.x - fx, e.y - fy); if (e.d > maxD) maxD = e.d; }
      for (const e of cells) e.d = (e.d / maxD) * 1.4 + rand(0, 0.35);
      cells.sort((a, b) => (a.col < b.col ? -1 : a.col > b.col ? 1 : 0)); // batch by color
      $("#faceCount").textContent = Math.round(cells.length / 8).toLocaleString();
      stat = null; built = true;
    }

    function renderStatic() {
      stat = document.createElement("canvas");
      stat.width = W * DPR; stat.height = H * DPR;
      const o = stat.getContext("2d");
      o.setTransform(DPR, 0, 0, DPR, 0, 0); o.font = font; o.textBaseline = "top";
      let last = "";
      for (const e of cells) { if (e.col !== last) o.fillStyle = last = e.col; o.fillText(e.ch, e.x, e.y); }
    }

    function frame(now) {
      raf = 0;
      if (!visible || !started) return;
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      ctx.font = font; ctx.textBaseline = "top";
      if (t < REVEAL) { // letters fly in from everywhere and assemble into her
        let last = "";
        for (const e of cells) {
          const p = easeOut(clamp((t - e.d * 0.8) / 0.9, 0, 1));
          if (p <= 0) continue;
          if (e.col !== last) ctx.fillStyle = last = e.col;
          ctx.globalAlpha = Math.min(1, p * 2);
          ctx.fillText(e.ch, e.sx + (e.x - e.sx) * p, e.sy + (e.y - e.sy) * p);
        }
        ctx.globalAlpha = 1;
      } else {
        if (!stat) renderStatic();
        ctx.drawImage(stat, 0, 0, W, H);
        // a soft band of light sweeps across her every few seconds, plus ripples where she's tapped
        const band = (((t - REVEAL) % 5.5) / 5.5) * (W + H * 0.6) * 1.5 - H * 0.6;
        ripples = ripples.filter(r => t - r.t < 1.8);
        for (const e of cells) {
          let a = 1 - Math.abs(e.x + e.y * 0.6 - band) / 40;
          for (const r of ripples) {
            const rad = (t - r.t) * 280, d = Math.hypot(e.x - r.x, e.y - r.y);
            a = Math.max(a, (1 - Math.abs(d - rad) / 16) * (1 - (t - r.t) / 1.8));
          }
          if (a <= 0) continue;
          ctx.globalAlpha = Math.min(1, a);
          ctx.fillStyle = e.hi;
          ctx.fillText(e.ch, e.x, e.y);
        }
        ctx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    watch(sec, v => {
      visible = v;
      if (v && !built) build();
      if (v) kick();
    });
    onView(cv, () => { started = true; t0 = performance.now(); kick(); }, 0.3);
    cv.addEventListener("pointerdown", e => {
      if (!started) return;
      const b = cv.getBoundingClientRect();
      ripples.push({ x: e.clientX - b.left, y: e.clientY - b.top, t: (performance.now() - t0) / 1000 });
      burst(e.clientX, e.clientY, 8);
    });
    addEventListener("resize", () => {
      if (built && cv.parentElement.clientWidth !== W) build();
    });
  })();

  /* ───────────── jar of reasons ───────────── */
  (() => {
    const list = C.reasons || [];
    const jar = $("#jar"), g = $("#jarHearts"), num = $("#reasonNum"), txt = $("#reasonText"), card = $("#reasonCard");
    const NS = "http://www.w3.org/2000/svg";
    const fills = ["#ff7aa8", "#ff3d7f", "#ffc2d9", "#ffd59e", "#e0457b", "#ff9cc0"];
    for (let i = 0; i < 28; i++) {
      const p = document.createElementNS(NS, "path");
      const x = rand(50, 150), y = 226 - Math.pow(Math.random(), 1.6) * 115;
      p.setAttribute("d", "M0 4 C-6 -4 -14 2 0 12 C14 2 6 -4 0 4Z");
      p.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rand(-40, 40).toFixed(0)}) scale(${rand(0.9, 1.4).toFixed(2)})`);
      p.setAttribute("fill", fills[i % fills.length]);
      p.setAttribute("opacity", "0.92");
      g.append(p);
    }
    let order = [], k = 0, count = 0;
    jar.addEventListener("click", e => {
      if (!list.length) return;
      if (k === 0) order = shuffle(list.map((_, i) => i));
      const r = list[order[k]];
      k = (k + 1) % list.length; count++;
      num.textContent = `reason #${count} of ∞`;
      txt.textContent = r;
      card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
      jar.classList.remove("wobble"); void jar.offsetWidth; jar.classList.add("wobble");
      const b = jar.getBoundingClientRect();
      burst(b.left + b.width / 2, b.top + b.height * 0.12, 8);
    });
  })();

  /* ───────────── the letters ───────────── */
  (() => {
    const row = $("#envRow"), paper = $("#paper"), tabs = $("#letterTabs");
    const L = (C.letters && C.letters.length) ? C.letters
      : [{ date: "", text: C.letter || [] }];          // old single-letter config still works
    if (L.length === 1) { $("#letterTitle").textContent = "a letter for you"; $("#envHint").textContent = "tap to open"; }
    let opened = false;

    const items = L.map((l, i) => {
      const b = document.createElement("button");
      b.className = "env-item";
      b.setAttribute("aria-label", "open letter " + (i + 1) + (l.date ? ", " + l.date : ""));
      b.innerHTML =
        '<span class="envelope"><span class="env-back"></span><span class="env-paper"></span>' +
        '<span class="env-front"></span><span class="flap"></span><span class="seal">♥</span></span>' +
        '<span class="env-label"></span>' + (l.isNew ? '<span class="env-new">new</span>' : "");
      b.querySelector(".env-label").textContent = "no. " + (i + 1) + (l.date ? " · " + l.date : "");
      b.addEventListener("click", () => openEnv(i));
      row.append(b);
      return b;
    });

    const tabBtns = L.map((l, i) => {
      const t = document.createElement("button");
      t.textContent = "no. " + (i + 1) + (l.date ? " · " + l.date : "");
      t.addEventListener("click", () => {
        show(i);
        const top = paper.getBoundingClientRect().top;
        if (top < 0) window.scrollBy({ top: top - 40, behavior: "smooth" });
      });
      tabs.append(t);
      return t;
    });

    async function openEnv(i) {
      if (opened) return;
      opened = true;
      items.forEach((b, j) => b.classList.add(j === i ? "open" : "gone"));
      const r = items[i].getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 12);
      await sleep(1100);
      items[i].classList.add("gone");
      $("#envHint").classList.add("hidden");
      await sleep(800);
      row.classList.add("hidden");
      show(i);
      if (L.length > 1) tabs.classList.remove("hidden");
    }

    function show(i) {
      const l = L[i], paras = l.text || [];
      const step = Math.min(0.75, 5 / Math.max(1, paras.length));
      paper.textContent = "";
      paper.style.animation = "none"; void paper.offsetWidth; paper.style.animation = "";
      paras.forEach((t, k) => {
        const p = document.createElement("p");
        p.textContent = t;
        if (k === paras.length - 1) p.className = "big";
        p.style.animationDelay = 0.5 + k * step + "s";
        paper.append(p);
      });
      const sign = document.createElement("p");
      sign.className = "sign";
      sign.textContent = "— " + (l.sign || C.signedBy || "always yours") + " 🤍";
      sign.style.animationDelay = 0.5 + paras.length * step + "s";
      paper.append(sign);
      paper.classList.remove("hidden");
      tabBtns.forEach((t, k) => t.classList.toggle("active", k === i));
    }
  })();

  /* ───────────── finale — sparkles that spell things out ───────────── */
  (() => {
    const sec = $("#finale"), cv = $("#words"), ctx = cv.getContext("2d");
    const WORDS = C.finale && C.finale.length ? C.finale : ["I LOVE|YOU", "♥"];
    const COLS = ["#ff3d7f", "#ff7aa8", "#ff9cc0", "#ffc2d9", "#ffd59e", "#ffffff"];
    const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    let W = 0, H = 0, P = [], shapes = [], cur = 0, visible = false, raf = 0, timer = 0, built = false;
    const mouse = { x: -1e4, y: -1e4 };

    function sample(word) {
      const off = document.createElement("canvas");
      off.width = W; off.height = H;
      const o = off.getContext("2d");
      o.fillStyle = "#fff";
      if (word === "♥") {
        const k = Math.min(W, H) * 0.021;
        o.beginPath();
        for (let i = 0; i <= 120; i++) {
          const t = (i / 120) * Math.PI * 2;
          const val = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
          o.lineTo(W / 2 + 16 * Math.sin(t) ** 3 * k, H / 2 - (val + 2.5) * k);
        }
        o.fill();
      } else {
        const lines = W < 700 ? word.split("|") : [word.replace(/\|/g, " ")];
        o.textAlign = "center"; o.textBaseline = "middle";
        o.font = `900 100px ${FONT}`;
        const widest = Math.max(...lines.map(l => o.measureText(l).width));
        const size = Math.min((100 * W * 0.86) / widest, (H * 0.5) / (lines.length * 1.05), 220);
        o.font = `900 ${size}px ${FONT}`;
        lines.forEach((l, i) => o.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * 1.05));
      }
      // pick the finest grid that stays under the sparkle budget → crisp letters
      const d = o.getImageData(0, 0, W, H).data;
      let pts = [];
      for (let gap = 4; gap < 20; gap++) {
        pts = [];
        for (let y = 0; y < H; y += gap) for (let x = 0; x < W; x += gap) if (d[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
        if (pts.length <= MAXP()) break;
      }
      return shuffle(pts);
    }
    const MAXP = () => (W < 600 ? 1400 : 2400);
    function setShape(i, kickIt = true) {
      cur = i % shapes.length;
      const pts = shapes[cur];
      P.forEach((p, j) => {
        const q = pts[j % pts.length] || [W / 2, H / 2];
        p.tx = q[0]; p.ty = q[1];
        if (kickIt) { p.vx += rand(-9, 9); p.vy += rand(-9, 9); }
      });
    }
    function build() {
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      shapes = WORDS.map(sample);
      const N = clamp(Math.max(...shapes.map(s => s.length)), 300, MAXP());
      while (P.length < N) {
        P.push({ x: rand(0, W), y: rand(0, H), vx: 0, vy: 0, c: (Math.random() * COLS.length) | 0, s: rand(1.4, 2.8), tx: 0, ty: 0 });
      }
      P.length = N;
      P.sort((a, b) => a.c - b.c);
      setShape(cur, false);
      built = true;
    }
    function frame() {
      raf = 0;
      if (!visible) return;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      let lastC = -1;
      for (const p of P) {
        let ax = (p.tx - p.x) * 0.014, ay = (p.ty - p.y) * 0.014;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 8100) { const f = ((1 - d2 / 8100) * 2.2) / Math.sqrt(d2 + 1); ax += dx * f; ay += dy * f; }
        p.vx = (p.vx + ax) * 0.86; p.vy = (p.vy + ay) * 0.86;
        p.x += p.vx; p.y += p.vy;
        if (p.c !== lastC) { ctx.fillStyle = COLS[p.c]; lastC = p.c; }
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      ctx.globalCompositeOperation = "source-over";
      raf = requestAnimationFrame(frame);
    }
    const auto = () => { clearInterval(timer); timer = setInterval(() => setShape(cur + 1), 4200); };
    watch(sec, v => {
      visible = v;
      if (v) {
        if (!built) build();
        if (!raf) raf = requestAnimationFrame(frame);
        auto();
      } else clearInterval(timer);
    });
    sec.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = cv.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    sec.addEventListener("pointerleave", () => { mouse.x = mouse.y = -1e4; });
    sec.addEventListener("pointerdown", e => {
      if (!built) return;
      setShape(cur + 1);
      auto();
      burst(e.clientX, e.clientY, 12);
    });
    let rt;
    addEventListener("resize", () => {
      if (!built || cv.clientWidth === W) return;
      clearTimeout(rt); rt = setTimeout(build, 250);
    });
  })();

  /* ───────────── the intro ───────────── */
  (() => {
    const gate = $("#gate"), pre = $("#termText"), btn = $("#openBtn");
    const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
    const lines = [
      ["> hi " + herName + " 🤍", ""],
      ["> loading feelings", " ok"],
      ["> planting one (1) rose", " ok"],
      ["> watering it with love", " ok"],
      ["> missing you", " 100%"],
      ["> ready. this one's for you.", ""],
    ];
    let html = "", skip = false;
    const render = () => (pre.innerHTML = html + '<span class="cursor">&nbsp;</span>');
    const wait = ms => sleep(skip ? 0 : ms);
    if (/[?&]skip/.test(location.search)) { // test link: jump straight to the rose (no music)
      gate.classList.add("gone"); document.body.classList.remove("locked");
      $("#musicBtn").classList.remove("hidden"); rose.start();
      return;
    }
    (async () => {
      await wait(500);
      for (const [txt, ok] of lines) {
        for (const ch of Array.from(txt)) { html += esc(ch); render(); await wait(34); }
        if (ok) {
          for (let i = 0; i < 3; i++) { html += "."; render(); await wait(230); }
          html += `<span class="ok">${ok}</span>`;
        }
        html += "\n"; render(); await wait(360);
      }
      btn.classList.remove("hidden");
    })();
    gate.addEventListener("pointerdown", e => { if (e.target !== btn) skip = true; });
    btn.addEventListener("click", () => {
      gate.classList.add("gone");
      document.body.classList.remove("locked");
      music.start();
      $("#musicBtn").classList.remove("hidden");
      rose.start();
      burst(innerWidth / 2, innerHeight / 2, 16);
    });
  })();
})();
