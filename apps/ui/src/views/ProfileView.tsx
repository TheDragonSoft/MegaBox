import { PlusSquare, RefreshCw, Settings, Shield } from "lucide-react";
import { useMegaBoxStore } from "../store/useMegaBoxStore";

/**
 * Exact 1:1 recreation of Steam Big Picture's Profile / Account Quick Screen (`Screenshot 143550.png`),
 * adapted honestly for MegaBox's zero-login open-source local library.
 */
export function ProfileView() {
  const show = useMegaBoxStore((s) => s.showProfile);
  const bootstrap = useMegaBoxStore((s) => s.bootstrap);
  const games = useMegaBoxStore((s) => s.games);
  const recentGames = useMegaBoxStore((s) => s.recentGames);
  const setShowProfile = useMegaBoxStore((s) => s.setShowProfile);
  const setShowAddGame = useMegaBoxStore((s) => s.setShowAddGame);
  const scanLibrary = useMegaBoxStore((s) => s.scanLibrary);
  const openSettings = useMegaBoxStore((s) => s.openSettings);
  const kioskLock = useMegaBoxStore((s) => s.kioskLock);

  if (!show || !bootstrap) return null;

  const totalHours = (
    recentGames.reduce((acc, c) => acc + (c.game.playtime_secs ?? 0), 0) / 3600
  ).toFixed(1);

  return (
    <div
      data-testid="profile-view"
      data-focus-scope="modal"
      className="fixed inset-x-0 top-[44px] bottom-[40px] z-30 bg-[#0e141b] overflow-y-auto mb-no-scrollbar flex items-center justify-center px-10 py-8"
    >
      <div className="w-full max-w-4xl space-y-3">
        {/* Header Card (`143550`) */}
        <div className="bg-[#1e242d] rounded-[2px] p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-[2px] border border-[#58a6ff]/70 bg-gradient-to-br from-[#1f4e79] to-[#0f2238] flex items-center justify-center text-2xl font-black text-white">
              MB
            </div>
            <div>
              <div className="text-[20px] font-semibold text-[#66c0f4]">MegaBox Local</div>
              <div className="text-[13px] text-[#66c0f4]/80">
                {bootstrap.paths.portable ? "Portable Mode" : "Offline Ready"} · {games.length || bootstrap.total_games} Games · {totalHours} hrs tracked
              </div>
            </div>
          </div>

          <button
            type="button"
            data-focusable="true"
            data-focus-default="true"
            onClick={() => {
              setShowProfile(false);
              void scanLibrary();
            }}
            className="sbp-white-focus px-10 py-3 rounded-[2px] bg-[#3b424d] text-white text-[14px] font-semibold cursor-pointer"
          >
            Scan Libraries
          </button>
        </div>

        {/* 3-Column Quick Action Tiles (`143550`) */}
        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            data-focusable="true"
            data-focus-row="profile-tiles"
            onClick={() => setShowAddGame(true)}
            className="sbp-white-focus h-[136px] bg-[#1e242d] hover:bg-[#272f3b] rounded-[2px] flex flex-col items-center justify-center gap-2 px-4 text-center cursor-pointer"
          >
            <PlusSquare className="w-7 h-7 text-white" />
            <div className="text-[15px] font-semibold">Add Custom Game</div>
            <div className="text-[11px] opacity-65">PC .exe, Shortcuts &amp; ROMs</div>
          </button>

          <button
            type="button"
            data-focusable="true"
            data-focus-row="profile-tiles"
            onClick={() => openSettings("kiosk")}
            className="sbp-white-focus h-[136px] bg-[#1e242d] hover:bg-[#272f3b] rounded-[2px] flex flex-col items-center justify-center gap-2 px-4 text-center cursor-pointer"
          >
            <Shield className="w-7 h-7 text-white" />
            <div className="text-[15px] font-semibold">Kiosk &amp; Privacy</div>
            <div className="text-[11px] opacity-65">PIN Lock, Hidden Games</div>
          </button>

          <button
            type="button"
            data-focusable="true"
            data-focus-row="profile-tiles"
            onClick={() => openSettings("system")}
            className="sbp-white-focus h-[136px] bg-[#1e242d] hover:bg-[#272f3b] rounded-[2px] flex flex-col items-center justify-center gap-2 px-4 text-center cursor-pointer"
          >
            <Settings className="w-7 h-7 text-white" />
            <div className="text-[15px] font-semibold">System Settings</div>
            <div className="text-[11px] opacity-65">Paths, Emulators, Display, Audio</div>
          </button>
        </div>

        {/* Bottom Info Rows (`143550`) */}
        <div className="bg-[#1e242d] rounded-[2px] px-5 py-3.5 flex items-center justify-between">
          <div className="text-[14px] text-[#c4cbd4]">
            Media Root: <span className="text-white font-mono text-xs">{bootstrap.config.media_root ?? bootstrap.paths.default_media_root}</span>
          </div>
          <button
            type="button"
            data-focusable="true"
            onClick={() => {
              setShowProfile(false);
              void scanLibrary();
            }}
            className="sbp-setting-btn px-6 py-2 text-[13px] font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Rescan</span>
          </button>
        </div>

        <div className="bg-[#1e242d] rounded-[2px] px-5 py-3.5 flex items-center justify-between">
          <div className="text-[14px] text-[#c4cbd4]">
            MegaBox <span className="text-white font-semibold">v{bootstrap.version}</span> · {bootstrap.target_platform}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              data-focusable="true"
              onClick={() => void kioskLock()}
              className="sbp-setting-btn px-5 py-2 text-[13px] font-medium cursor-pointer"
            >
              {bootstrap.kiosk.locked ? "Kiosk Locked" : "Lock Kiosk"}
            </button>
            <button
              type="button"
              data-focusable="true"
              onClick={() => setShowProfile(false)}
              className="sbp-setting-btn px-5 py-2 text-[13px] font-medium cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
