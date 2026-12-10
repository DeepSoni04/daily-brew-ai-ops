# AI Notes — Mistakes Caught & Human Decisions

I used AI selectively for targeted tasks—such as generating the 1,000-row reproducible seed script, scaffolding retrieval/evaluation boilerplate, and speeding up repetitive React/CSS layout—while reviewing, testing, and fixing edge cases directly.

## 3 Places Where the AI Got Something Wrong or Sub-Optimal (and How I Caught & Fixed It)

1. **Stopwords Caused Off-Topic Queries to Match KB Entries (`retrievalService.js`)**
   - **What happened:** On `"Who won the IPL?"`, `retrieveTopK()` returned 3 KB entries instead of 0 because `"the"` was tokenized and matched words in the knowledge base.
   - **How I caught & fixed it:** Caught via the assertion in `backend/tests/improved.test.js` (`3 !== 0`). Added a `STOPWORDS` set in `tokenize()` so common filler words are ignored before BM25 scoring.

2. **Hinglish Query Missed `kb-006` Due to Vocabulary Mismatch (`retrievalService.js`)**
   - **What happened:** `"instant coffee kaise banate hain..."` retrieved caffeine/product entries instead of `kb-006` (brewing instructions), because `kb-006` says `"dissolve"` rather than `"make"` or `"brew"`.
   - **How I caught & fixed it:** Caught when `improved.test.js` failed `hinglish2.some(e => e.id === "kb-006")`. Expanded `SYNONYMS` for `"kaise"` and `"banate"` to include `"dissolve"` and `"brewing"`.

3. **Free-Tier `429 PerDay` Quota Crashed Evaluation Runner (`llmService.js` / `improved.js`)**
   - **What happened:** `gemini-2.5-flash-lite` hit its 20 requests/day free-tier limit mid-evaluation, and the retry loop slept repeatedly on a daily quota error before crashing.
   - **How I caught & fixed it:** Observed the `RESOURCE_EXHAUSTED` (`PerDay`) error in `npm run eval`. Updated `llmService.js` to fail fast on `PerDay` 429s and added automatic fallback to `gemini-2.5-flash` in `improved.js`, allowing all 15 evaluation questions to complete cleanly.

---

## 1 Decision Made Against the AI's Suggestion (and Why)

- **Used Node's Built-In `node --test` + Plain CSS Instead of Adding Jest, Tailwind, and Extra Libraries**
  - **AI's initial direction:** Suggested setting up external test runners (Jest/Supertest) and utility CSS frameworks.
  - **My decision & why:** I kept the backend on Node's built-in `node --test` + native `fetch`, and the frontend on clean custom CSS variables. This keeps `package.json` minimal, avoids configuration overhead, and makes the codebase easy to read and explain in a live technical interview.

