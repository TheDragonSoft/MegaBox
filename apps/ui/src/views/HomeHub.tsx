import { useState } from "react";
import { Gamepad2, Keyboard, Play, Plus, RefreshCw } from "lucide-react";
import type { GameCard_Serialize } from "../bindings";
import { ArtworkImg } from "../components/ArtworkImg";
import { GlyphBadge } from "../components/GlyphIcon";
import { useMegaBoxStore } from "../store/useMegaBoxStore";

type HomeSubTab = "whats_new" | "favorites" | "custom" | "collections";

const HOME_TABS: ReadonlyArray<{ id: HomeSubTab; label: string }> = [
  { id: "whats_new", label: "What's New" },
  { id: "favorites", label: "Favorites" },
  { id: "custom", label: "Non-Steam" },
  { id: "collections", label: "Collections" },
];

function formatPlaytimeStat(card: GameCard_Serialize): string {
  const secs = card.game.playtime_secs ?? 0;
  if (secs <= 0) return "READY TO PLAY";
  const hrs = secs / 3600;
  if (hrs >= 1) return `PLAYTIME: ${hrs.toFixed(1)} HRS`;
  return `PLAYTIME: ${Math.max(1, Math.round(secs / 60))} MIN`;
}

function formatShortDate(unixSecs: number | null): string {
  if (!unixSecs) return "In Library";
  try {
    return new Date(unixSecs * 1000).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "In Library";
  }
}

/**
 * Exact 1:1 recreation of Steam Big Picture Home (`Screenshot 143356.png`, `143408.png`, `143423.png`).
 */
