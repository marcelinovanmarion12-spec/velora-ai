var W = 720, H = 1280, SCENE = 3.5;
var THEMES = {
  "Cinematic & Film": { bg: ["#0b0b10", "#2a1f1a"], fg: "#f4e9d8", accent: "#d9a441", font: "Georgia, serif", bars: true },
  "Realistic & Photography": { bg: ["#1b2430", "#3b4a5c"], fg: "#ffffff", accent: "#9fd3c7", font: "Helvetica, Arial, sans-serif" },
  "Animation & Cartoon": { bg: ["#ffb347", "#ff5e8a"], fg: "#ffffff", accent: "#fff176", font: "'Comic Sans MS','Trebuchet MS',sans-serif" },
  "Digital & Futuristic": { bg: ["#050816", "#1b0b3a"], fg: "#e6f7ff", accent: "#00e5ff", font: "'Courier New',monospace" },
  "Artistic & Creative": { bg: ["#f2e3d5", "#d9b8a0"], fg: "#2b1d1a", accent: "#b5483a", font: "Georgia, serif" },
  "Social Media & Modern Content": { bg: ["#7b2ff7", "#f107a3"], fg: "#ffffff", accent: "#ffe600", font: "'Arial Black',Impact,sans-serif" },
  "Gaming Styles": { bg: ["#0d0221", "#1a0b4b"], fg: "#ffffff", accent: "#39ff14", font: "Impact,'Arial Black',sans-serif" },
  "AI Styles": { bg: ["#0f2027", "#2c5364"], fg: "#eaffff", accent: "#7df9ff", font: "'Trebuchet MS',sans-serif" },
  "Viral & Internet Styles": { bg: ["#ff0844", "#ffb199"], fg: "#ffffff", accent: "#ffffff", font: "Impact,'Arial Black',sans-serif" },
  "3D & Character Styles": { bg: ["#43cea2", "#185a9d"], fg: "#ffffff", accent: "#ffd166", font: "'Trebuchet MS',sans-serif" }
};

function loadImg(src, ms) {
  return new Promise(function (res) {
    var im = new Image(), done = false;
    function end(v) { if (!done) { done = true; clearTimeout(tm); res(v); } }
    var tm = setTimeout(function () { end(null); }, ms);
    im.crossOrigin = "anonymous";
    im.onload = function () { end(im); };
    im.onerror = function () { end(null); };
    im.src = src;
  });
}
function wrap(ctx, text, maxW) {
  var words = text.split(" "), lines = [], cur = "";
  words.forEach(function (w) {
    var test = cur ? cur + " " + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  });
  if (cur) lines.push(cur);
  return lines;
}
function makeScenes(plan) {
  var s = String(plan.script || "").split(/(?<=[.!?])\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
  if (s.length < 2) s = String(plan.script || plan.title || "").split(/,\s+/).filter(Boolean);
  s = s.slice(0, 5);
  return [{ text: plan.title || "Velora AI", title: true }].concat(s.map(function (t) { return { text: t }; }), [{ text: "Made with Velora AI", title: true }]);
}

function draw(ctx, t, scenes, th, imgs, total) {
  var i = Math.min(scenes.length - 1, Math.floor(t / SCENE)), lt = (t - i * SCENE) / SCENE;
  var g = ctx.createLinearGradient(0, 0, W * (0.5 + 0.5 * Math.sin(t * 0.4)), H);
  g.addColorStop(0, th.bg[0]); g.addColorStop(1, th.bg[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  var img = imgs[i];
  if (img) {
    var iw = W * (1.08 + 0.14 * lt), ih = iw * img.height / img.width;
    if (ih < H * 1.08) { ih = H * 1.08; iw = ih * img.width / img.height; }
    ctx.drawImage(img, (W - iw) / 2 - lt * 24, (H - ih) / 2, iw, ih);
    ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = th.accent; ctx.globalAlpha = 0.16;
    for (var k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(W * (0.5 + 0.4 * Math.sin(t * 0.5 + k * 2)), H * (0.5 + 0.35 * Math.cos(t * 0.35 + k * 1.7)), 220 + k * 60, 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  var a = Math.min(1, lt / 0.15, (1 - lt) / 0.1);
  var text = scenes[i].text, size = scenes[i].title ? 72 : (text.length < 60 ? 60 : 46);
  ctx.font = "bold " + size + "px " + th.font;
  var lines = wrap(ctx, text, W - 120), lh = size * 1.25, y = H / 2 - (lines.length * lh) / 2 + (1 - a) * 40;
  ctx.globalAlpha = Math.max(0, a); ctx.textAlign = "center"; ctx.textBaseline = "top";
  ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 14; ctx.fillStyle = th.fg;
  lines.forEach(function (l, n) { ctx.fillText(l, W / 2, y + n * lh); });
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  if (th.bars) { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, 150); ctx.fillRect(0, H - 150, W, 150); }
  ctx.fillStyle = th.accent; ctx.fillRect(0, H - 10, W * Math.min(1, t / total), 10);
}

export async function makeVideo(plan, style, say) {
  if (!window.MediaRecorder) throw new Error("This browser cannot record video. Use desktop Chrome, Edge or Firefox.");
  var th = THEMES[style] || THEMES["Cinematic & Film"], scenes = makeScenes(plan), imgs = [];
  for (var i = 1; i < scenes.length - 1 && i <= 4; i++) {
    say("Drawing picture " + i + " of " + Math.min(4, scenes.length - 2) + "…");
    var p = encodeURIComponent(style + ", " + scenes[i].text + ", vertical, cinematic, no text");
    imgs[i] = await loadImg("https://image.pollinations.ai/prompt/" + p + "?width=720&height=1280&nologo=true&seed=" + (Date.now() % 100000 + i), 15000);
  }
  var canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  var ctx = canvas.getContext("2d"), total = scenes.length * SCENE;
  var types = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  var mime = types.filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0] || "";
  var rec = new MediaRecorder(canvas.captureStream(30), mime ? { mimeType: mime, videoBitsPerSecond: 5000000 } : undefined);
  var chunks = [];
  rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
  var stopped = new Promise(function (r) { rec.onstop = r; });
  rec.start(); say("Recording your video… keep this tab open and visible.");
  var t0 = performance.now();
  await new Promise(function (done) {
    (function frame() {
      var t = (performance.now() - t0) / 1000;
      draw(ctx, Math.min(t, total), scenes, th, imgs, total);
      if (t < total) requestAnimationFrame(frame); else done();
    })();
  });
  rec.stop(); await stopped;
  var type = rec.mimeType || "video/webm", blob = new Blob(chunks, { type: type });
  return { url: URL.createObjectURL(blob), ext: type.indexOf("mp4") > -1 ? "mp4" : "webm" };
}
