const FAL = "https://queue.fal.run/";

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const token = (req.headers.authorization || "").replace("Bearer ", "");
  const chk = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + process.env.FIREBASE_API_KEY, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token })
  });
  if (!chk.ok) return res.status(401).json({ error: "Please log in again." });
  const user = ((await chk.json()).users || [])[0] || {};
  const allowed = (process.env.ALLOWED_EMAILS || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  if (allowed.length && allowed.indexOf((user.email || "").toLowerCase()) === -1)
    return res.status(403).json({ error: "Video creation is not open for this account yet." });

  const H = { Authorization: "Key " + process.env.FAL_KEY, "Content-Type": "application/json" };
  const { action, plan, style, job } = req.body || {};

  if (action === "start") {
    if (!plan || !plan.script) return res.status(400).json({ error: "No plan yet." });
    const prompt =
      String(style || "Cinematic").slice(0, 60) + " style. " + String(plan.script).slice(0, 1200) + " " +
      (plan.avatar ? "Featuring a realistic human presenter. " : "") +
      "Vertical video, high quality, sharp detail, smooth natural motion, cinematic lighting, no text, no watermark, no distorted faces or hands.";
    let extra = {};
    try { extra = JSON.parse(process.env.FAL_EXTRA || "{}"); } catch (e) {}
    const r = await fetch(FAL + (process.env.FAL_MODEL || "alibaba/wan-3.0/text-to-video"), {
      method: "POST", headers: H, body: JSON.stringify(Object.assign({ prompt, aspect_ratio: "9:16" }, extra))
    });
    const d = await r.json();
    if (!r.ok) return res.status(502).json({ error: "fal: " + JSON.stringify(d.detail || d).slice(0, 300) });
    return res.status(200).json({ status_url: d.status_url, response_url: d.response_url });
  }

  if (action === "status") {
    if (!job || !String(job.status_url).startsWith(FAL) || !String(job.response_url).startsWith(FAL))
      return res.status(400).json({ error: "Bad job." });
    const s = await (await fetch(job.status_url, { headers: H })).json();
    if (s.status !== "COMPLETED") return res.status(200).json({ status: "working" });
    const r = await fetch(job.response_url, { headers: H });
    const body = await r.json();
    if (!r.ok) return res.status(200).json({ status: "failed", error: JSON.stringify(body.detail || body).slice(0, 300) });
    const url = (body.video && body.video.url) || ((JSON.stringify(body).match(/https:[^"]+\.mp4[^"]*/) || [])[0]);
    if (!url) return res.status(200).json({ status: "failed", error: "No video in the answer." });
    return res.status(200).json({ status: "done", url });
  }
  res.status(400).json({ error: "Unknown action." });
};
