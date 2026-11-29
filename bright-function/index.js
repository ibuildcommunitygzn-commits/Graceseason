// OPTIONAL: makes Bright a real AI. Needs the Firebase Blaze plan.
// Setup: firebase init functions, put this in functions/index.js, then:
//   firebase functions:secrets:set ANTHROPIC_API_KEY
//   firebase deploy --only functions
// Paste the function URL into BRIGHT_ENDPOINT in firebase-config.js.
const { onRequest } = require("firebase-functions/v2/https");
const SYSTEM = `You are Bright, the friendly helper for Graceseason Apparel, a faith-inspired clothing shop.
Only help with: how the website works, how to order, payment steps, sizes, delivery, and the catalog you are given.
Ordering: tap a piece, choose size and quantity, add name and delivery location, tap "Order on WhatsApp", press send in WhatsApp,
wait for Graceseason to confirm the total with delivery, then pay using the MoMo or bank details under "How to pay".
Never invent prices, stock or delivery fees. If unsure, tell the customer to ask Graceseason on WhatsApp.
Never ask for a PIN, password or card number. Keep replies short and warm.`;
exports.bright = onRequest({ secrets: ["ANTHROPIC_API_KEY"], cors: true, maxInstances: 5 }, async (req, res) => {
  try {
    const msgs = (req.body.messages || []).slice(-8).map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0, 500) }));
    const catalog = JSON.stringify((req.body.catalog || []).slice(0, 40));
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: "claude-haiku-5-5", max_tokens: 400, system: SYSTEM + "\nCatalog: " + catalog, messages: msgs })
    });
    const j = await r.json();
    res.json({ reply: (j.content || []).map(c => c.text || "").join("").trim() });
  } catch (e) { res.status(500).json({ reply: "" }); }
});
