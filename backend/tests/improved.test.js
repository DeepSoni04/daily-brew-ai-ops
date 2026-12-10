import test from "node:test";
import assert from "node:assert/strict";
import app from "../src/app.js";
import {
  isMedicalQuery,
  isOrderStatusQuery,
  retrieveTopK,
} from "../src/services/retrievalService.js";

test("retrieveTopK returns <=3 relevant entries for English, Hinglish, and medical queries", () => {
  const coldBrew = retrieveTopK("How do I make cold brew at home?", 3);
  assert.ok(coldBrew.length <= 3);
  assert.ok(coldBrew.some((e) => e.id === "kb-002"));

  const hinglish = retrieveTopK("cold brew kitne din chalega?", 3);
  assert.ok(hinglish.some((e) => e.id === "kb-001" || e.id === "kb-008"));

  const hinglish2 = retrieveTopK("instant coffee kaise banate hain aur isme kitna caffeine hota hai?", 3);
  assert.ok(hinglish2.some((e) => e.id === "kb-006"));
  assert.ok(hinglish2.some((e) => e.id === "kb-005"));

  const offTopic = retrieveTopK("Who won the IPL?", 3);
  assert.equal(offTopic.length, 0);
});

test("isOrderStatusQuery & isMedicalQuery detect intents accurately", () => {
  assert.equal(isOrderStatusQuery("Where is my order? I placed it 4 days ago."), true);
  assert.equal(isOrderStatusQuery("My bottle arrived leaking, what should I do?"), false);
  assert.equal(isMedicalQuery("Is it okay to drink coffee during pregnancy?"), true);
  assert.equal(isMedicalQuery("How much caffeine is in cold brew?"), false);
});

test("POST /api/chat validates empty input, skips LLM for order status, and calls Gemini for KB query", async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Validation check
    const badRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "   " }),
    });
    assert.equal(badRes.status, 400);

    // 2. Order-status skip-LLM check (0 tokens)
    const skipRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Where is my order?" }),
    });
    assert.equal(skipRes.status, 200);
    const skipBody = await skipRes.json();
    assert.equal(skipBody.route, "skip-llm");
    assert.equal(skipBody.input_tokens, 0);
    assert.equal(skipBody.output_tokens, 0);

    // 3. Live Gemini KB query
    const liveRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "How do I make cold brew at home?" }),
    });
    assert.equal(liveRes.status, 200);
    const liveBody = await liveRes.json();
    assert.ok(liveBody.answer.length > 10);
    assert.ok(liveBody.input_tokens > 0);
    assert.ok(liveBody.retrieved_ids.includes("kb-002"));
  } finally {
    server.close();
  }
});

