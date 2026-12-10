import test from "node:test";
import assert from "node:assert/strict";
import dotenv from "dotenv";
import mongoose from "mongoose";
import app from "../src/app.js";
import { connectDB } from "../src/config/db.js";
import { generateSuggestedReply, isDelayedShipment } from "../src/services/supportService.js";

dotenv.config({ override: true });

test("generateSuggestedReply handles all 4 statuses and missing orders", () => {
  const packed = generateSuggestedReply({ order_id: "DB1", status: "packed", customer_name: "Asha" });
  assert.ok(packed.toLowerCase().includes("packed"));

  const shipped = generateSuggestedReply({
    order_id: "DB2",
    status: "shipped",
    courier: "Delhivery",
    awb: "DL123",
    created_at: new Date(),
    customer_name: "Asha",
  });
  assert.ok(shipped.includes("Delhivery") && shipped.includes("DL123"));

  const delivered = generateSuggestedReply({
    order_id: "DB3",
    status: "delivered",
    courier: "BlueDart",
    awb: "BD456",
    customer_name: "Rohit",
  });
  assert.ok(delivered.toLowerCase().includes("delivered"));

  const returned = generateSuggestedReply({
    order_id: "DB4",
    status: "returned",
    awb: "DL789",
    customer_name: "Meera",
  });
  assert.ok(returned.toLowerCase().includes("refund"));

  const missing = generateSuggestedReply(null, "Guest");
  assert.ok(missing.toLowerCase().includes("order id"));
});

test("isDelayedShipment detects shipped > 7 days ago accurately", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  assert.equal(isDelayedShipment({ status: "shipped", created_at: "2026-12-01T10:00:00Z" }, now), true);
  assert.equal(isDelayedShipment({ status: "shipped", created_at: "2026-12-08T10:00:00Z" }, now), false);
  assert.equal(isDelayedShipment({ status: "delivered", created_at: "2026-11-20T10:00:00Z" }, now), false);
});

test("Support API endpoints (/api/orders/* and /api/tickets/*) work against seeded MongoDB Atlas", async () => {
  await connectDB();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Empty search -> 400
    const badSearch = await fetch(`${baseUrl}/api/orders/search?q=`);
    assert.equal(badSearch.status, 400);

    // 2. Search by phone (Asha R - 9876500011) -> newest first + repeat ticket flag
    const phoneRes = await fetch(`${baseUrl}/api/orders/search?q=9876500011`);
    assert.equal(phoneRes.status, 200);
    const phoneBody = await phoneRes.json();
    assert.ok(phoneBody.orders.length >= 2);
    assert.equal(phoneBody.repeat_ticket_flag, true);
    assert.ok(new Date(phoneBody.orders[0].created_at) >= new Date(phoneBody.orders[1].created_at));

    // 3. Search by order_id and AWB
    const oidRes = await fetch(`${baseUrl}/api/orders/search?q=DB10232`);
    assert.equal(oidRes.status, 200);
    const oidBody = await oidRes.json();
    assert.ok(oidBody.orders.some((o) => o.order_id === "DB10232"));

    const awbRes = await fetch(`${baseUrl}/api/orders/search?q=DL883355`);
    assert.equal(awbRes.status, 200);
    const awbBody = await awbRes.json();
    assert.equal(awbBody.orders[0].customer_phone, "9876500033");

    // 4. Delayed orders
    const delayedRes = await fetch(`${baseUrl}/api/orders/delayed`);
    assert.equal(delayedRes.status, 200);
    const delayedBody = await delayedRes.json();
    assert.ok(delayedBody.count > 0);
    assert.equal(delayedBody.orders[0].status, "shipped");

    // 5. Open tickets + flags + single ticket suggestion
    const openRes = await fetch(`${baseUrl}/api/tickets/open`);
    assert.equal(openRes.status, 200);
    const openBody = await openRes.json();
    assert.ok(openBody.count > 0);
    assert.ok(openBody.tickets[0].suggested_reply.length > 10);

    const flagsRes = await fetch(`${baseUrl}/api/tickets/flags`);
    assert.equal(flagsRes.status, 200);
    const flagsBody = await flagsRes.json();
    assert.equal(flagsBody.stats.total_orders, 1000);
    assert.ok(flagsBody.stats.delayed_shipments > 0);
    assert.ok(flagsBody.stats.repeat_ticket_customers >= 1);

    const sugRes = await fetch(`${baseUrl}/api/tickets/T501/suggestion`);
    assert.equal(sugRes.status, 200);
    const sugBody = await sugRes.json();
    assert.equal(sugBody.ticket.ticket_id, "T501");

    const notFound = await fetch(`${baseUrl}/api/tickets/NOT_REAL/suggestion`);
    assert.equal(notFound.status, 404);
  } finally {
    server.close();
    await mongoose.disconnect();
  }
});

