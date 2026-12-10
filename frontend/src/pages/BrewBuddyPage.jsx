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
    <section className="max-w-3xl mx-auto bg-white border border-[#e5dacd] rounded-2xl p-4 sm:p-6 shadow-sm">
      <h1 className="text-xl sm:text-2xl font-bold text-[#221712] mb-1">
        Brew Buddy AI Assistant
      </h1>
      <p className="text-xs sm:text-sm text-[#6e6056] mb-4">
        Powered by keyword KB retrieval, order-status fast-path, and Gemini API.
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        {SAMPLE_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            disabled={loading}
            className="text-left text-xs sm:text-sm bg-[#efe6da] hover:bg-[#e5d7c4] text-[#3a2114] border border-[#dfd1bf] rounded-full px-3 py-1.5 transition cursor-pointer disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 px-3.5 py-2.5 text-sm">
          {error}
        </div>
      )}

      <div className="h-[55vh] sm:h-[420px] overflow-y-auto rounded-xl border border-[#e5dacd] bg-[#fcfaf7] p-3 sm:p-4 flex flex-col gap-3 mb-3">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`max-w-[90%] sm:max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap break-words ${
              m.role === "user"
                ? "self-end bg-[#3a2114] text-white rounded-br-sm"
                : "self-start bg-white border border-[#e5dacd] text-[#221712] rounded-bl-sm shadow-2xs"
            }`}
          >
            <div>{m.text}</div>
            {m.meta && (
              <div className="mt-1.5 text-[11px] text-[#6e6056] border-t border-[#f0e8de] pt-1">
                {m.meta}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="self-start bg-white border border-[#e5dacd] rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-sm text-[#6e6056]">
            Brew Buddy is typing…
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about cold brew, storage, caffeine, or your order…"
          disabled={loading}
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#d8cbb9] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#d99b4e]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#3a2114] hover:bg-[#4e2d1c] text-white text-sm font-semibold transition cursor-pointer disabled:opacity-50"
        >
          {loading ? "Sending…" : "Send"}
        </button>
      </form>
    </section>
  );
}
