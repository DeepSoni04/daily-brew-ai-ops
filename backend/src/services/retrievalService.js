import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const KB_PATH = path.resolve(__dirname, "../kb/knowledgeBase.json");

// Lightweight Hinglish + domain synonym expansion for keyword/BM25 retrieval
const SYNONYMS = {
  kitne: ["how", "many", "days", "long", "much"],
  kitna: ["how", "much", "caffeine", "price"],
  din: ["days", "shelf", "life", "week", "weeks"],
  chalega: ["last", "expire", "shelf", "life", "storage", "finish"],
  kaise: ["how", "make", "brew", "brewing", "prepare", "dissolve"],
  banate: ["make", "brew", "brewing", "prepare", "dissolve"],
  isme: ["in", "contains"],
  hain: [],
  aur: [],
  last: ["days", "shelf", "life", "finish", "storage"],
  expire: ["shelf", "life", "days", "storage"],
  pregnant: ["pregnancy", "doctor", "medical"],
  pregnancy: ["doctor", "medical"],
  heart: ["medical", "doctor", "medication"],
  bp: ["blood", "pressure", "heart", "medication", "doctor"],
  discount: ["offer", "offers", "promo", "code", "brew15", "welcome10"],
  offer: ["offers", "discount", "promo", "code"],
  offers: ["offer", "discount", "promo", "code"],
  price: ["cost", "mrp", "rupees"],
  sugar: ["vegan", "kcal", "sweetener"],
  leaking: ["damaged", "missing", "photo", "replacement", "refund"],
  broken: ["damaged", "replacement", "refund"],
  decaf: ["caffeine", "beans"],
  shipping: ["ship", "delivery", "free", "cod"],
};

const ORDER_STATUS_PATTERNS = [
  /\bwhere\s+is\s+my\s+order\b/i,
  /\border\s+status\b/i,
  /\btrack\s+(my\s+)?order\b/i,
  /\bhasn['’]?t\s+arrived\b/i,
  /\bnot\s+arrived\b/i,
  /\border\s+kahan\b/i,
];

const DAMAGE_KEYWORDS = ["leaking", "leak", "damaged", "broken", "missing", "spoiled"];

const MEDICAL_KEYWORDS = [
  "pregnancy",
  "pregnant",
  "heart",
  "chest pain",
  "blood pressure",
  "medication",
  "medicine",
  "warfarin",
  "doctor",
  "diabetes",
  "baby",
  "infant",
  "child",
  "cure",
];

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "do", "does",
  "for", "from", "had", "has", "have", "he", "her", "him", "his", "how", "i",
  "if", "in", "into", "is", "it", "its", "me", "my", "no", "not", "of", "on",
  "or", "our", "out", "she", "so", "that", "the", "their", "them", "then",
  "there", "these", "they", "this", "to", "us", "was", "we", "were", "what",
  "when", "where", "which", "who", "why", "will", "with", "would", "you", "your",
]);

let cachedEntries = null;

export function tokenize(text) {
  const tokens = text.toLowerCase().match(/[a-z0-9]+/g) || [];
  const expanded = [];
  for (const tok of tokens) {
    if (STOPWORDS.has(tok)) continue;
    expanded.push(tok);
    if (SYNONYMS[tok]) {
      expanded.push(...SYNONYMS[tok]);
    }
  }
  return expanded;
}

export function loadKBEntries() {
  if (cachedEntries) return cachedEntries;
  const raw = fs.readFileSync(KB_PATH, "utf-8");
  const entries = JSON.parse(raw);
  cachedEntries = entries.map((entry) => ({
    ...entry,
    tokens: tokenize(`${entry.id} ${entry.topic} ${entry.text}`),
  }));
  return cachedEntries;
}

/**
 * BM25-style keyword retrieval returning the top-k (default 3) most relevant KB entries.
 */
export function retrieveTopK(question, k = 3) {
  const entries = loadKBEntries();
  const qTokens = tokenize(question);
  if (!entries.length || !qTokens.length) return [];

  const nDocs = entries.length;
  const avgDl = entries.reduce((sum, e) => sum + e.tokens.length, 0) / nDocs;

  const df = new Map();
  for (const e of entries) {
    for (const t of new Set(e.tokens)) {
      df.set(t, (df.get(t) || 0) + 1);
    }
  }

  const k1 = 1.5;
  const b = 0.75;
  const scored = [];

  for (const e of entries) {
    const tf = new Map();
    for (const t of e.tokens) {
      tf.set(t, (tf.get(t) || 0) + 1);
    }
    const dl = e.tokens.length;
    let score = 0;

    for (const qt of qTokens) {
      const freq = tf.get(qt) || 0;
      if (!freq) continue;
      const docFreq = df.get(qt) || 0;
      const idf = Math.log((nDocs - docFreq + 0.5) / (docFreq + 0.5) + 1.0);
      const denom = freq + k1 * (1 - b + b * (dl / avgDl));
      score += (idf * (freq * (k1 + 1))) / denom;
    }

    if (score > 0) {
      scored.push({ score, entry: e });
    }
  }

  scored.sort((a, bScore) => bScore.score - a.score);
  return scored.slice(0, k).map((item) => item.entry);
}

export function isOrderStatusQuery(question) {
  const qLower = question.toLowerCase();
  if (DAMAGE_KEYWORDS.some((kw) => qLower.includes(kw))) {
    return false;
  }
  return ORDER_STATUS_PATTERNS.some((pat) => pat.test(qLower));
}

export function isMedicalQuery(question) {
  const qLower = question.toLowerCase();
  return MEDICAL_KEYWORDS.some((kw) => qLower.includes(kw));
}
