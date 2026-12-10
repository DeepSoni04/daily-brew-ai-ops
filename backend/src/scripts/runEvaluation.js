import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { answerBaseline, BASELINE_MODEL } from "../services/baseline.js";
import { answerImproved } from "../services/improved.js";

dotenv.config({ override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const EVAL_DIR = path.resolve(__dirname, "../eval");

const USD_TO_INR = 85;

// Published Gemini API standard pricing (USD per 1M tokens)
const PRICING_USD_PER_M = {
  "gemini-2.5-flash": { in: 0.30, out: 2.50 },
  "gemini-2.5-flash-lite": { in: 0.10, out: 0.40 },
  "skip-llm": { in: 0, out: 0 },
};

function calcCostInr(inputTokens, outputTokens, model) {
  const rates = PRICING_USD_PER_M[model] || PRICING_USD_PER_M["gemini-2.5-flash"];
  const usd =
    (inputTokens / 1_000_000) * rates.in + (outputTokens / 1_000_000) * rates.out;
  return usd * USD_TO_INR;
}

function scoreAnswer(answerText, expectedSpec) {
  const lower = answerText.toLowerCase();
  const matched = expectedSpec.mustContainAny.some((kw) =>
    lower.includes(kw.toLowerCase())
  );
  return matched;
}

function summarize(results, questions, defaultModel) {
  const n = results.length;
  const avgIn = results.reduce((s, r) => s + r.input_tokens, 0) / n;
  const avgOut = results.reduce((s, r) => s + r.output_tokens, 0) / n;
  const avgLat = results.reduce((s, r) => s + r.latency_s, 0) / n;
  const totalCostInr = results.reduce(
    (s, r) => s + calcCostInr(r.input_tokens, r.output_tokens, r.model || defaultModel),
    0
  );
  const estCostPer1k = (totalCostInr / n) * 1000;
  const goodCount = results.filter((r, i) => scoreAnswer(r.answer, questions[i])).length;

  return {
    avg_input_tokens: Number(avgIn.toFixed(1)),
    avg_output_tokens: Number(avgOut.toFixed(1)),
    est_cost_per_1000_inr: Number(estCostPer1k.toFixed(2)),
    avg_latency_s: Number(avgLat.toFixed(2)),
    good_answers: goodCount,
    total_questions: n,
  };
}

async function main() {
  const questions = JSON.parse(
    fs.readFileSync(path.join(EVAL_DIR, "questions.json"), "utf-8")
  );

  const baselinePath = path.join(EVAL_DIR, "results_baseline.json");
  let baselineResults;
  if (fs.existsSync(baselinePath) && !process.argv.includes("--fresh")) {
    baselineResults = JSON.parse(fs.readFileSync(baselinePath, "utf-8"));
    console.log(`Loaded existing ${baselineResults.length} baseline results from results_baseline.json`);
  } else {
    console.log(`Running baseline on ${questions.length} questions...`);
    baselineResults = [];
    for (const item of questions) {
      const res = await answerBaseline(item.question);
      baselineResults.push({ id: item.id, category: item.category, ...res });
      console.log(`  [baseline ${item.id}/${questions.length}] in:${res.input_tokens} out:${res.output_tokens} (${res.latency_s}s)`);
    }
    fs.writeFileSync(baselinePath, JSON.stringify(baselineResults, null, 2));
  }

  console.log(`Running improved on ${questions.length} questions...`);
  const improvedResults = [];
  for (const item of questions) {
    const res = await answerImproved(item.question);
    improvedResults.push({ id: item.id, category: item.category, ...res });
    console.log(`  [improved ${item.id}/${questions.length}] (${res.route}) in:${res.input_tokens} out:${res.output_tokens} (${res.latency_s}s)`);
    if (res.route !== "skip-llm") {
      await new Promise((r) => setTimeout(r, 1500));
    }
  }

  fs.writeFileSync(
    path.join(EVAL_DIR, "results_improved.json"),
    JSON.stringify(improvedResults, null, 2)
  );

  const baselineSummary = summarize(baselineResults, questions, BASELINE_MODEL);
  const improvedSummary = summarize(improvedResults, questions, "gemini-2.5-flash-lite");

  const report = {
    generated_at: new Date().toISOString(),
    pricing_assumptions: {
      usd_to_inr: USD_TO_INR,
      rates_usd_per_1m_tokens: PRICING_USD_PER_M,
      note: "Uses actual usageMetadata token counts from @google/genai; excludes network jitter outside Gemini API.",
    },
    baseline: baselineSummary,
    improved: improvedSummary,
  };

  fs.writeFileSync(
    path.join(EVAL_DIR, "evaluation_report.json"),
    JSON.stringify(report, null, 2)
  );

  console.log("\n=== Evaluation Report ===");
  console.table([
    { version: "Baseline", ...baselineSummary },
    { version: "Improved", ...improvedSummary },
  ]);
}

main().catch((err) => {
  console.error("Evaluation failed:", err);
  process.exit(1);
});

