import { useState } from "react";
import BrewBuddyPage from "./pages/BrewBuddyPage.jsx";
import SupportDashboardPage from "./pages/SupportDashboardPage.jsx";

export default function App() {
  const [page, setPage] = useState("chat");

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span>☕ Daily Brew</span>
          <span className="brand-sub">AI Assistant &amp; Support Console</span>
        </div>
        <nav className="nav-tabs">
          <button
            type="button"
            className={`nav-btn ${page === "chat" ? "active" : ""}`}
            onClick={() => setPage("chat")}
          >
            Brew Buddy
          </button>
          <button
            type="button"
            className={`nav-btn ${page === "support" ? "active" : ""}`}
            onClick={() => setPage("support")}
          >
            Support Dashboard
          </button>
        </nav>
      </header>

      <main className="container">
        {page === "chat" ? <BrewBuddyPage /> : <SupportDashboardPage />}
      </main>
    </div>
  );
}
