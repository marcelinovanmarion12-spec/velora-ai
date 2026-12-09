var W = 720, H = 1280, SHOT = 4, T;
var PAL = {
  "Cinematic & Film": { sky: 0x11141c, ground: 0x2b2b30, light: 0xffd9a0, accent: "#d9a441" },
  "Realistic & Photography": { sky: 0x9ec3e6, ground: 0x6b7f5a, light: 0xffffff, accent: "#e8e8e8" },
  "Animation & Cartoon": { sky: 0xffd27a, ground: 0x7ed957, light: 0xffffff, accent: "#ff5e8a" },
  "Digital & Futuristic": { sky: 0x050816, ground: 0x0b1030, light: 0x66ccff, accent: "#00e5ff" },
  "Artistic & Creative": { sky: 0xf2e3d5, ground: 0xd9b8a0, light: 0xfff0e0, accent: "#b5483a" },
  "Social Media & Modern Content": { sky: 0x3a1c71, ground: 0x1d1140, light: 0xff9ad5, accent: "#ffe600" },
  "Gaming Styles": { sky: 0x0d0221, ground: 0x14083a, light: 0x8cff6e, accent: "#39ff14" },
  "AI Styles": { sky: 0x0f2027, ground: 0x203a43, light: 0x9ff4ff, accent: "#7df9ff" },
  "Viral & Internet Styles": { sky: 0xff6a6a, ground: 0x3a1c1c, light: 0xffffff, accent: "#ffffff" },
  "3D & Character Styles": { sky: 0x7fd6c2, ground: 0x2e8b6a, light: 0xffffff, accent: "#ffd166" }
};
function rnd(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function mat(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o || {})); }
function box(w, h, d, c, x, y, z) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c)); m.position.set(x || 0, y || 0, z || 0); return m; }
function limb(w, h, c, x, y) { var p = new T.Group(); p.position.set(x, y, 0); p.add(box(w, h, w, c, 0, -h / 2, 0)); return p; }

