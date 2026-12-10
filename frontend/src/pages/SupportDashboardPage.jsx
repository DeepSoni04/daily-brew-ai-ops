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
    <div className="grid gap-4 sm:gap-5">
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Statistics Cards (2x2 on mobile, 4-col on desktop) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-[#e5dacd] rounded-2xl p-4 shadow-2xs">
          <div className="text-xs sm:text-sm text-[#6e6056]">Total Orders</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#3a2114] mt-1">
            {stats.total_orders}
          </div>
        </div>
        <div className="bg-white border border-[#e5dacd] rounded-2xl p-4 shadow-2xs">
          <div className="text-xs sm:text-sm text-[#6e6056]">Open Tickets</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#3a2114] mt-1">
            {stats.open_tickets}
          </div>
        </div>
        <div className="bg-white border border-[#e5dacd] rounded-2xl p-4 shadow-2xs">
          <div className="text-xs sm:text-sm text-[#6e6056]">Delayed (&gt;7d)</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-rose-700 mt-1">
            {stats.delayed_shipments}
          </div>
        </div>
        <div className="bg-white border border-[#e5dacd] rounded-2xl p-4 shadow-2xs">
          <div className="text-xs sm:text-sm text-[#6e6056]">Repeat Customers</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-1">
            {stats.repeat_ticket_customers}
          </div>
        </div>
      </section>

      {/* Order Search & History */}
      <section className="bg-white border border-[#e5dacd] rounded-2xl p-4 sm:p-5 shadow-2xs">
        <h2 className="text-base sm:text-lg font-bold mb-3">
          Order Lookup (Phone, Order ID, or AWB)
        </h2>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && runSearch()}
            placeholder="Search e.g. 9876500011, DB10231, or DL883355"
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#d8cbb9] text-sm focus:outline-none focus:ring-2 focus:ring-[#d99b4e]"
          />
          <button
            type="button"
            onClick={() => runSearch()}
            disabled={searching || !searchQuery.trim()}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#3a2114] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {searching ? "Searching…" : "Search"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mt-3">
          <button
            type="button"
            onClick={() => runSearch("9876500011")}
            className="text-xs bg-[#efe6da] text-[#3a2114] border border-[#dfd1bf] rounded-full px-3 py-1 cursor-pointer"
          >
            9876500011 (Asha R)
          </button>
          <button
            type="button"
            onClick={() => runSearch("DB10232")}
            className="text-xs bg-[#efe6da] text-[#3a2114] border border-[#dfd1bf] rounded-full px-3 py-1 cursor-pointer"
          >
            DB10232 (Rohit K)
          </button>
          <button
            type="button"
            onClick={() => runSearch("DL883355")}
            className="text-xs bg-[#efe6da] text-[#3a2114] border border-[#dfd1bf] rounded-full px-3 py-1 cursor-pointer"
          >
            DL883355 (Meera S)
          </button>
        </div>

        {searchResult && (
          <div className="mt-4">
            {searchResult.orders.length === 0 ? (
              <p className="text-sm text-[#6e6056]">
                No orders found for "{searchResult.query}".
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <strong className="text-sm">
                    {searchResult.orders.length} order(s) found (newest first)
                  </strong>
                  {searchResult.repeat_ticket_flag ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                      REPEAT CUSTOMER ({searchResult.open_ticket_count} open tickets)
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#efe6da] text-[#3a2114]">
                      {searchResult.open_ticket_count} open ticket(s)
                    </span>
                  )}
                </div>

                {/* Mobile Cards (< 640px) */}
                <div className="grid gap-2.5 sm:hidden">
                  {searchResult.orders.map((o) => (
                    <div
                      key={o.order_id}
                      className="rounded-xl border border-[#e5dacd] bg-[#fcfaf7] p-3 text-sm grid gap-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong>{o.order_id}</strong>
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={o.status} />
                          {o.is_delayed && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                              DELAYED &gt;7d
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-[#6e6056]">
                        {o.customer_name} · {o.customer_phone} ·{" "}
                        {new Date(o.created_at).toLocaleDateString()}
                      </div>
                      <div className="text-xs">
                        {o.items} (₹{o.total})
                      </div>
                      {o.courier && (
                        <div className="text-xs text-[#6e6056]">
                          {o.courier} · {o.awb}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Desktop Table (>= 640px) */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#e5dacd] text-left text-xs uppercase text-[#6e6056]">
                        <th className="py-2.5 px-2">Order ID</th>
                        <th className="py-2.5 px-2">Customer</th>
                        <th className="py-2.5 px-2">Created</th>
                        <th className="py-2.5 px-2">Status &amp; Alerts</th>
                        <th className="py-2.5 px-2">Courier / AWB</th>
                        <th className="py-2.5 px-2">Items</th>
                      </tr>
                    </thead>
                    <tbody>
                      {searchResult.orders.map((o) => (
                        <tr key={o.order_id} className="border-b border-[#f0e8de]">
                          <td className="py-2.5 px-2 font-semibold">{o.order_id}</td>
                          <td className="py-2.5 px-2">
                            {o.customer_name}
                            <div className="text-xs text-[#6e6056]">{o.customer_phone}</div>
                          </td>
                          <td className="py-2.5 px-2">
                            {new Date(o.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-2.5 px-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusBadge status={o.status} />
                              {o.is_delayed && (
                                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                                  DELAYED &gt;7d
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-2">
                            {o.courier || "—"}
                            <div className="text-xs text-[#6e6056]">{o.awb || ""}</div>
                          </td>
                          <td className="py-2.5 px-2">
                            {o.items} (₹{o.total})
                          </td>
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
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-[#e5dacd] rounded-2xl p-4 sm:p-5 shadow-2xs">
            <h3 className="text-base font-bold mb-3">Delayed Shipments (&gt;7 Days)</h3>
            <div className="max-h-56 overflow-y-auto grid gap-2">
              {flagsData.delayed_orders.slice(0, 15).map((o) => (
                <div
                  key={o.order_id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#e5dacd] bg-[#fcfaf7] text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {o.order_id} · {o.customer_name}
                    </div>
                    <div className="text-xs text-[#6e6056] truncate">
                      {o.courier} ({o.awb})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => runSearch(o.order_id)}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-[#efe6da] text-[#3a2114] text-xs font-semibold cursor-pointer"
                  >
                    Inspect
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#e5dacd] rounded-2xl p-4 sm:p-5 shadow-2xs">
            <h3 className="text-base font-bold mb-3">Multiple Open Ticket Alerts</h3>
            <div className="max-h-56 overflow-y-auto grid gap-2">
              {flagsData.repeat_customers.map((c) => (
                <div
                  key={c.customer_phone}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#e5dacd] bg-[#fcfaf7] text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <strong>{c.customer_phone}</strong>
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                      {c.open_count} open tickets
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => runSearch(c.customer_phone)}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-[#efe6da] text-[#3a2114] text-xs font-semibold cursor-pointer"
                  >
                    View Orders
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Open Support Tickets & Editable Suggested Replies */}
      <section className="bg-white border border-[#e5dacd] rounded-2xl p-4 sm:p-5 shadow-2xs">
        <h2 className="text-base sm:text-lg font-bold mb-3">
          Open Support Tickets &amp; Suggested Replies
        </h2>

        {loadingDashboard ? (
          <p className="text-sm text-[#6e6056]">Loading open tickets…</p>
        ) : tickets.length === 0 ? (
          <p className="text-sm text-[#6e6056]">No open tickets.</p>
        ) : (
          <div className="grid gap-3">
            {tickets.map((t) => (
              <div
                key={t.ticket_id}
                className="rounded-xl border border-[#e5dacd] bg-[#fcfaf7] p-3.5 sm:p-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-sm">
                    <strong>{t.ticket_id}</strong>
                    <span className="text-xs text-[#6e6056]">· {t.channel.toUpperCase()} ·</span>
                    <button
                      type="button"
                      onClick={() => runSearch(t.customer_phone)}
                      className="text-xs bg-[#efe6da] text-[#3a2114] border border-[#dfd1bf] rounded-full px-2.5 py-0.5 cursor-pointer"
                    >
                      {t.customer_phone}
                    </button>
                    {t.repeat_ticket_flag && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                        REPEAT ({t.open_ticket_count} open)
                      </span>
                    )}
                    {t.latest_order?.is_delayed && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                        SHIPPED &gt;7d AGO
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[#6e6056]">
                    {new Date(t.created_at).toLocaleString()}
                  </span>
                </div>

                <div className="text-sm italic text-[#221712] mb-1.5">"{t.message}"</div>

                <div className="text-xs text-[#6e6056] mb-2.5">
                  {t.latest_order ? (
                    <>
                      Latest order: <strong>{t.latest_order.order_id}</strong> (
                      {t.latest_order.status}
                      {t.latest_order.courier
                        ? `, ${t.latest_order.courier} ${t.latest_order.awb}`
                        : ""}
                      )
                    </>
                  ) : (
                    "No matching order found for this phone."
                  )}
                </div>

                <textarea
                  rows={3}
                  value={replies[t.ticket_id] ?? ""}
                  onChange={(e) =>
                    setReplies((prev) => ({ ...prev, [t.ticket_id]: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#d8cbb9] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#d99b4e]"
                />

                <div className="flex justify-end mt-2">
                  <button
                    type="button"
                    onClick={() => copyReply(t.ticket_id)}
                    className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#efe6da] hover:bg-[#e5d7c4] text-[#3a2114] text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    {copiedId === t.ticket_id ? "Copied!" : "Copy Suggested Reply"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
