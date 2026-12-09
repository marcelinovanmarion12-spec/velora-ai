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

  const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  const body = {
    model,
    max_completion_tokens: 2000,
    temperature: 0.7,
    messages: [{ role: "system", content: system }].concat(
      messages.map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0, 2000) }))
    )
  };
  if (model.indexOf("gpt-oss") !== -1) body.reasoning_effort = "low";

  const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.GROQ_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const d = await r.json();
  if (r.status === 429) return res.status(429).json({ error: "The AI limit is reached for now. Try again in a minute." });
  if (!r.ok) return res.status(502).json({ error: (d.error && d.error.message) || "AI error." });
  const text = d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
  if (!text) return res.status(502).json({ error: "The AI sent an empty answer. Please try again." });
  res.status(200).json({ text });
};
