import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { callLLM } from "./llmService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const KB_PATH = path.resolve(__dirname, "../kb/knowledgeBase.json");

export const BASELINE_MODEL = process.env.GEMINI_BASELINE_MODEL || "gemini-2.5-flash";

/**
 * Faithfully reproduces the naive Python baseline:
 * loads the entire knowledge base and formats every entry into text.
 */
export function loadKB() {
  const raw = fs.readFileSync(KB_PATH, "utf-8");
  const entries = JSON.parse(raw);
  return entries
    .map((e) => `- id: ${e.id}\n  topic: ${e.topic}\n  text: ${e.text}`)
    .join("\n");
}

export function buildSystemPrompt(kbText) {
  return `You are Brew Buddy, the friendly assistant for Daily Brew coffee.
Answer ONLY using the knowledge base below. If the answer is not in it, say you are not sure and offer to connect the customer to the support team.
Never give medical advice.

KNOWLEDGE BASE:
${kbText}
`;
}

/**
 * Naive baseline answer: sends the full KB in every prompt.
 */
export async function answerBaseline(question) {
  const kbText = loadKB();
  const systemPrompt = buildSystemPrompt(kbText);
  const startMs = Date.now();

  const { answerText, inputTokens, outputTokens, model } = await callLLM({
    systemPrompt,
    userPrompt: question,
    model: BASELINE_MODEL,
  });

  const latencySeconds = Number(((Date.now() - startMs) / 1000).toFixed(2));

  return {
    question,
    answer: answerText,
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    latency_s: latencySeconds,
    model,
  };
}

