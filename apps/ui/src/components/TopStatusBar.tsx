import { useEffect, useRef, useState } from "react";
import { Bell, Lock, Search, Wifi } from "lucide-react";
import { useMegaBoxStore } from "../store/useMegaBoxStore";

function formatClock24(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/**
 * Exact Steam Big Picture top status strip (matches 143356, 143526, 143529, 143541):
 * - Transparent floating on Home & Game Details hero; matte dark on Settings/Library/Profile.
 * - Right-aligned icons only: Search, Notifications, Network/Settings, Battery, 24h Clock, User Avatar.
 * - Clicking/activating Search expands a full-width pure white top search bar (`143541`).
 */
export function TopStatusBar({ solid = false }: { solid?: boolean }) {
  const bootstrap = useMegaBoxStore((s) => s.bootstrap);
  const searchQuery = useMegaBoxStore((s) => s.searchQuery);
  const showTopSearch = useMegaBoxStore((s) => s.showTopSearch);
  const scanning = useMegaBoxStore((s) => s.scanning);

  const setShowTopSearch = useMegaBoxStore((s) => s.setShowTopSearch);
  const setSearchQuery = useMegaBoxStore((s) => s.setSearchQuery);
  const setShowOsk = useMegaBoxStore((s) => s.setShowOsk);
  const setShowQuickAccess = useMegaBoxStore((s) => s.setShowQuickAccess);
  const setShowProfile = useMegaBoxStore((s) => s.setShowProfile);
  const openSettings = useMegaBoxStore((s) => s.openSettings);
  const openPinModal = useMegaBoxStore((s) => s.openPinModal);
  const scanLibrary = useMegaBoxStore((s) => s.scanLibrary);

  const [clock, setClock] = useState(formatClock24);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatClock24()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (showTopSearch) {
      inputRef.current?.focus();
    }
  }, [showTopSearch]);

  return (
    <header
      className={`fixed top-0 inset-x-0 h-[44px] z-40 flex items-center justify-end transition-colors ${
        solid || showTopSearch ? "bg-[#000000]" : "bg-gradient-to-b from-black/70 to-transparent"
      }`}
    >
      {/* Full-width Steam Big Picture pure-white expanded search bar (143541) */}
      {showTopSearch ? (
        <div
          data-testid="top-search-expanded"
          className="flex-1 h-full bg-white flex items-center px-4 gap-3 text-[#0e141b]"
        >
          <Search className="w-4 h-4 text-[#23272e] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            placeholder="Search for games..."
            onChange={(e) => void setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" || e.key === "Enter") {
                e.preventDefault();
                e.stopPropagation();
                setShowTopSearch(false);
              }
            }}
            className="flex-1 h-full bg-transparent text-[15px] italic text-[#0e141b] placeholder:text-[#66707c] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              setShowTopSearch(false);
              setShowOsk(true);
            }}
            className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-[#e5e9f0] hover:bg-[#d5dce6] text-[#0e141b] rounded-[2px] cursor-pointer"
          >
            OSK
          </button>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Right-aligned Steam Big Picture status icons */}
      <div className="flex items-center h-full pr-4 gap-1 bg-transparent">
        {bootstrap?.kiosk.locked && (
          <button
            type="button"
            data-focusable="true"
            data-focus-row="topbar"
            data-testid="kiosk-locked-badge"
            onClick={() => openPinModal({ mode: "unlock", reason: "Unlock Kiosk Mode" })}
            className="sbp-white-focus h-[30px] px-2.5 mr-2 rounded-[2px] bg-amber-500/20 text-amber-300 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Kiosk</span>
          </button>
        )}

        {!showTopSearch && (
          <button
            type="button"
            data-focusable="true"
            data-focus-row="topbar"
            data-testid="open-osk-btn"
            aria-label="Search games"
            onClick={() => setShowTopSearch(true)}
            className="sbp-white-focus w-[38px] h-full flex items-center justify-center text-white/95 hover:bg-white/15 cursor-pointer"
          >
            <Search className="w-[17px] h-[17px]" />
          </button>
        )}

        <button
          type="button"
          data-focusable="true"
          data-focus-row="topbar"
          data-testid="topbar-scan-btn"
          aria-label="Scan libraries & notifications"
          title="Scan Steam, Epic, GOG, Xbox & ROM libraries"
          onClick={() => void scanLibrary()}
          className="sbp-white-focus relative w-[38px] h-full flex items-center justify-center text-white/95 hover:bg-white/15 cursor-pointer"
        >
          <Bell className={`w-[17px] h-[17px] ${scanning ? "animate-pulse text-[#1a9fff]" : ""}`} />
        </button>

        <button
          type="button"
          data-focusable="true"
          data-focus-row="topbar"
          aria-label="System & Display Settings"
          onClick={() => openSettings("system")}
          className="sbp-white-focus w-[38px] h-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/15 cursor-pointer"
        >
          <Wifi className="w-[17px] h-[17px]" />
        </button>

        <button
          type="button"
          data-focusable="true"
          data-focus-row="topbar"
          data-testid="open-quick-access-btn"
          aria-label="Quick Access (Volume, Display, Power)"
          onClick={() => setShowQuickAccess(true)}
          className="sbp-white-focus h-full px-2.5 flex items-center justify-center hover:bg-white/15 cursor-pointer"
        >
          {/* Exact green-filled Steam Deck / Big Picture battery pill */}
          <span className="inline-flex items-center gap-[2px]">
            <span className="w-[22px] h-[12px] rounded-[2px] border border-white/85 p-[1.5px] flex items-center">
              <span className="w-full h-full bg-[#59bf40] rounded-[1px]" />
            </span>
            <span className="w-[2px] h-[6px] bg-white/85 rounded-r-[1px]" />
          </span>
        </button>

        <span className="px-2 text-[14px] font-semibold text-white tabular-nums tracking-tight">
          {clock}
        </span>

        <button
          type="button"
          data-focusable="true"
          data-focus-row="topbar"
          data-testid="open-profile-btn"
          aria-label="MegaBox Profile & Quick Actions"
          onClick={() => setShowProfile(true)}
          className="sbp-white-focus ml-1 w-[30px] h-[30px] rounded-[2px] overflow-hidden border border-[#58a6ff]/70 bg-gradient-to-br from-[#1f4e79] to-[#0f2238] flex items-center justify-center text-[12px] font-black text-white cursor-pointer"
        >
          MB
        </button>
      </div>
    </header>
  );
}
