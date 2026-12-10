import { useState } from "react";
import BrewBuddyPage from "./pages/BrewBuddyPage.jsx";
import SupportDashboardPage from "./pages/SupportDashboardPage.jsx";

export default function App() {
  const [page, setPage] = useState("chat");

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f2eb] text-[#221712]">
      <header className="sticky top-0 z-20 bg-gradient-to-r from-[#3a2114] to-[#573320] text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="text-xl" aria-hidden="true">☕</span>
              <div>
                <div className="font-bold text-base sm:text-lg leading-tight">Daily Brew</div>
                <div className="text-[11px] sm:text-xs text-amber-100/80">
                  AI Assistant &amp; Support Console
                </div>
              </div>
            </div>
          </div>

          <nav className="flex gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setPage("chat")}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                page === "chat"
                  ? "bg-[#d99b4e] text-[#24130a] shadow-sm"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              Brew Buddy
            </button>
            <button
              type="button"
              onClick={() => setPage("support")}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                page === "support"
                  ? "bg-[#d99b4e] text-[#24130a] shadow-sm"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              Support Dashboard
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {page === "chat" ? <BrewBuddyPage /> : <SupportDashboardPage />}
      </main>
    </div>
  );
}
