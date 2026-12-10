import { useEffect, useState } from "react";
import StatusBadge from "../components/StatusBadge.jsx";

export default function SupportDashboardPage() {
  const [flagsData, setFlagsData] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [replies, setReplies] = useState({});
  const [copiedId, setCopiedId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadInitial() {
      setLoadingDashboard(true);
      setError("");
      try {
        const [flagsRes, ticketsRes] = await Promise.all([
          fetch("/api/tickets/flags"),
          fetch("/api/tickets/open"),
        ]);
        if (!flagsRes.ok || !ticketsRes.ok) {
          throw new Error("Failed to load support dashboard data.");
        }
        const flagsJson = await flagsRes.json();
        const ticketsJson = await ticketsRes.json();

        setFlagsData(flagsJson);
        setTickets(ticketsJson.tickets || []);

        const initialReplies = {};
        for (const t of ticketsJson.tickets || []) {
          initialReplies[t.ticket_id] = t.suggested_reply;
        }
        setReplies(initialReplies);
      } catch (err) {
        setError(err.message || "Could not reach backend API.");
      } finally {
        setLoadingDashboard(false);
      }
    }
    loadInitial();
  }, []);

  async function runSearch(queryOverride) {
    const q = (queryOverride ?? searchQuery).trim();
    if (!q) return;
    if (queryOverride !== undefined) setSearchQuery(q);

    setSearching(true);
    setError("");
    try {
      const res = await fetch(`/api/orders/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed.");
      setSearchResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  async function copyReply(ticketId) {
    const text = replies[ticketId] || "";
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(ticketId);
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      setError("Clipboard copy failed. Please copy the text manually.");
    }
  }

  const stats = flagsData?.stats || {
    total_orders: "—",
    open_tickets: "—",
    delayed_shipments: "—",
    repeat_ticket_customers: "—",
  };

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      {error && <div className="error-banner">{error}</div>}

      {/* Statistics Cards */}
      <section className="stats-grid">
        <div className="stat-card">
          <div className="muted">Total Orders</div>
          <div className="stat-value">{stats.total_orders}</div>
        </div>
        <div className="stat-card">
          <div className="muted">Open Tickets</div>
          <div className="stat-value">{stats.open_tickets}</div>
        </div>
        <div className="stat-card">
          <div className="muted">Delayed Shipments (&gt;7d)</div>
          <div className="stat-value" style={{ color: "var(--danger)" }}>
            {stats.delayed_shipments}
          </div>
        </div>
        <div className="stat-card">
          <div className="muted">Repeat-Ticket Customers</div>
          <div className="stat-value" style={{ color: "var(--warn)" }}>
            {stats.repeat_ticket_customers}
          </div>
        </div>
      </section>

      {/* Order Search & History */}
      <section className="card">
        <h2>Order Lookup (Phone, Order ID, or AWB)</h2>
        <div className="search-row">
          <input
            className="input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && runSearch()}
            placeholder="Search e.g. 9876500011, DB10231, or DL883355"
          />
          <button className="btn" onClick={() => runSearch()} disabled={searching || !searchQuery.trim()}>
            {searching ? "Searching…" : "Search"}
          </button>
        </div>

        <div className="chip-row" style={{ marginTop: 10, marginBottom: 0 }}>
          <button className="chip" type="button" onClick={() => runSearch("9876500011")}>
            9876500011 (Asha R)
          </button>
          <button className="chip" type="button" onClick={() => runSearch("DB10232")}>
            DB10232 (Rohit K)
          </button>
          <button className="chip" type="button" onClick={() => runSearch("DL883355")}>
            DL883355 (Meera S)
          </button>
        </div>

        {searchResult && (
          <div style={{ marginTop: 14 }}>
            {searchResult.orders.length === 0 ? (
              <p className="muted">No orders found for "{searchResult.query}".</p>
            ) : (
              <>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <strong>{searchResult.orders.length} order(s) found (newest first)</strong>
                  {searchResult.repeat_ticket_flag ? (
                    <span className="badge badge-danger">
                      REPEAT CUSTOMER ({searchResult.open_ticket_count} open tickets)
                    </span>
                  ) : (
                    <span className="badge badge-neutral">
                      {searchResult.open_ticket_count} open ticket(s)
                    </span>
                  )}
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Created</th>
                        <th>Status &amp; Alerts</th>
                        <th>Courier / AWB</th>
                        <th>Items</th>
                      </tr>
                    </thead>
                    <tbody>
                      {searchResult.orders.map((o) => (
                        <tr key={o.order_id}>
                          <td><strong>{o.order_id}</strong></td>
                          <td>
                            {o.customer_name}
                            <div className="muted">{o.customer_phone}</div>
                          </td>
                          <td>{new Date(o.created_at).toLocaleDateString()}</td>
                          <td>
                            <StatusBadge status={o.status} />{" "}
                            {o.is_delayed && (
                              <span className="badge badge-danger">DELAYED &gt;7d</span>
                            )}
                          </td>
                          <td>
                            {o.courier || "—"}
                            <div className="muted">{o.awb || ""}</div>
                          </td>
                          <td>{o.items} (₹{o.total})</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* Alert System */}
      {flagsData && (
        <section className="two-col">
          <div className="card">
            <h3>Delayed Shipments (&gt;7 Days)</h3>
            <div className="alert-list">
              {flagsData.delayed_orders.slice(0, 15).map((o) => (
                <div key={o.order_id} className="alert-row">
                  <div>
                    <strong>{o.order_id}</strong> · {o.customer_name}
                    <div className="muted">{o.courier} ({o.awb})</div>
                  </div>
                  <button className="btn btn-secondary" onClick={() => runSearch(o.order_id)}>
                    Inspect
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3>Multiple Open Ticket Alerts</h3>
            <div className="alert-list">
              {flagsData.repeat_customers.map((c) => (
                <div key={c.customer_phone} className="alert-row">
                  <div>
                    <strong>{c.customer_phone}</strong>
                    <span className="badge badge-danger" style={{ marginLeft: 8 }}>
                      {c.open_count} open tickets
                    </span>
                  </div>
                  <button className="btn btn-secondary" onClick={() => runSearch(c.customer_phone)}>
                    View Orders
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Open Support Tickets & Editable Suggested Replies */}
      <section className="card">
        <h2>Open Support Tickets &amp; Suggested Replies</h2>
        {loadingDashboard ? (
          <p className="muted">Loading open tickets…</p>
        ) : tickets.length === 0 ? (
          <p className="muted">No open tickets.</p>
        ) : (
          tickets.map((t) => (
            <div key={t.ticket_id} className="ticket-item">
              <div className="ticket-top">
                <div>
                  <strong>{t.ticket_id}</strong> · {t.channel.toUpperCase()} ·{" "}
                  <button
                    type="button"
                    className="chip"
                    onClick={() => runSearch(t.customer_phone)}
                  >
                    {t.customer_phone}
                  </button>{" "}
                  {t.repeat_ticket_flag && (
                    <span className="badge badge-danger">
                      REPEAT ({t.open_ticket_count} open)
                    </span>
                  )}{" "}
                  {t.latest_order?.is_delayed && (
                    <span className="badge badge-danger">SHIPPED &gt;7d AGO</span>
                  )}
                </div>
                <span className="muted">{new Date(t.created_at).toLocaleString()}</span>
              </div>

              <div style={{ marginBottom: 6 }}>
                <em>"{t.message}"</em>
              </div>

              <div className="muted" style={{ marginBottom: 8 }}>
                {t.latest_order ? (
                  <>
                    Latest order: <strong>{t.latest_order.order_id}</strong> (
                    {t.latest_order.status}
                    {t.latest_order.courier ? `, ${t.latest_order.courier} ${t.latest_order.awb}` : ""}
                    )
                  </>
                ) : (
                  "No matching order found for this phone."
                )}
              </div>

              <textarea
                className="textarea"
                rows={3}
                value={replies[t.ticket_id] ?? ""}
                onChange={(e) =>
                  setReplies((prev) => ({ ...prev, [t.ticket_id]: e.target.value }))
                }
              />

              <div className="ticket-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => copyReply(t.ticket_id)}
                >
                  {copiedId === t.ticket_id ? "Copied!" : "Copy Suggested Reply"}
                </button>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

