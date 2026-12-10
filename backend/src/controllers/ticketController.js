import {
  getOpenTicketsWithContext,
  getTicketFlagsAndStats,
  getTicketSuggestion,
} from "../services/supportService.js";

export async function handleGetOpenTickets(req, res) {
  try {
    const tickets = await getOpenTicketsWithContext();
    return res.json({ count: tickets.length, tickets });
  } catch (err) {
    console.error("Open tickets error:", err.message);
    return res.status(500).json({ error: "Failed to fetch open tickets." });
  }
}

export async function handleGetTicketFlags(req, res) {
  try {
    const data = await getTicketFlagsAndStats();
    return res.json(data);
  } catch (err) {
    console.error("Ticket flags error:", err.message);
    return res.status(500).json({ error: "Failed to compute support flags." });
  }
}

export async function handleGetTicketSuggestion(req, res) {
  try {
    const ticketId = String(req.params.id || "").trim();
    const data = await getTicketSuggestion(ticketId);
    if (!data) {
      return res.status(404).json({ error: `Ticket '${ticketId}' not found.` });
    }
    return res.json(data);
  } catch (err) {
    console.error("Ticket suggestion error:", err.message);
    return res.status(500).json({ error: "Failed to generate suggested reply." });
  }
}

