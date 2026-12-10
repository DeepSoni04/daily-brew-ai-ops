import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Order from "../models/Order.js";
import Ticket from "../models/Ticket.js";

dotenv.config({ override: true });

// Reproducible PRNG (Mulberry32)
function createRng(seed = 42) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEED_ORDERS = [
  {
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
  },
  {
    order_id: "DB10232",
    customer_phone: "9876500022",
    customer_name: "Rohit K",
    created_at: new Date("2026-11-21T14:40:00Z"),
    status: "delivered",
    courier: "BlueDart",
    awb: "BD772110",
    pincode: "400050",
    items: "Beans 250g x2",
    total: 798,
  },
  {
    order_id: "DB10233",
    customer_phone: "9876500011",
    customer_name: "Asha R",
    created_at: new Date("2026-11-25T09:05:00Z"),
    status: "packed",
    courier: "",
    awb: "",
    pincode: "560034",
    items: "Instant Coffee x3",
    total: 747,
  },
  {
    order_id: "DB10234",
    customer_phone: "9876500033",
    customer_name: "Meera S",
    created_at: new Date("2026-11-18T18:22:00Z"),
    status: "returned",
    courier: "Delhivery",
    awb: "DL883355",
    pincode: "110017",
    items: "Cold Brew 6-pack x1",
    total: 540,
  },
];

const SEED_TICKETS = [
  {
    ticket_id: "T501",
    customer_phone: "9876500011",
    created_at: new Date("2026-11-26T11:00:00Z"),
    channel: "whatsapp",
    message: "where is my order??",
    status: "open",
  },
  {
    ticket_id: "T502",
    customer_phone: "9876500033",
    created_at: new Date("2026-11-26T12:30:00Z"),
    channel: "email",
    message: "I never got my coffee, refund please",
    status: "open",
  },
  {
    ticket_id: "T503",
    customer_phone: "9876500011",
    created_at: new Date("2026-12-09T15:20:00Z"),
    channel: "email",
    message: "Still waiting for an update on DB10231!",
    status: "open",
  },
];

const FIRST_NAMES = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan",
  "Krishna", "Ishaan", "Ananya", "Diya", "Saanvi", "Aadhya", "Kiara", "Myra",
  "Pari", "Riya", "Neha", "Pooja", "Rahul", "Vikram", "Karan", "Sneha",
];
const LAST_INITIALS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const PINCODES = ["560034", "400050", "110017", "600001", "500081", "411001", "700001", "380015"];
const PRODUCTS = [
  { items: "Cold Brew 6-pack x1", total: 540 },
  { items: "Cold Brew 6-pack x2", total: 1080 },
  { items: "Hazelnut Cold Brew 6-pack x1", total: 590 },
  { items: "Beans 250g x1", total: 399 },
  { items: "Beans 250g x2", total: 798 },
  { items: "Instant Coffee x1", total: 249 },
  { items: "Instant Coffee x3", total: 747 },
];
const COURIERS = [
  { name: "Delhivery", prefix: "DL" },
  { name: "BlueDart", prefix: "BD" },
  { name: "Xpressbees", prefix: "XB" },
  { name: "DTDC", prefix: "DT" },
];
const CHANNELS = ["whatsapp", "email", "instagram", "chat"];
const TICKET_MESSAGES = [
  "Where is my order? It has been days.",
  "Tracking has not updated since last week, please check.",
  "Can you share the AWB number for my order?",
  "Delivery was attempted but I was home, please reschedule.",
  "My coffee hasn't arrived yet, please help!",
  "Need an urgent update on my shipment.",
];

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function pickStatus(rng) {
  const r = rng();
  if (r < 0.15) return "packed";
  if (r < 0.42) return "shipped";
  if (r < 0.92) return "delivered";
  return "returned";
}

export async function seedDatabase() {
  const rng = createRng(20261210);
  const refNow = new Date("2026-12-10T12:00:00Z").getTime();

  // Pool of 450 customers so many have multiple orders
  const customers = [];
  for (let i = 0; i < 450; i++) {
    customers.push({
      phone: `98765${String(10000 + i).padStart(5, "0")}`,
      name: `${pick(rng, FIRST_NAMES)} ${pick(rng, LAST_INITIALS)}`,
      pincode: pick(rng, PINCODES),
    });
  }

  const orders = [...SEED_ORDERS];
  const usedOrderIds = new Set(SEED_ORDERS.map((o) => o.order_id));
  const usedAwbs = new Set(SEED_ORDERS.map((o) => o.awb).filter(Boolean));

  for (let i = 5; i <= 1000; i++) {
    const orderId = `DB${10230 + i}`;
    usedOrderIds.add(orderId);

    const cust = pick(rng, customers);
    const daysAgo = Math.floor(rng() * 25);
    const hoursAgo = Math.floor(rng() * 24);
    const minsAgo = Math.floor(rng() * 60);
    const createdAt = new Date(
      refNow - ((daysAgo * 24 + hoursAgo) * 60 + minsAgo) * 60 * 1000
    );

    const status = pickStatus(rng);
    let courier = "";
    let awb = "";
    if (status !== "packed") {
      const c = pick(rng, COURIERS);
      courier = c.name;
      awb = `${c.prefix}${700000 + i * 7}`;
      while (usedAwbs.has(awb)) {
        awb = `${c.prefix}${700000 + i * 7 + Math.floor(rng() * 1000)}`;
      }
      usedAwbs.add(awb);
    }

    const prod = pick(rng, PRODUCTS);
    orders.push({
      order_id: orderId,
      customer_phone: cust.phone,
      customer_name: cust.name,
      created_at: createdAt,
      status,
      courier,
      awb,
      pincode: cust.pincode,
      items: prod.items,
      total: prod.total,
    });
  }

  const tickets = [...SEED_TICKETS];
  const generatedPhones = orders.slice(4).map((o) => o.customer_phone);

  // Create extra repeat open tickets for 3 customers so repeat-ticket alerts are well tested
  const repeatPhones = [generatedPhones[0], generatedPhones[1], generatedPhones[2]];
  let ticketCounter = 504;

  for (const phone of repeatPhones) {
    for (let k = 0; k < 2; k++) {
      tickets.push({
        ticket_id: `T${ticketCounter++}`,
        customer_phone: phone,
        created_at: new Date(refNow - (k + 1) * 18 * 3600 * 1000),
        channel: pick(rng, CHANNELS),
        message: pick(rng, TICKET_MESSAGES),
        status: "open",
      });
    }
  }

  while (tickets.length < 60) {
    const isOpen = tickets.length < 36;
    tickets.push({
      ticket_id: `T${ticketCounter++}`,
      customer_phone: pick(rng, generatedPhones),
      created_at: new Date(refNow - Math.floor(rng() * 10 * 24) * 3600 * 1000),
      channel: pick(rng, CHANNELS),
      message: pick(rng, TICKET_MESSAGES),
      status: isOpen ? "open" : "closed",
    });
  }

  await connectDB();
  try {
    await Order.syncIndexes();
    await Ticket.syncIndexes();
    await Order.deleteMany({});
    await Ticket.deleteMany({});
    await Order.insertMany(orders);
    await Ticket.insertMany(tickets);

    const orderCount = await Order.countDocuments();
    const ticketCount = await Ticket.countDocuments();
    const openTicketCount = await Ticket.countDocuments({ status: "open" });

    console.log(`Seeded ${orderCount} orders and ${ticketCount} tickets (${openTicketCount} open).`);
    return { orderCount, ticketCount, openTicketCount };
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && process.argv[1].endsWith("seed.js")) {
  seedDatabase().catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
}

