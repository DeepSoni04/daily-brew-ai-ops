import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config({ override: true });

let clientInstance = null;

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in backend/.env");
  }
  if (!clientInstance) {
    clientInstance = new GoogleGenAI({ apiKey });
  }
  return clientInstance;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Calls Gemini via the official @google/genai SDK with retry/backoff for rate limits.
 * Returns actual provider token counts (never fabricated).
 */
export async function callLLM({ systemPrompt, userPrompt, model = "gemini-2.5-flash" }) {
  const ai = getClient();
  let lastError = null;

  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.2,
          maxOutputTokens: 512,
        },
      });

      const answerText = (response.text || "").trim();
      const usage = response.usageMetadata || {};
      const inputTokens = Number(usage.promptTokenCount ?? 0);
      const outputTokens = Number(usage.candidatesTokenCount ?? 0);

      return {
        answerText,
        inputTokens,
        outputTokens,
        model,
      };
    } catch (err) {
      lastError = err;
      const status = err?.status || err?.code || err?.cause?.code;
      const isRetryable =
        status === 429 ||
        status === 503 ||
        status === "ECONNRESET" ||
        status === "UND_ERR_CONNECT_TIMEOUT" ||
        err?.message === "fetch failed";
      if (isRetryable && attempt < 5) {
        // Don't sleep for hours if daily quota is exhausted
        if (status === 429 && String(err?.message || "").includes("PerDay")) {
          throw err;
        }
        const waitMs = status === 429 ? 15000 * (attempt + 1) : 3000 * (attempt + 1);
        await sleep(waitMs);
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

