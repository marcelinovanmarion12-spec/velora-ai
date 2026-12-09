module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  // Only logged-in Velora users may use the AI.
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  const chk = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + process.env.FIREBASE_API_KEY, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token })
  });
  if (!chk.ok) return res.status(401).json({ error: "Please log in again." });

  const { messages, style } = req.body || {};
  if (!Array.isArray(messages) || !messages.length || messages.length > 40) return res.status(400).json({ error: "Bad request." });

  const system =
    "You are Velora AI, an assistant that plans short videos. Read the user's messages carefully and answer what they actually say or ask. " +
    "To plan a video, ask at most three short questions in total, one per reply, about what you do not know yet (topic details, audience, length, whether it needs an avatar). " +
    "Chosen style: " + String(style || "none").slice(0, 60) + ". " +
    "When you have enough, reply with two sentences summarising the plan, then on the very last line write exactly PLAN: followed by one-line JSON like " +
    '{"title":"...","script":"...","length":15,"avatar":false,"description":"post description with hashtags"}. ' +
    "Never claim a video was made or posted. Video generation happens after the plan.";

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.CLAUDE_MODEL || "claude-haiku-5-5",
      max_tokens: 700,
      system,
      messages: messages.map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0, 2000) }))
    })
  });
  const d = await r.json();
  if (!r.ok) return res.status(502).json({ error: (d.error && d.error.message) || "AI error." });
  res.status(200).json({ text: d.content.map((c) => c.text || "").join("") });
};
