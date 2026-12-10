import { useState } from "react";

const SAMPLE_PROMPTS = [
  "How do I make cold brew at home?",
  "cold brew kitne din chalega?",
  "Where is my order?",
  "Is it okay to drink coffee during pregnancy?",
  "Do you have any discount codes?",
];

export default function BrewBuddyPage() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I'm Brew Buddy, your Daily Brew coffee assistant. Ask me about brewing, storage, caffeine, offers, or your order!",
      meta: null,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(textToSend) {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError("");
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Backend API is not reachable. Make sure `npm start` is running in backend/.");
      }
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to get response from Brew Buddy.");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.answer,
          meta: `${data.route} · in:${data.input_tokens} out:${data.output_tokens} · ${data.latency_s}s`,
        },
      ]);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <section className="card chat-wrap">
      <h1 style={{ marginBottom: 4 }}>Brew Buddy AI Assistant</h1>
      <p className="muted" style={{ marginTop: 0, marginBottom: 14 }}>
        Powered by keyword KB retrieval, order-status fast-path, and Gemini API.
      </p>

      <div className="chip-row">
        {SAMPLE_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            className="chip"
            onClick={() => sendMessage(q)}
            disabled={loading}
          >
            {q}
          </button>
        ))}
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="chat-box">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`bubble ${m.role === "user" ? "bubble-user" : "bubble-assistant"}`}
          >
            <div>{m.text}</div>
            {m.meta && <div className="bubble-meta">{m.meta}</div>}
          </div>
        ))}
        {loading && (
          <div className="bubble bubble-assistant">
            <span className="muted">Brew Buddy is typing…</span>
          </div>
        )}
      </div>

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          className="input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about cold brew, storage, caffeine, or your order…"
          disabled={loading}
        />
        <button className="btn" type="submit" disabled={loading || !input.trim()}>
          {loading ? "Sending…" : "Send"}
        </button>
      </form>
    </section>
  );
}

