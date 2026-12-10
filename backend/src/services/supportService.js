import Order from "../models/Order.js";
import Ticket from "../models/Ticket.js";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function isDelayedShipment(order, now = new Date()) {
  if (!order || order.status !== "shipped") return false;
  return now.getTime() - new Date(order.created_at).getTime() > SEVEN_DAYS_MS;
}

export function generateSuggestedReply(order, customerName = "") {
  if (!order) {
    return (
      `Hi ${customerName || "there"}, thanks for contacting Daily Brew! ` +
      "Could you please share your order ID (for example, DB10231) so we can check your order details?"
    );
  }

  const name = order.customer_name || customerName || "there";
  const oid = order.order_id;
  const courier = order.courier || "our courier partner";
  const awb = order.awb || "N/A";

  switch (order.status) {
    case "packed":
      return (
        `Hi ${name}, your order ${oid} is currently packed and awaiting dispatch. ` +
        "It will be handed over to our courier partner shortly, and we will share your tracking details once shipped."
      );
    case "shipped": {
      const base =
        `Hi ${name}, your order ${oid} has been shipped via ${courier} (AWB: ${awb}). ` +
        "Standard delivery takes 3–7 business days.";
      return isDelayedShipment(order)
        ? `${base} Since it has been over 7 days, we are escalating this shipment with ${courier} for priority delivery.`
        : base;
    }
    case "delivered":
      return (
        `Hi ${name}, our records show order ${oid} (AWB: ${awb} via ${courier}) was marked delivered. ` +
        "Could you please confirm if you have not received it yet so we can investigate with the courier?"
      );
    case "returned":
      return (
        `Hi ${name}, order ${oid} (AWB: ${awb}) has been marked as returned to our warehouse. ` +
        "Please let our support team know if you would like a full refund or a free re-shipment."
      );
    default:
      return `Hi ${name}, we are checking on your order ${oid} and will update you shortly.`;
  }
}

export async function searchOrders(rawQuery) {
  const q = String(rawQuery || "").trim();
  if (!q) {
    return { query: q, orders: [], open_ticket_count: 0, repeat_ticket_flag: false };
  }

  const upperQ = q.toUpperCase();
  const matchingOrders = await Order.find({
    $or: [{ customer_phone: q }, { order_id: upperQ }, { awb: upperQ }],
  })
    .select("customer_phone")
    .lean();

  const phones = [...new Set(matchingOrders.map((o) => o.customer_phone))];
  if (!phones.length) {
    return { query: q, orders: [], open_ticket_count: 0, repeat_ticket_flag: false };
  }

  const [orders, openTicketCount] = await Promise.all([
    Order.find({ customer_phone: { $in: phones } }).sort({ created_at: -1 }).lean(),
    Ticket.countDocuments({ customer_phone: { $in: phones }, status: "open" }),
  ]);

  const enrichedOrders = orders.map((o) => ({
    ...o,
    is_delayed: isDelayedShipment(o),
  }));

  return {
    query: q,
    orders: enrichedOrders,
    open_ticket_count: openTicketCount,
    repeat_ticket_flag: openTicketCount > 1,
  };
}

export async function getDelayedOrders() {
  const cutoff = new Date(Date.now() - SEVEN_DAYS_MS);
  const delayed = await Order.find({
    status: "shipped",
    created_at: { $lt: cutoff },
  })
    .sort({ created_at: 1 })
    .lean();

  return delayed.map((o) => ({ ...o, is_delayed: true }));
}

export async function getOpenTicketsWithContext() {
  const openTickets = await Ticket.find({ status: "open" }).sort({ created_at: -1 }).lean();
  if (!openTickets.length) return [];

  const phones = [...new Set(openTickets.map((t) => t.customer_phone))];

  const [openCountsAgg, customerOrders] = await Promise.all([
    Ticket.aggregate([
      { $match: { status: "open", customer_phone: { $in: phones } } },
      { $group: { _id: "$customer_phone", count: { $sum: 1 } } },
    ]),
    Order.find({ customer_phone: { $in: phones } }).sort({ created_at: -1 }).lean(),
  ]);

  const openCountMap = new Map(openCountsAgg.map((r) => [r._id, r.count]));
  const latestOrderMap = new Map();
  for (const ord of customerOrders) {
    if (!latestOrderMap.has(ord.customer_phone)) {
      latestOrderMap.set(ord.customer_phone, {
        ...ord,
        is_delayed: isDelayedShipment(ord),
      });
    }
  }

  return openTickets.map((t) => {
    const latestOrder = latestOrderMap.get(t.customer_phone) || null;
    const openCount = openCountMap.get(t.customer_phone) || 1;
    return {
      ...t,
      open_ticket_count: openCount,
      repeat_ticket_flag: openCount > 1,
      latest_order: latestOrder,
      suggested_reply: generateSuggestedReply(latestOrder),
    };
  });
}

export async function getTicketFlagsAndStats() {
  const cutoff = new Date(Date.now() - SEVEN_DAYS_MS);

  const [totalOrders, openTicketsCount, delayedOrders, repeatCustomers] = await Promise.all([
    Order.countDocuments(),
    Ticket.countDocuments({ status: "open" }),
    Order.find({ status: "shipped", created_at: { $lt: cutoff } })
      .sort({ created_at: 1 })
      .lean(),
    Ticket.aggregate([
      { $match: { status: "open" } },
      { $group: { _id: "$customer_phone", open_count: { $sum: 1 } } },
      { $match: { open_count: { $gt: 1 } } },
      { $sort: { open_count: -1 } },
    ]),
  ]);

  return {
    stats: {
      total_orders: totalOrders,
      open_tickets: openTicketsCount,
      delayed_shipments: delayedOrders.length,
      repeat_ticket_customers: repeatCustomers.length,
    },
    delayed_orders: delayedOrders.map((o) => ({ ...o, is_delayed: true })),
    repeat_customers: repeatCustomers.map((r) => ({
      customer_phone: r._id,
      open_count: r.open_count,
    })),
  };
}

export async function getTicketSuggestion(ticketId) {
  const ticket = await Ticket.findOne({ ticket_id: ticketId }).lean();
  if (!ticket) return null;

  const latestOrderRaw = await Order.findOne({ customer_phone: ticket.customer_phone })
    .sort({ created_at: -1 })
    .lean();

  const latestOrder = latestOrderRaw
    ? { ...latestOrderRaw, is_delayed: isDelayedShipment(latestOrderRaw) }
    : null;

  return {
    ticket,
    latest_order: latestOrder,
    suggested_reply: generateSuggestedReply(latestOrder),
  };
}

