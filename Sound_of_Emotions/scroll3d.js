/* Scroll-driven 3D layer for Sound of Emotions.
   1) A fixed WebGL tunnel (sound rings, particles, floating matter) — the camera flies forward as you scroll.
   2) Each section enters/leaves with real perspective depth. In the middle of a section nothing is transformed,
      so every control, canvas and slider works exactly as before. */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pages = Array.prototype.slice.call(document.querySelectorAll("main .page"));
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return t * t * (3 - 2 * t); };

  /* Keep sections in their normal document position while scrolling.
     No perspective, fading or scale is applied to interactive content. */
  function updatePages() {
    for (var i = 0; i < pages.length; i++) {
      var style = pages[i].style;
      style.transform = ""; style.opacity = ""; style.transformOrigin = "";
    }
  }

  /* ---------- 1) WebGL tunnel ---------- */
  var canvas = document.createElement("canvas");
  canvas.id = "scene3d";
  canvas.setAttribute("aria-hidden", "true");
  document.body.insertBefore(canvas, document.body.firstChild);

  var scroll = { target: 0, cur: 0, vel: 0 }, mouse = { x: 0, y: 0, cx: 0, cy: 0 };
  function readScroll() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scroll.target = clamp(window.scrollY / max, 0, 1);
  }

  // one colour per section (home, worlds, human, matter, lab, quiz, final)
  var PALETTE = ["#b9a4e6", "#f3b77c", "#e07a6e", "#6fb3c9", "#8fd0b8", "#d8c8f2", "#e8c09d"];

  function init3D() {
    if (reduce || !window.THREE) return false;
    var T = window.THREE, renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: "high-performance" }); }
    catch (err) { return false; }
    var small = window.innerWidth < 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
    renderer.setClearColor(0x000000, 0);

    var scene = new T.Scene();
    scene.fog = new T.FogExp2(0x0b0d18, 0.034);
    var camera = new T.PerspectiveCamera(62, 1, 0.1, 400);
    var LEN = 170;                                   // tunnel length the camera travels through

    var col = new T.Color(PALETTE[0]), tgt = new T.Color(PALETTE[0]);
    var mats = [];

    // sound rings along the path
    var rings = new T.Group(); scene.add(rings);
    var RN = 26;
    for (var i = 0; i < RN; i++) {
      var rad = 3.2 + (i % 4) * 0.9;
      var m = new T.MeshBasicMaterial({ color: col.clone(), transparent: true, opacity: 0.38, blending: T.AdditiveBlending, depthWrite: false });
      var ring = new T.Mesh(new T.TorusGeometry(rad, 0.018 + (i % 3) * 0.01, 6, 90), m);
      ring.position.set(Math.sin(i * 0.9) * 0.7, Math.cos(i * 1.3) * 0.5, -i * (LEN / RN) - 6);
      ring.rotation.z = i * 0.5;
      ring.userData = { spin: (i % 2 ? 1 : -1) * (0.08 + (i % 5) * 0.02), base: rad };
      rings.add(ring); mats.push(m);
    }

    // particle field around the path
    var PN = small ? 900 : 2200, pos = new Float32Array(PN * 3), seeds = new Float32Array(PN);
    for (var k = 0; k < PN; k++) {
      var a = Math.random() * Math.PI * 2, rr = 2.2 + Math.pow(Math.random(), 0.7) * 16;
      pos[k * 3] = Math.cos(a) * rr; pos[k * 3 + 1] = Math.sin(a) * rr * 0.7; pos[k * 3 + 2] = -Math.random() * LEN;
      seeds[k] = Math.random() * 6.28;
    }
    var pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(pos, 3));
    var pm = new T.PointsMaterial({ color: col.clone(), size: small ? 0.09 : 0.075, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
    var points = new T.Points(pg, pm); scene.add(points); mats.push(pm);

    // floating "living matter" orbs
    var orbs = [];
    for (var j = 0; j < 14; j++) {
      var om = new T.MeshBasicMaterial({ color: col.clone(), wireframe: true, transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false });
      var orb = new T.Mesh(new T.IcosahedronGeometry(0.55 + Math.random() * 0.8, 1), om);
      var oa = Math.random() * 6.28, orad = 7 + Math.random() * 5;
      orb.position.set(Math.cos(oa) * orad, Math.sin(oa) * orad * 0.6, -8 - j * (LEN / 14));
      orb.userData = { ph: Math.random() * 6.28, sp: 0.2 + Math.random() * 0.4, ox: orb.position.x, oy: orb.position.y };
      scene.add(orb); orbs.push(orb); mats.push(om);
    }

    // glowing equaliser columns on the "floor" — a nod to the sound visualiser
    var bars = new T.Group(); scene.add(bars);
    var BN = 70, barMat = new T.MeshBasicMaterial({ color: col.clone(), transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false }); mats.push(barMat);
    var barGeo = new T.BoxGeometry(0.12, 1, 0.12);
    for (var b = 0; b < BN; b++) {
      var bm = new T.Mesh(barGeo, barMat);
      bm.position.set((b % 2 ? 1 : -1) * (3.5 + (b % 5) * 0.55), -3.1, -b * (LEN / BN) - 3);
      bm.userData = { ph: b * 0.7 };
      bars.add(bm);
    }

    function resize() {
      var w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    resize(); window.addEventListener("resize", resize);

    var t0 = performance.now(), last = t0, running = true;
    document.addEventListener("visibilitychange", function () { running = !document.hidden; if (running) { last = performance.now(); loop(); } });

    function loop() {
      if (!running) return;
      requestAnimationFrame(loop);
      var now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      var t = (now - t0) / 1000;

      var prev = scroll.cur;
      scroll.cur = lerp(scroll.cur, scroll.target, 1 - Math.pow(0.001, dt));   // smooth, frame-rate independent
      scroll.vel = lerp(scroll.vel, (scroll.cur - prev) / Math.max(dt, 0.001), 0.12);
      var p = scroll.cur, speed = 0; // scrolling does not amplify the scene

      mouse.cx = lerp(mouse.cx, mouse.x, 0.05); mouse.cy = lerp(mouse.cy, mouse.y, 0.05);

      // A small, steady depth change keeps the scene anchored during scroll.
      camera.position.set(mouse.cx * 0.9, 0.5 - mouse.cy * 0.6, -p * 8);
      camera.rotation.set(-mouse.cy * 0.06, -mouse.cx * 0.1, 0);
      camera.fov = 62; camera.updateProjectionMatrix();

      // colour follows the section you are in
      var seg = p * (PALETTE.length - 1), s0 = Math.floor(seg), s1 = Math.min(PALETTE.length - 1, s0 + 1);
      tgt.set(PALETTE[s0]).lerp(new T.Color(PALETTE[s1]), seg - s0);
      col.lerp(tgt, 0.06);
      for (var m2 = 0; m2 < mats.length; m2++) mats[m2].color.copy(col);

      // animate
      rings.children.forEach(function (r, idx) {
        r.rotation.z += r.userData.spin * dt;
        var pulse = 1 + Math.sin(t * 1.4 + idx * 0.6) * 0.05 + speed * 0.08;
        r.scale.setScalar(pulse);
      });
      orbs.forEach(function (o) {
        var d = o.userData;
        o.rotation.x += dt * d.sp; o.rotation.y += dt * d.sp * 1.3;
        o.position.y = d.oy + Math.sin(t * d.sp * 2 + d.ph) * 0.6;
        o.position.x = d.ox + Math.cos(t * d.sp * 1.5 + d.ph) * 0.4;
      });
      bars.children.forEach(function (bm2) {
        var h = 0.4 + (Math.sin(t * 2.2 + bm2.userData.ph) * 0.5 + 0.5) * (1.4 + speed * 3);
        bm2.scale.y = h; bm2.position.y = -3.1 + h / 2;
      });
      points.rotation.z = t * 0.012 + p * 0.05;

      renderer.render(scene, camera);
    }
    loop();
    return true;
  }

  /* ---------- wiring ---------- */
  var ticking = false;
  function onScroll() {
    readScroll();
    if (!ticking) { ticking = true; requestAnimationFrame(function () { updatePages(); ticking = false; }); }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  window.addEventListener("pointermove", function (e) {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1; mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  function start() { readScroll(); scroll.cur = scroll.target; updatePages(); init3D(); }
  if (document.readyState === "complete") start(); else window.addEventListener("load", start);
})();