function person(c, boxy) {
  var g = new T.Group();
  var body = boxy ? box(0.8, 1.1, 0.5, c) : new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 1.1, 16), mat(c));
  body.position.y = 1.35; g.add(body);
  var head = boxy ? box(0.55, 0.5, 0.5, 0xcccccc) : new T.Mesh(new T.SphereGeometry(0.3, 16, 12), mat(0xf1c27d));
  head.position.y = 2.15; g.add(head);
  var L = limb(0.22, 0.8, 0x223355, -0.17, 0.8), R = limb(0.22, 0.8, 0x223355, 0.17, 0.8);
  var aL = limb(0.18, 0.8, c, -0.55, 1.85), aR = limb(0.18, 0.8, c, 0.55, 1.85);
  g.add(L, R, aL, aR); g.userData.limbs = [L, R, aL, aR]; return g;
}
function car(c) {
  var g = new T.Group();
  g.add(box(2.6, 0.6, 1.3, c, 0, 0.65, 0)); g.add(box(1.3, 0.55, 1.1, 0x99ccee, -0.2, 1.2, 0));
  g.userData.wheels = [];
  [[-0.9, 0.7], [0.9, 0.7], [-0.9, -0.7], [0.9, -0.7]].forEach(function (p) {
    var pv = new T.Group(); pv.position.set(p[0], 0.35, p[1]);
    var w = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 0.25, 16), mat(0x111111)); w.rotation.x = Math.PI / 2;
    pv.add(w); g.add(pv); g.userData.wheels.push(pv);
  });
  return g;
}
function actor(kind, c) {
  if (kind === "car") return car(c);
  if (kind === "robot") return person(c, true);
  if (kind === "ball") { var b = new T.Group(), s = new T.Mesh(new T.SphereGeometry(0.8, 24, 16), mat(c)); s.position.y = 0.8; b.add(s); return b; }
  if (kind === "cube") { var q = new T.Group(); q.add(box(1.4, 1.4, 1.4, c, 0, 0.7, 0)); return q; }
  return person(c, false);
}
function props(sc, env) {
  var i;
  if (env === "space") {
    var pts = [];
    for (i = 0; i < 500; i++) pts.push((rnd(i) - 0.5) * 120, rnd(i + 7) * 40, -10 - rnd(i + 3) * 60);
    var geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    sc.add(new T.Points(geo, new T.PointsMaterial({ color: 0xffffff, size: 0.35 })));
    var pl = new T.Mesh(new T.SphereGeometry(6, 32, 24), mat(0x6a5acd)); pl.position.set(-12, 9, -35); sc.add(pl);
    sc.background = new T.Color(0x000008);
  } else if (env === "forest") {
    for (i = 0; i < 26; i++) {
      var x = (rnd(i) - 0.5) * 50, z = -6 - rnd(i + 50) * 28, tr = new T.Group();
      var t = new T.Mesh(new T.CylinderGeometry(0.3, 0.4, 2, 8), mat(0x6b4a2b)); t.position.y = 1;
      var l = new T.Mesh(new T.ConeGeometry(1.6, 4.5, 10), mat(0x2e7d32)); l.position.y = 4;
      tr.add(t, l); tr.position.set(x, 0, z); sc.add(tr);
    }
  } else if (env === "room") {
    sc.add(box(30, 14, 0.5, 0x8d99ae, 0, 7, -8)); sc.add(box(0.5, 14, 30, 0x7a869a, -14, 7, 0)); sc.add(box(0.5, 14, 30, 0x7a869a, 14, 7, 0));
  } else if (env === "arena") {
    for (i = 0; i < 10; i++) { var a = -1.3 + i * 0.29; sc.add(box(1.2, 8, 1.2, 0x9aa4b2, Math.sin(a) * 16, 4, -Math.cos(a) * 16)); }
  } else {
    for (i = 0; i < 28; i++) {
      var h = 4 + rnd(i + 11) * 14;
      sc.add(box(2.5 + rnd(i) * 2, h, 2.5, 0x4a5568 + Math.floor(rnd(i + 5) * 0x202020), (rnd(i + 2) - 0.5) * 60, h / 2, -8 - rnd(i + 30) * 30));
    }
  }
}
function build(s, pal) {
  var sc = new T.Scene(); sc.background = new T.Color(pal.sky); sc.fog = new T.Fog(pal.sky, 14, 50);
  sc.add(new T.HemisphereLight(0xffffff, pal.ground, 0.9));
  var d = new T.DirectionalLight(pal.light, 1.8); d.position.set(5, 10, 6); sc.add(d);
  var gr = new T.Mesh(new T.PlaneGeometry(200, 200), mat(pal.ground)); gr.rotation.x = -Math.PI / 2; sc.add(gr);
  props(sc, s.env);
  var color = /^#[0-9a-f]{6}$/i.test(s.color || "") ? s.color : pal.accent, a = actor(s.actor, color);
  sc.add(a);
  if (s.action === "crash") {
    sc.add(box(0.8, 3, 6, 0x888888, 3.5, 1.5, 0));
    var boom = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: 0xff8800, transparent: true }));
    boom.position.set(2.5, 1.2, 0); boom.visible = false; sc.add(boom); sc.userData.boom = boom;
  }
  return { sc: sc, a: a, action: s.action };
}
function animate(o, lt, t) {
  var a = o.a, u = a.userData, x = -8 + 16 * lt, k = o.action, limbs = u.limbs, sw = Math.sin(t * 9) * 0.7, boom = o.sc.userData.boom;
  a.position.set(0, 0, 0); a.rotation.set(0, 0, 0);
  if (!u.wheels) a.rotation.y = Math.PI / 2;
  if (k === "drive") { a.position.x = x; }
  else if (k === "crash") {
    if (lt < 0.6) a.position.x = -8 + (lt / 0.6) * 10.5;
    else { a.position.x = 2.5 + Math.sin(t * 40) * 0.12; a.position.y = Math.abs(Math.sin((lt - 0.6) * 12)) * 0.3; }
    boom.visible = lt >= 0.6; var e = (lt - 0.6) * 9; boom.scale.setScalar(1 + Math.max(0, e) * 2); boom.material.opacity = Math.max(0, 1 - e * 0.5);
  }
  else if (k === "jump") { a.position.x = x * 0.8; a.position.y = Math.abs(Math.sin(lt * Math.PI * 1.5)) * 3.2; if (limbs) { limbs[2].rotation.x = limbs[3].rotation.x = -2.6; } }
  else if (k === "fly") { a.position.set(x, 2.4 + Math.sin(lt * 6) * 0.5, 0); a.rotation.z = -0.25; }
  else if (k === "spin") { a.position.x = Math.sin(lt * 2) * 1.5; a.position.y = Math.abs(Math.sin(t * 3)) * 0.4; a.rotation.y = lt * Math.PI * 6; }
  else if (k === "walk") { a.position.x = x; if (limbs) { limbs[0].rotation.x = sw; limbs[1].rotation.x = -sw; limbs[2].rotation.x = -sw; limbs[3].rotation.x = sw; } }
  else { a.position.y = Math.abs(Math.sin(t * 2)) * 0.2; }
  (u.wheels || []).forEach(function (w) { w.rotation.z = -t * 12; });
}
function camera(cm, i, lt, a) {
  var ax = a.position.x, ay = a.position.y, k = i % 3;
  if (k === 0) cm.position.set(ax * 0.5, 2.8 + lt, 10.5 - lt * 2);
  else if (k === 1) { var an = 0.4 + lt * 1.3; cm.position.set(ax + Math.sin(an) * 9, 3, Math.cos(an) * 9); }
  else cm.position.set(ax - 5 + lt * 3, 1.4, 7 - lt * 2.5);
  cm.lookAt(ax, ay + 1.2, 0);
}
function wrap(ctx, text, maxW) {
  var words = text.split(" "), lines = [], cur = "";
  words.forEach(function (w) { var test = cur ? cur + " " + w : w; if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; });
  if (cur) lines.push(cur); return lines;
}
function fallback(plan) {
  var s = String(plan.script || plan.title || "").replace(/\[[^\]]*\]/g, "").split(/(?<=[.!?])\s+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4);
  var A = ["car", "person", "robot", "ball"], X = ["drive", "jump", "walk", "spin"];
  return s.map(function (t, i) { return { text: t, env: "city", actor: A[i % 4], action: X[i % 4] }; });
}

