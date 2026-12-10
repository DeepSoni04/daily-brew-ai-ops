import test from "node:test";
import assert from "node:assert/strict";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import Order from "../src/models/Order.js";
import Ticket from "../src/models/Ticket.js";

dotenv.config({ override: true });

test("Order schema validates required fields, enums, and indexes", () => {
  const valid = new Order({
    order_id: "DB10231",
    customer_phone: "9876500011",
    customer_name: "Asha R",
    created_at: new Date("2026-11-20T10:12:00Z"),
    status: "shipped",
    courier: "Delhivery",
    awb: "DL883201",
    pincode: "560034",
    items: "Cold Brew 6-pack x1",
    total: 540,
  });
  assert.equal(valid.validateSync(), undefined);

  const invalidStatus = new Order({
    order_id: "DB99999",
    customer_phone: "9876500011",
    customer_name: "Asha R",
    created_at: new Date(),
    status: "cancelled",
    pincode: "560034",
    items: "Cold Brew 6-pack x1",
    total: 540,
  });
  assert.ok(invalidStatus.validateSync());

  const indexes = Order.schema.indexes();
  assert.ok(indexes.some(([fields]) => fields.customer_phone === 1 && fields.created_at === -1));
  assert.ok(indexes.some(([fields, opts]) => fields.awb === 1 && opts.unique === true));
  assert.ok(indexes.some(([fields]) => fields.status === 1 && fields.created_at === 1));
});

test("Ticket schema validates required fields, enums, and indexes", () => {
  const valid = new Ticket({
    ticket_id: "T501",
    customer_phone: "9876500011",
    created_at: new Date("2026-11-26T11:00:00Z"),
    channel: "whatsapp",
    message: "where is my order??",
    status: "open",
  });
  assert.equal(valid.validateSync(), undefined);

  const indexes = Ticket.schema.indexes();
  assert.ok(indexes.some(([fields]) => fields.status === 1 && fields.created_at === -1));
  assert.ok(indexes.some(([fields]) => fields.customer_phone === 1 && fields.status === 1));
});

test("MongoDB Atlas connects and syncs Order & Ticket indexes", async () => {
  await connectDB();
  try {
    await Order.syncIndexes();
    await Ticket.syncIndexes();
    assert.equal(mongoose.connection.readyState, 1);
  } finally {
    await mongoose.disconnect();
  }
});

