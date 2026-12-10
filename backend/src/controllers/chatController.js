import { answerBaseline } from "../services/baseline.js";
import { answerImproved } from "../services/improved.js";

export async function handleChat(req, res) {
  try {
    const rawMessage = req.body?.message ?? req.body?.question ?? "";
    const message = typeof rawMessage === "string" ? rawMessage.trim() : "";

    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }
    if (message.length > 1000) {
      return res.status(400).json({ error: "Message must be 1,000 characters or fewer." });
    }

    const mode = req.body?.mode === "baseline" ? "baseline" : "improved";
    const result =
      mode === "baseline" ? await answerBaseline(message) : await answerImproved(message);

    return res.json(result);
  } catch (err) {
    console.error("Chat controller error:", err.message);
    return res.status(500).json({
      error: "Brew Buddy is temporarily unavailable. Please try again shortly.",
    });
  }
}