export async function makeVideo3D(plan, style, say) {
  if (!window.MediaRecorder) throw new Error("This browser cannot record video. Use desktop Chrome, Edge or Firefox.");
  say("Loading the 3D engine…");
  T = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
  var pal = PAL[style] || PAL["Cinematic & Film"];
  var shots = (Array.isArray(plan.scenes) && plan.scenes.length ? plan.scenes : fallback(plan)).slice(0, 6);
  if (!shots.length) throw new Error("The plan has no scenes. Ask the AI to make the plan again.");
  var gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(1); gl.setSize(W, H, false);
  var cam = new T.PerspectiveCamera(55, W / H, 0.1, 200);
  var built = shots.map(function (s) { return build(s, pal); });
  var cv = document.createElement("canvas"); cv.width = W; cv.height = H; var ctx = cv.getContext("2d");
  var total = shots.length * SHOT;
  var types = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  var mime = types.filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0] || "";
  var rec = new MediaRecorder(cv.captureStream(30), mime ? { mimeType: mime, videoBitsPerSecond: 6000000 } : undefined);
  var chunks = []; rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
  var stopped = new Promise(function (r) { rec.onstop = r; });
  rec.start(); say("Rendering your 3D video… keep this tab open and visible.");
  var t0 = performance.now();
  await new Promise(function (done) {
    (function frame() {
      var t = Math.min((performance.now() - t0) / 1000, total);
      var i = Math.min(shots.length - 1, Math.floor(t / SHOT)), lt = (t - i * SHOT) / SHOT, o = built[i];
      animate(o, lt, t); camera(cam, i, lt, o.a); gl.render(o.sc, cam);
      ctx.drawImage(gl.domElement, 0, 0, W, H);
      var al = Math.max(0, Math.min(1, lt / 0.12, (1 - lt) / 0.1));
      ctx.globalAlpha = al; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 12;
      ctx.font = "bold 54px Arial, sans-serif"; ctx.fillStyle = "#fff";
      var lines = wrap(ctx, String(shots[i].text || ""), W - 100);
      lines.forEach(function (l, n) { ctx.fillText(l, W / 2, H * 0.72 + n * 66); });
      if (i === 0) { ctx.globalAlpha = 1; ctx.font = "bold 40px Arial, sans-serif"; ctx.fillStyle = pal.accent; ctx.fillText(String(plan.title || "").slice(0, 40), W / 2, 90); }
      ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.fillStyle = pal.accent; ctx.fillRect(0, H - 10, W * (t / total), 10);
      if (t < total) requestAnimationFrame(frame); else done();
    })();
  });
  rec.stop(); await stopped; gl.dispose();
  var type = rec.mimeType || "video/webm", blob = new Blob(chunks, { type: type });
  return { url: URL.createObjectURL(blob), ext: type.indexOf("mp4") > -1 ? "mp4" : "webm" };
}
