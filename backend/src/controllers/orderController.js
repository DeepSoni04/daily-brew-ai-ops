import { getDelayedOrders, searchOrders } from "../services/supportService.js";

export async function handleSearchOrders(req, res) {
  try {
    const q = String(req.query.q || "").trim();
    if (!q) {
      return res.status(400).json({ error: "Search query 'q' is required." });
    }
    const result = await searchOrders(q);
    return res.json(result);
  } catch (err) {
    console.error("Order search error:", err.message);
    return res.status(500).json({ error: "Failed to search orders." });
  }
}

export async function handleGetDelayedOrders(req, res) {
  try {
    const orders = await getDelayedOrders();
    return res.json({ count: orders.length, orders });
  } catch (err) {
    console.error("Delayed orders error:", err.message);
    return res.status(500).json({ error: "Failed to fetch delayed orders." });
  }
}

