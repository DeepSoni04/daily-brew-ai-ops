import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { answerBaseline, buildSystemPrompt, loadKB } from "../src/services/baseline.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test("knowledgeBase.json contains 5 seed entries plus >=10 additional entries", () => {
  const kbPath = path.resolve(__dirname, "../src/kb/knowledgeBase.json");
  const entries = JSON.parse(fs.readFileSync(kbPath, "utf-8"));
  assert.ok(entries.length >= 15, `Expected >=15 KB entries, got ${entries.length}`);

  const ids = new Set(entries.map((e) => e.id));
  for (const requiredId of ["kb-001", "kb-002", "kb-003", "kb-004", "kb-005"]) {
    assert.ok(ids.has(requiredId), `Missing ${requiredId}`);
  }
});

test("loadKB and buildSystemPrompt include the entire knowledge base", () => {
  const kbText = loadKB();
  assert.ok(kbText.includes("kb-001"));
  assert.ok(kbText.includes("kb-017"));
  const prompt = buildSystemPrompt(kbText);
  assert.ok(prompt.includes("Brew Buddy"));
  assert.ok(prompt.includes("KNOWLEDGE BASE:"));
});

test("baseline.js calls Gemini API via @google/genai and returns real token counts", async () => {
  const result = await answerBaseline("How do I make cold brew at home?");
  assert.ok(result.answer.length > 10);
  assert.ok(result.input_tokens > 0, "Expected real non-zero input_tokens");
  assert.ok(result.output_tokens > 0, "Expected real non-zero output_tokens");
  assert.ok(result.latency_s >= 0);
});