export function HomeHub() {
  const recentGames = useMegaBoxStore((s) => s.recentGames);
  const favoriteGames = useMegaBoxStore((s) => s.favoriteGames);
  const customGames = useMegaBoxStore((s) => s.customGames);
  const bootstrap = useMegaBoxStore((s) => s.bootstrap);
  const collectionGamesMap = useMegaBoxStore((s) => s.collectionGamesMap);
  const focusedCard = useMegaBoxStore((s) => s.focusedCard);
  const scanning = useMegaBoxStore((s) => s.scanning);

  const setFocusedCard = useMegaBoxStore((s) => s.setFocusedCard);
  const openGameDetails = useMegaBoxStore((s) => s.openGameDetails);
  const openCollection = useMegaBoxStore((s) => s.openCollection);
  const setShowAddGame = useMegaBoxStore((s) => s.setShowAddGame);
  const scanLibrary = useMegaBoxStore((s) => s.scanLibrary);

  const [subTab, setSubTab] = useState<HomeSubTab>("whats_new");
  const heroCard = focusedCard ?? recentGames[0] ?? null;
  const focusedRecentId = heroCard?.game.id ?? recentGames[0]?.game.id ?? null;

  return (
    <div
      data-testid="home-hub-view"
      className="relative h-full overflow-y-auto mb-no-scrollbar bg-[#0e141b]"
    >
      {/* Full-bleed ambient hero color wash matching 143356 */}
      <div className="fixed inset-x-0 top-0 h-[58vh] pointer-events-none z-0 overflow-hidden">
        {heroCard && (
          <div
            key={heroCard.game.id}
            className="w-full h-full opacity-50 transition-opacity duration-500 scale-105 blur-[4px]"
          >
            <ArtworkImg
              sources={[heroCard.artwork.hero, heroCard.artwork.header, heroCard.artwork.cover]}
              alt=""
              hideFallback
              className="w-full h-full object-cover object-center"
            />
          </div>
        )}
        <div className="absolute inset-0 sbp-home-ambient" />
      </div>

      <div className="relative z-10 pt-[52px] pb-14">
        {/* Recent Games Carousel Section (exact geometry of 143356 & 143408) */}
        {recentGames.length > 0 ? (
          <section className="px-7">
            <div className="text-[19px] font-semibold text-[#d2d7df] mb-2.5 pl-1 tracking-tight">
              Recent Games
            </div>

            <div className="flex items-start gap-3.5 overflow-x-auto mb-no-scrollbar pt-3 pb-4 px-4 -mx-4">
              {recentGames.map((card, idx) => {
                const isLead = idx === 0;
                const isFocused = card.game.id === focusedRecentId;
                const isEmulated = card.source_kinds.includes("emulator");
                return (
                  <div
                    key={card.game.id}
                    className={`shrink-0 flex flex-col ${
                      isLead
                        ? "w-[41vw] max-w-[780px] min-w-[440px]"
                        : "w-[22.5vh] max-w-[248px] min-w-[162px]"
                    }`}
                  >
                    <button
                      type="button"
                      data-focusable="true"
                      data-focus-row="home-recent"
                      data-focus-default={isLead ? "true" : undefined}
                      data-focused={isFocused ? "true" : undefined}
                      data-testid={
                        isLead
                          ? `home-lead-card-${card.game.id}`
                          : `home-card-recent-${card.game.id}`
                      }
                      onFocus={() => setFocusedCard(card)}
                      onMouseEnter={() => setFocusedCard(card)}
                      onClick={() => void openGameDetails(card.game.id)}
                      className="sbp-poster w-full h-[34vh] min-h-[244px] max-h-[372px] overflow-hidden bg-[#1a2029] text-left cursor-pointer"
                    >
                      <ArtworkImg
                        sources={
                          isLead
                            ? [card.artwork.header, card.artwork.hero, card.artwork.cover]
                            : [card.artwork.cover, card.artwork.header, card.artwork.hero]
                        }
                        alt={card.game.title}
                        title={card.game.title}
                        subtitle={card.platform_name}
                        className="w-full h-full object-cover"
                      />
                      {/* Subtle controller / keyboard badge in bottom-right of focused card (143356, 143408) */}
                      {isFocused && (
                        <span className="absolute bottom-2 right-2 w-7 h-7 rounded-[3px] bg-black/75 flex items-center justify-center text-white/95">
                          {isEmulated || card.source_kinds.includes("steam") ? (
                            <Gamepad2 className="w-4 h-4" />
                          ) : (
                            <Keyboard className="w-4 h-4" />
                          )}
                        </span>
                      )}
                    </button>

                    {/* Exact Steam Big Picture focused caption directly underneath the focused card */}
                    <div
                      className={`mt-2.5 min-h-[44px] transition-opacity duration-150 ${
                        isFocused ? "opacity-100" : "opacity-0 pointer-events-none"
                      }`}
                    >
                      <div
                        data-testid={isFocused ? "home-spotlight-title" : undefined}
                        className="text-[18px] font-bold text-white leading-tight truncate"
                      >
                        {card.game.title}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9aa3ae] truncate">
                        <Play className="w-2.5 h-2.5 fill-[#59bf40] text-[#59bf40] shrink-0" />
                        <span>{formatPlaytimeStat(card)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : (
          <section className="px-10 py-14 max-w-2xl space-y-4">
            <h1
              data-testid="home-spotlight-title"
              className="text-3xl font-bold text-white"
            >
              No Games in Library Yet
            </h1>
            <p className="text-sm text-[#9aa3ae]">
              Scan your installed Steam, Epic, GOG, or Xbox games automatically, or add any custom
              PC executable or emulated ROM.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                data-focusable="true"
                data-focus-default="true"
                onClick={() => void scanLibrary()}
                className="sbp-game-play px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${scanning ? "animate-spin" : ""}`} />
                <span>{scanning ? "Scanning..." : "Scan Installed Games"}</span>
              </button>
              <button
                type="button"
                data-focusable="true"
                onClick={() => setShowAddGame(true)}
                className="sbp-setting-btn px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Custom Game</span>
              </button>
            </div>
          </section>
        )}

        {/* Centered Steam Big Picture Pill Tab Row (`143356`, `143423`, `143427`) */}
        <div className="px-7 mt-2 mb-5 flex items-center justify-between">
          <span className="opacity-85">
            <GlyphBadge button="page_prev" />
          </span>

          <div className="flex items-center gap-2">
            {HOME_TABS.map((tab) => {
              const active = subTab === tab.id;
              const badgeCount =
                tab.id === "favorites"
                  ? favoriteGames.length
                  : tab.id === "custom"
                    ? customGames.length
                    : null;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-focusable="true"
                  data-focus-row="home-subtabs"
                  data-testid={`home-subtab-${tab.id}`}
                  onClick={() => setSubTab(tab.id)}
                  className={`sbp-pill-tab px-5 py-2 text-[12px] font-bold uppercase tracking-[0.06em] inline-flex items-center gap-2 cursor-pointer ${
                    active
                      ? "bg-[#2c333e] text-white"
                      : "bg-transparent text-[#c8cfd8] hover:text-white"
                  }`}
                >
                  <span>{tab.label}</span>
                  {badgeCount !== null && badgeCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#388d42] text-white text-[10px] font-extrabold leading-none">
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <span className="opacity-85">
            <GlyphBadge button="page_next" />
          </span>
        </div>

        {/* Lower Feed matching 143423 ("What's New" cards + "Recently updated on this device") */}
        <section className="px-7 space-y-7">
          {subTab === "whats_new" && (
            <>
              <div className="flex gap-4 overflow-x-auto mb-no-scrollbar pb-2 px-1 -mx-1">
                {recentGames.slice(0, 6).map((card) => (
                  <div key={card.game.id} className="shrink-0 w-[320px]">
                    <div className="text-[12px] text-[#8d96a3] mb-1.5">
                      {formatShortDate(card.game.last_played_at)}
                    </div>
                    <button
                      type="button"
                      data-focusable="true"
                      data-focus-row="home-feed-top"
                      onClick={() => void openGameDetails(card.game.id)}
                      className="sbp-poster w-full bg-[#242a34] overflow-hidden text-left cursor-pointer block"
                    >
                      <div className="w-full h-[150px] bg-[#171d25] overflow-hidden">
                        <ArtworkImg
                          sources={[card.artwork.header, card.artwork.hero, card.artwork.cover]}
                          alt={card.game.title}
                          title={card.game.title}
                          subtitle={card.platform_name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-3.5 space-y-2">
                        <div className="text-[14px] font-semibold text-white truncate">
                          {card.game.title}
                        </div>
                        <div className="text-[12px] text-[#98a1ae] truncate">
                          {card.platform_name} · {formatPlaytimeStat(card)}
                        </div>
                      </div>
                    </button>
                  </div>
                ))}
              </div>

              {/* Compact "Recently added on this device" strip matching 143423 */}
              <div className="space-y-3">
                <h2 className="text-[17px] font-bold text-white">Installed on this device</h2>
                <div className="flex gap-3.5 overflow-x-auto mb-no-scrollbar pb-2 px-1 -mx-1">
                  <button
                    type="button"
                    data-focusable="true"
                    data-focus-row="home-feed-installed"
                    data-testid="home-add-custom-game-tile"
                    onClick={() => setShowAddGame(true)}
                    className="sbp-poster shrink-0 w-[290px] p-4 bg-[#242a34] hover:bg-[#2c3440] text-left flex flex-col justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-[2px] bg-[#59bf40]/20 text-[#59bf40] flex items-center justify-center shrink-0">
                        <Plus className="w-5 h-5" />
                      </span>
                      <span className="text-[14px] font-semibold text-white truncate">
                        Add Custom Game or ROM
                      </span>
                    </div>
                    <div className="text-[12px] text-[#9aa3ae]">
                      Browse .exe, shortcut, or emulator ROM
                    </div>
                  </button>

                  {recentGames.slice(0, 6).map((card) => (
                    <button
                      key={`inst-${card.game.id}`}
                      type="button"
                      data-focusable="true"
                      data-focus-row="home-feed-installed"
                      onClick={() => void openGameDetails(card.game.id)}
                      className="sbp-poster shrink-0 w-[290px] p-4 bg-[#242a34] hover:bg-[#2c3440] text-left flex flex-col justify-between gap-4 cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[2px] overflow-hidden bg-[#151a22] shrink-0">
                          <ArtworkImg
                            sources={[card.artwork.cover, card.artwork.header]}
                            alt={card.game.title}
                            title={card.game.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="text-[14px] font-semibold text-white truncate">
                          {card.game.title}
                        </span>
                      </div>
                      <div className="text-[12px] text-[#9aa3ae] truncate">
                        {card.platform_name} · {card.target_count} launch{" "}
                        {card.target_count === 1 ? "target" : "targets"}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {subTab === "favorites" && (
            <div className="flex gap-4 overflow-x-auto mb-no-scrollbar pb-2 px-1 -mx-1">
              {favoriteGames.length === 0 ? (
                <div className="text-sm text-[#8e98a6] py-6">
                  No favorites yet. Press Options / Gear on any game to add it to Favorites.
                </div>
              ) : (
                favoriteGames.map((card) => (
                  <button
                    key={card.game.id}
                    type="button"
                    data-focusable="true"
                    data-focus-row="home-feed-top"
                    onClick={() => void openGameDetails(card.game.id)}
                    className="sbp-poster shrink-0 w-[180px] aspect-[2/3] overflow-hidden bg-[#1d232c] cursor-pointer"
                  >
                    <ArtworkImg
                      sources={[card.artwork.cover, card.artwork.header, card.artwork.hero]}
                      alt={card.game.title}
                      title={card.game.title}
                      subtitle={card.platform_name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))
              )}
            </div>
          )}

          {subTab === "custom" && (
            <div className="flex gap-4 overflow-x-auto mb-no-scrollbar pb-2 px-1 -mx-1">
              <button
                type="button"
                data-focusable="true"
                data-focus-row="home-feed-top"
                onClick={() => setShowAddGame(true)}
                className="sbp-poster shrink-0 w-[180px] aspect-[2/3] bg-[#1d232c] border border-dashed border-white/20 flex flex-col items-center justify-center gap-3 px-4 text-center cursor-pointer"
              >
                <Plus className="w-8 h-8 text-[#1a9fff]" />
                <span className="text-xs font-bold text-white">Add Custom Game</span>
              </button>
              {customGames.map((card) => (
                <button
                  key={card.game.id}
                  type="button"
                  data-focusable="true"
                  data-focus-row="home-feed-top"
                  onClick={() => void openGameDetails(card.game.id)}
                  className="sbp-poster shrink-0 w-[180px] aspect-[2/3] overflow-hidden bg-[#1d232c] cursor-pointer"
                >
                  <ArtworkImg
                    sources={[card.artwork.cover, card.artwork.header, card.artwork.hero]}
                    alt={card.game.title}
                    title={card.game.title}
                    subtitle={card.platform_name}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {subTab === "collections" && bootstrap && (
            <div className="flex gap-4 overflow-x-auto mb-no-scrollbar pb-2 px-1 -mx-1">
              {bootstrap.collections.map((col) => {
                const count = (collectionGamesMap[col.id] ?? []).length;
                return (
                  <button
                    key={col.id}
                    type="button"
                    data-focusable="true"
                    data-focus-row="home-feed-top"
                    onClick={() => void openCollection(col.id)}
                    className="sbp-poster shrink-0 w-[280px] h-[126px] bg-[#242a34] p-5 text-left flex flex-col justify-between cursor-pointer"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#66c0f4]">
                      {col.kind === "smart" ? "Dynamic Collection" : "Collection"}
                    </div>
                    <div>
                      <div className="text-[17px] font-bold text-white truncate">{col.name}</div>
                      <div className="text-[12px] text-[#9aa3ae] mt-0.5">{count} games</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
