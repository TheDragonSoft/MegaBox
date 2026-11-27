import { useState } from "react";
import { ChevronRight, FolderOpen, Gamepad2, Play, Save, Settings } from "lucide-react";
import type { MediaAssetKind } from "../bindings";
import { ArtworkImg } from "../components/ArtworkImg";
import { api } from "../ipc/client";
import { useMegaBoxStore } from "../store/useMegaBoxStore";

type DetailsTab = "activity" | "versions" | "artwork" | "info";
type PropTab = "general" | "versions" | "files" | "controller" | "artwork" | "customization";

function formatPlaytime(secs: number | null | undefined): string {
  if (!secs) return "—";
  const hrs = secs / 3600;
  return hrs >= 1 ? `${hrs.toFixed(1)} hours` : `${Math.max(1, Math.round(secs / 60))} mins`;
}

function formatLastPlayed(unixSecs: number | null): string {
  if (!unixSecs) return "—";
  try {
    return new Date(unixSecs * 1000).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

const ARTWORK_SLOTS: ReadonlyArray<{
  kind: MediaAssetKind;
  label: string;
  desc: string;
}> = [
  { kind: "box_front", label: "Vertical Poster Cover", desc: "Shown in Library grid & Home shelves (600 × 900)" },
  { kind: "header", label: "Wide Recent Capsule", desc: "Shown on Home Recent #1 hero tile (460 × 215)" },
  { kind: "hero", label: "Hero Background Banner", desc: "Full-bleed banner at top of Game Page (1920 × 620)" },
  { kind: "clear_logo", label: "Clear Logo Overlay", desc: "Transparent PNG logo anchored on top of Hero Banner" },
];

/**
 * Exact 1:1 recreation of Steam Big Picture Game Details (`143451`, `143503`, `143623`),
 * Centered Game Context Menu (`143627`), and Full-Screen 2-Pane Properties (`143636`–`143703`).
 */
export function GameDetailsView() {
  const details = useMegaBoxStore((s) => s.selectedGameDetails);
  const showContextMenu = useMegaBoxStore((s) => s.showGameContextMenu);
  const showProperties = useMegaBoxStore((s) => s.showGameProperties);

  const setShowGameContextMenu = useMegaBoxStore((s) => s.setShowGameContextMenu);
  const setShowGameProperties = useMegaBoxStore((s) => s.setShowGameProperties);
  const launchGame = useMegaBoxStore((s) => s.launchGame);
  const toggleFavorite = useMegaBoxStore((s) => s.toggleFavorite);
  const toggleHidden = useMegaBoxStore((s) => s.toggleHidden);
  const selectLaunchTarget = useMegaBoxStore((s) => s.selectLaunchTarget);
  const updateMetadata = useMegaBoxStore((s) => s.updateMetadata);
  const setGameArtwork = useMegaBoxStore((s) => s.setGameArtwork);
  const removeGame = useMegaBoxStore((s) => s.removeGame);

  const [tab, setTab] = useState<DetailsTab>("activity");
  const [propTab, setPropTab] = useState<PropTab>("general");
  const [confirmRemove, setConfirmRemove] = useState(false);

  const [title, setTitle] = useState("");
  const [year, setYear] = useState("");
  const [developer, setDeveloper] = useState("");
  const [publisher, setPublisher] = useState("");
  const [genres, setGenres] = useState("");
  const [description, setDescription] = useState("");
  const [lockFields, setLockFields] = useState(true);
  const [manualArtPaths, setManualArtPaths] = useState<Partial<Record<MediaAssetKind, string>>>({});

  if (!details) return null;
  const { game, targets, platform_name, artwork } = details;
  const activeTarget = targets.find((t) => t.id === game.default_target_id) ?? targets[0] ?? null;

  const openPropertiesAt = (initialTab: PropTab) => {
    setTitle(game.title);
    setYear(game.release_year?.toString() ?? "");
    setDeveloper(game.developer ?? "");
    setPublisher(game.publisher ?? "");
    setGenres(game.genres.join(", "));
    setDescription(game.description ?? "");
    setPropTab(initialTab);
    setShowGameProperties(true);
  };

  const handleBrowseArtwork = async (kind: MediaAssetKind) => {
    const picked = await api.pickFile("image");
    if (picked) {
      await setGameArtwork(game.id, kind, picked);
    }
  };

  const saveMetadata = async () => {
    const parsedYear = year.trim() ? Number(year.trim()) : null;
    await updateMetadata(game.id, {
      title: title.trim() || null,
      release_year: parsedYear && Number.isFinite(parsedYear) ? parsedYear : null,
      developer: developer.trim() || null,
      publisher: publisher.trim() || null,
      description: description.trim() || null,
      genres: genres
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean),
      lock_edited_fields: lockFields,
    });
  };

  // Full-Screen 2-Pane SteamOS Properties View (`143636`–`143703`)
  if (showProperties) {
    const propItems: ReadonlyArray<{ id: PropTab; label: string }> = [
      { id: "general", label: "General" },
      { id: "versions", label: "Game Versions & Targets" },
      { id: "files", label: "Installed Files" },
      { id: "controller", label: "Controller" },
      { id: "artwork", label: "Custom Artwork" },
      { id: "customization", label: "Customization" },
    ];

    return (
      <div
        data-testid="game-properties-view"
        data-focus-scope="modal"
        className="fixed inset-x-0 top-[44px] bottom-[40px] z-30 flex bg-[#11151b]"
      >
        {/* Left 20% Sidebar matching 143636–143703 */}
        <aside className="w-[21%] min-w-[230px] max-w-[320px] bg-[#23272e] pt-7 pb-6 flex flex-col">
          <div className="px-6 mb-5 text-[18px] font-extrabold uppercase tracking-tight text-white truncate">
            {game.title}
          </div>
          <nav className="flex flex-col">
            {propItems.map((item) => (
              <button
                key={item.id}
                type="button"
                data-focusable="true"
                data-focus-default={propTab === item.id ? "true" : undefined}
                data-active={propTab === item.id ? "true" : undefined}
                data-testid={`prop-tab-${item.id}`}
                onClick={() => setPropTab(item.id)}
                className="sbp-sidebar-item w-full text-left px-6 py-3 text-[14.5px] text-[#c4cbd4] hover:text-white cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Right 80% Content Pane */}
        <div className="flex-1 overflow-y-auto mb-no-scrollbar px-12 py-8">
          <div className="max-w-4xl space-y-5">
            {propTab === "general" && (
              <>
                <h1 className="text-[24px] font-bold text-white">General</h1>

                <div className="sbp-setting-row px-5 py-4 flex items-center justify-between">
                  <div>
                    <div className="text-[14px] font-medium text-white">Favorite in Library</div>
                    <div className="text-[12px] text-[#8d96a3]">Pin this game to your Favorites tab</div>
                  </div>
                  <button
                    type="button"
                    data-focusable="true"
                    onClick={() => void toggleFavorite(game.id)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                      game.favorite ? "bg-[#1a9fff]" : "bg-[#3b424d]"
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                        game.favorite ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="sbp-setting-row px-5 py-4 flex items-center justify-between">
                  <div>
                    <div className="text-[14px] font-medium text-white">Hide Game from Library</div>
                    <div className="text-[12px] text-[#8d96a3]">Hidden titles require Kiosk unlock to view</div>
                  </div>
                  <button
                    type="button"
                    data-focusable="true"
                    onClick={() => void toggleHidden(game.id)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                      game.hidden ? "bg-[#1a9fff]" : "bg-[#3b424d]"
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                        game.hidden ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="pt-2 space-y-2">
                  <div className="text-[14px] font-semibold text-white">Active Launch Source</div>
                  <div className="text-[12px] text-[#8d96a3]">
                    {activeTarget ? `${activeTarget.label} (${activeTarget.source.kind})` : "—"}
                  </div>
                </div>
              </>
            )}

            {propTab === "versions" && (
              <>
                <h1 className="text-[24px] font-bold text-white">Game Versions &amp; Targets</h1>
                <div className="text-[13px] text-[#8d96a3]">
                  Choose which storefront install, disc image, or region ROM launches when you press Play.
                </div>
                <div className="bg-[#1a1f27] rounded-[2px] overflow-hidden">
                  <div className="px-5 py-2.5 bg-[#252c37] flex justify-between text-[11px] font-bold uppercase tracking-wider text-[#b8bec7]">
                    <span>Name &amp; Source</span>
                    <span>Status</span>
                  </div>
                  {targets.map((t) => {
                    const selected = t.id === activeTarget?.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        data-focusable="true"
                        data-testid={`prop-target-${t.id}`}
                        onClick={() => void selectLaunchTarget(game.id, t.id)}
                        className={`sbp-white-focus w-full px-5 py-3.5 flex items-center justify-between text-left border-t border-white/5 cursor-pointer ${
                          selected ? "border-l-[3px] border-l-[#1a9fff] bg-[#1e2633]" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <span
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              selected ? "border-[#1a9fff]" : "border-[#6f7885]"
                            }`}
                          >
                            {selected && <span className="w-2 h-2 rounded-full bg-[#1a9fff]" />}
                          </span>
                          <div>
                            <div className="text-[14px] font-semibold">{t.label}</div>
                            <div className="text-[12px] opacity-70">{t.source.kind.toUpperCase()}</div>
                          </div>
                        </div>
                        <span className="text-[12px] opacity-75">
                          {t.installed ? "Installed" : "Not Installed"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {propTab === "files" && (
              <>
                <h1 className="text-[24px] font-bold text-white">Installed Files</h1>
                <div className="text-[13px] text-[#9aa3ae]">
                  Platform: <span className="text-[#1a9fff] font-semibold">{platform_name}</span>
                </div>
                <div className="sbp-setting-row px-5 py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-white">Remove this game from MegaBox Library</div>
                    <div className="text-[12px] text-[#8d96a3] truncate">
                      Removes the entry from MegaBox only (never deletes your game files on disk).
                    </div>
                  </div>
                  {confirmRemove ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-focusable="true"
                        onClick={() => void removeGame(game.id)}
                        className="sbp-white-focus px-4 py-2 rounded-[2px] bg-rose-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Confirm Remove
                      </button>
                      <button
                        type="button"
                        data-focusable="true"
                        onClick={() => setConfirmRemove(false)}
                        className="sbp-setting-btn px-4 py-2 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => setConfirmRemove(true)}
                      className="sbp-setting-btn px-4 py-2 text-[13px] font-medium shrink-0 cursor-pointer"
                    >
                      Remove from Library
                    </button>
                  )}
                </div>
              </>
            )}

            {propTab === "controller" && (
              <>
                <h1 className="text-[24px] font-bold text-white">Controller</h1>
                <p className="text-[13px] text-[#9aa3ae]">
                  MegaBox pauses its own gamepad daemon automatically while {game.title} is running
                  so your Xbox, PlayStation, or Switch controller goes directly to the game with
                  zero double-input.
                </p>
                <div className="bg-[#1a1f27] rounded-[2px] p-5 space-y-2 text-[13px]">
                  {[
                    ["Xbox Controller (XInput)", "Enabled · native support"],
                    ["PlayStation (DualSense / DS4)", "Enabled · WebView2 Gamepad API"],
                    ["Nintendo Switch Pro", "Enabled · Nintendo A/B layout"],
                    ["In-Game Input Pause", "Active automatically on launch"],
                  ].map(([name, status]) => (
                    <div key={name} className="flex items-center justify-between py-1">
                      <span className="text-[#c4cbd4]">{name}</span>
                      <span className="text-white font-medium">{status}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {propTab === "artwork" && (
              <>
                <h1 className="text-[24px] font-bold text-white">Custom Artwork</h1>
                <p className="text-[13px] text-[#9aa3ae]">
                  Pick custom PNG, JPG, or WebP images from Windows. Selected art is copied into
                  your MegaBox Media Root and locked so future scans never overwrite it.
                </p>
                <div className="space-y-3">
                  {ARTWORK_SLOTS.map((slot) => (
                    <div key={slot.kind} className="sbp-setting-row px-5 py-4 space-y-3">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <div className="text-[14px] font-semibold text-white">{slot.label}</div>
                          <div className="text-[12px] text-[#8d96a3]">{slot.desc}</div>
                        </div>
                        <button
                          type="button"
                          data-focusable="true"
                          data-testid={`browse-art-${slot.kind}`}
                          onClick={() => void handleBrowseArtwork(slot.kind)}
                          className="sbp-setting-btn px-4 py-2 text-[13px] font-medium inline-flex items-center gap-2 shrink-0 cursor-pointer"
                        >
                          <FolderOpen className="w-4 h-4" />
                          <span>Browse Image...</span>
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <input
                          value={manualArtPaths[slot.kind] ?? ""}
                          onChange={(e) =>
                            setManualArtPaths((prev) => ({ ...prev, [slot.kind]: e.target.value }))
                          }
                          placeholder="Or paste image file path..."
                          className="flex-1 px-3 py-2 bg-[#2a303a] rounded-[2px] text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const p = manualArtPaths[slot.kind]?.trim();
                            if (p) {
                              void setGameArtwork(game.id, slot.kind, p);
                              setManualArtPaths((prev) => ({ ...prev, [slot.kind]: "" }));
                            }
                          }}
                          className="sbp-setting-btn px-4 py-2 text-xs font-semibold cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {propTab === "customization" && (
              <>
                <h1 className="text-[24px] font-bold text-white">Customization</h1>
                <div className="sbp-setting-row p-5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="space-y-1.5">
                      <span className="text-[13px] text-[#c4cbd4]">Display Title</span>
                      <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#2a303a] rounded-[2px] text-sm text-white focus:outline-none"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-[13px] text-[#c4cbd4]">Release Year</span>
                      <input
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        placeholder="e.g. 2024"
                        className="w-full px-3.5 py-2.5 bg-[#2a303a] rounded-[2px] text-sm text-white focus:outline-none"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-[13px] text-[#c4cbd4]">Developer</span>
                      <input
                        value={developer}
                        onChange={(e) => setDeveloper(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#2a303a] rounded-[2px] text-sm text-white focus:outline-none"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-[13px] text-[#c4cbd4]">Publisher</span>
                      <input
                        value={publisher}
                        onChange={(e) => setPublisher(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#2a303a] rounded-[2px] text-sm text-white focus:outline-none"
                      />
                    </label>
                  </div>
                  <label className="block space-y-1.5">
                    <span className="text-[13px] text-[#c4cbd4]">Genres (comma-separated)</span>
                    <input
                      value={genres}
                      onChange={(e) => setGenres(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#2a303a] rounded-[2px] text-sm text-white focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-[13px] text-[#c4cbd4]">Description</span>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#2a303a] rounded-[2px] text-sm text-white focus:outline-none"
                    />
                  </label>
                  <div className="flex items-center justify-between pt-2">
                    <label className="inline-flex items-center gap-2 text-xs text-[#b8bec7] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={lockFields}
                        onChange={(e) => setLockFields(e.target.checked)}
                      />
                      <span>Lock manual edits against future scans</span>
                    </label>
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => void saveMetadata()}
                      className="sbp-setting-btn px-5 py-2.5 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>Save Changes</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="game-details-view"
      className="relative h-full overflow-y-auto mb-no-scrollbar bg-[#171920]"
    >
      {/* 45vh Full-Bleed Edge-to-Edge Steam Big Picture Hero Banner (`143451`) */}
      <div className="relative h-[45vh] min-h-[290px] max-h-[480px] w-full overflow-hidden">
        <ArtworkImg
          sources={[artwork.hero, artwork.header, artwork.cover]}
          alt={game.title}
          title={game.title}
          subtitle={platform_name}
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/35 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-transparent to-transparent pointer-events-none" />

        {/* Clear Logo anchored left (`143451`) */}
        <div className="absolute left-8 bottom-8 max-w-[540px]">
          {artwork.logo ? (
            <ArtworkImg
              sources={[artwork.logo]}
              alt={game.title}
              hideFallback
              className="h-28 w-auto max-w-[520px] object-contain object-left drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]"
            />
          ) : (
            <h1 className="text-5xl font-black tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]">
              {game.title}
            </h1>
          )}
        </div>
      </div>

      {/* Steam Big Picture Action Strip (`143451`, `143623`) */}
      <div className="bg-gradient-to-b from-[#232028] via-[#1a1d24] to-[#12161d] px-8 pt-5 pb-12 min-h-[55vh] space-y-6">
        <div className="flex items-center justify-between gap-6">
          <div className="flex items-center gap-8 flex-wrap">
            {/* Wide Rectangular Steam Big Picture Play Button (`143451`) */}
            <button
              type="button"
              data-focusable="true"
              data-focus-default="true"
              data-focus-row="details-action-bar"
              data-testid="details-play-btn"
              onClick={() => void launchGame(game.id, activeTarget?.id ?? null)}
              className="sbp-game-play w-[250px] h-[54px] px-5 inline-flex items-center gap-3.5 text-[16px] font-semibold cursor-pointer"
            >
              <Play className="w-5 h-5 fill-white" />
              <span>Play</span>
            </button>

            {/* Horizontal Stats exactly matching 143451 */}
            <div className="flex items-center gap-7">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9ea6b2]">
                  Last Played
                </div>
                <div className="text-[15px] font-semibold text-white mt-0.5">
                  {formatLastPlayed(game.last_played_at)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9ea6b2]">
                  Play Time
                </div>
                <div className="text-[15px] font-semibold text-white mt-0.5">
                  {formatPlaytime(game.playtime_secs)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9ea6b2]">
                  Controller
                </div>
                <div className="flex items-center gap-1.5 mt-1 text-white">
                  <Gamepad2 className="w-5 h-5" />
                  <Gamepad2 className="w-5 h-5 opacity-80" />
                  <Gamepad2 className="w-5 h-5 opacity-60" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Square Action Buttons: Controller + Gear (`143451`, `143623`) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              data-focusable="true"
              data-focus-row="details-action-bar"
              aria-label="Controller & Launch Versions"
              onClick={() => openPropertiesAt("controller")}
              className="sbp-white-focus w-[48px] h-[48px] rounded-[2px] bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <Gamepad2 className="w-5 h-5" />
            </button>
            <button
              type="button"
              data-focusable="true"
              data-focus-row="details-action-bar"
              data-testid="details-gear-btn"
              aria-label="Game Options & Properties"
              onClick={() => setShowGameContextMenu(true)}
              className="sbp-white-focus w-[48px] h-[48px] rounded-[2px] bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Centered Rounded Pill Sub-Tabs (`143451`, `143503`) */}
        <div className="flex items-center justify-center gap-2 pt-2">
          {(
            [
              { id: "activity", label: "Activity" },
              { id: "versions", label: "Versions" },
              { id: "artwork", label: "Artwork" },
              { id: "info", label: "Game Info" },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-focusable="true"
                data-focus-row="details-pills"
                data-testid={`details-pill-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`sbp-pill-tab px-5 py-2 text-[12px] font-bold uppercase tracking-[0.06em] cursor-pointer ${
                  active
                    ? "bg-white/18 text-white"
                    : "bg-transparent text-[#d0d5dd] hover:text-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="max-w-5xl mx-auto pt-2 space-y-5">
          {tab === "activity" && (
            <>
              <div className="space-y-2">
                <div className="text-[17px] font-bold text-white">Overview</div>
                <div className="bg-white/6 rounded-[2px] p-5 space-y-3">
                  <p className="text-[14px] leading-relaxed text-[#d6dce4]">
                    {game.description ?? "—"}
                  </p>
                  {game.genres.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {game.genres.map((g) => (
                        <span
                          key={g}
                          className="px-2.5 py-1 rounded-[2px] bg-white/10 text-[11px] font-semibold text-[#e2e7ee]"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Launch Targets bar if multiple versions exist (e.g. Steam + GOG or USA + JP) */}
              {targets.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#9ea6b2]">
                    Launch Sources ({targets.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {targets.map((t) => {
                      const selected = t.id === activeTarget?.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          data-focusable="true"
                          data-focus-row="details-targets"
                          data-testid={`target-btn-${t.id}`}
                          onClick={() => void selectLaunchTarget(game.id, t.id)}
                          className={`sbp-white-focus px-4 py-2 rounded-[2px] text-[13px] font-semibold cursor-pointer ${
                            selected
                              ? "bg-[#1a9fff] text-white"
                              : "bg-white/10 text-[#d0d5dd] hover:bg-white/18"
                          }`}
                        >
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Honest Metadata Row (always visible so details-year / details-developer never fabricate) */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-white/6 rounded-[2px] p-4">
                  <div className="text-[11px] uppercase tracking-wider text-[#9ea6b2] font-bold">
                    Release Year
                  </div>
                  <div data-testid="details-year" className="text-[15px] font-semibold text-white mt-1">
                    {game.release_year ?? "—"}
                  </div>
                </div>
                <div className="bg-white/6 rounded-[2px] p-4">
                  <div className="text-[11px] uppercase tracking-wider text-[#9ea6b2] font-bold">
                    Developer
                  </div>
                  <div
                    data-testid="details-developer"
                    className="text-[15px] font-semibold text-white mt-1 truncate"
                  >
                    {game.developer ?? "—"}
                  </div>
                </div>
                <div className="bg-white/6 rounded-[2px] p-4">
                  <div className="text-[11px] uppercase tracking-wider text-[#9ea6b2] font-bold">
                    Publisher
                  </div>
                  <div className="text-[15px] font-semibold text-white mt-1 truncate">
                    {game.publisher ?? "—"}
                  </div>
                </div>
                <div className="bg-white/6 rounded-[2px] p-4">
                  <div className="text-[11px] uppercase tracking-wider text-[#9ea6b2] font-bold">
                    Platform
                  </div>
                  <div className="text-[15px] font-semibold text-[#66c0f4] mt-1 truncate">
                    {platform_name}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === "versions" && (
            <div className="space-y-2.5">
              {targets.map((t) => {
                const selected = t.id === activeTarget?.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-focusable="true"
                    data-testid={`target-btn-${t.id}`}
                    onClick={() => void selectLaunchTarget(game.id, t.id)}
                    className={`sbp-white-focus w-full px-5 py-4 rounded-[2px] flex items-center justify-between text-left cursor-pointer ${
                      selected ? "bg-[#1a9fff]/25 border-l-[3px] border-l-[#1a9fff]" : "bg-white/6"
                    }`}
                  >
                    <div>
                      <div className="text-[15px] font-semibold text-white">{t.label}</div>
                      <div className="text-[12px] text-[#9ea6b2] uppercase">{t.source.kind}</div>
                    </div>
                    <span className="text-[12px] font-bold">
                      {selected ? "Active Default" : "Set Default"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === "artwork" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {ARTWORK_SLOTS.map((slot) => (
                <div key={slot.kind} className="bg-white/6 rounded-[2px] p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[14px] font-semibold text-white">{slot.label}</div>
                    <div className="text-[12px] text-[#9ea6b2]">{slot.desc}</div>
                  </div>
                  <button
                    type="button"
                    data-focusable="true"
                    onClick={() => void handleBrowseArtwork(slot.kind)}
                    className="sbp-setting-btn px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Browse</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === "info" && (
            <div className="bg-white/6 rounded-[2px] p-6 space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-white/8">
                <span className="text-[#9ea6b2]">Canonical ID</span>
                <span className="text-white font-mono text-xs">{game.id}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/8">
                <span className="text-[#9ea6b2]">Release Year</span>
                <span data-testid="details-year" className="text-white font-semibold">
                  {game.release_year ?? "—"}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/8">
                <span className="text-[#9ea6b2]">Developer</span>
                <span data-testid="details-developer" className="text-white font-semibold">
                  {game.developer ?? "—"}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/8">
                <span className="text-[#9ea6b2]">Publisher</span>
                <span className="text-white font-semibold">{game.publisher ?? "—"}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#9ea6b2]">Max Players</span>
                <span className="text-white font-semibold">{game.max_players ?? "—"}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Exact Centered Steam Big Picture Game Context Menu (`Screenshot 143627.png`) */}
      {showContextMenu && (
        <div
          data-testid="game-context-menu"
          data-focus-scope="modal"
          className="fixed inset-x-0 top-[44px] bottom-[40px] z-40 flex flex-col items-center justify-center bg-black/72 backdrop-blur-[8px]"
          onClick={() => setShowGameContextMenu(false)}
        >
          <div
            className="w-[340px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center text-[15px] font-semibold text-white mb-3 tracking-wide">
              {game.title}
            </div>
            <div className="bg-[#1e242d] divide-y divide-[#0e141b] shadow-2xl">
              <button
                type="button"
                data-focusable="true"
                data-focus-default="true"
                onClick={() => {
                  setShowGameContextMenu(false);
                  void toggleFavorite(game.id);
                }}
                className="sbp-white-focus w-full px-5 py-3.5 text-left text-[14px] font-medium text-[#e2e7ee] cursor-pointer"
              >
                {game.favorite ? "Remove from Favorites" : "Add to Favorites"}
              </button>
              <button
                type="button"
                data-focusable="true"
                onClick={() => openPropertiesAt("versions")}
                className="sbp-white-focus w-full px-5 py-3.5 flex items-center justify-between text-[14px] font-medium text-[#e2e7ee] cursor-pointer"
              >
                <span>Launch Version</span>
                <ChevronRight className="w-4 h-4 opacity-70" />
              </button>
              <button
                type="button"
                data-focusable="true"
                onClick={() => openPropertiesAt("artwork")}
                className="sbp-white-focus w-full px-5 py-3.5 flex items-center justify-between text-[14px] font-medium text-[#e2e7ee] cursor-pointer"
              >
                <span>Custom Artwork</span>
                <ChevronRight className="w-4 h-4 opacity-70" />
              </button>
              <button
                type="button"
                data-focusable="true"
                onClick={() => openPropertiesAt("files")}
                className="sbp-white-focus w-full px-5 py-3.5 flex items-center justify-between text-[14px] font-medium text-[#e2e7ee] cursor-pointer"
              >
                <span>Manage</span>
                <ChevronRight className="w-4 h-4 opacity-70" />
              </button>
              <button
                type="button"
                data-focusable="true"
                data-testid="ctx-properties-btn"
                onClick={() => openPropertiesAt("general")}
                className="sbp-white-focus w-full px-5 py-3.5 text-left text-[14px] font-medium text-[#e2e7ee] cursor-pointer"
              >
                Properties...
              </button>
              <button
                type="button"
                data-focusable="true"
                onClick={() => setShowGameContextMenu(false)}
                className="sbp-white-focus w-full px-5 py-3.5 text-left text-[14px] font-medium text-[#e2e7ee] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
