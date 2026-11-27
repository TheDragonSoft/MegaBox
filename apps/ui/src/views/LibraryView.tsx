import { ArrowUpDown, Plus, RefreshCw, X } from "lucide-react";
import type { GameSortBy } from "../bindings";
import { ArtworkImg } from "../components/ArtworkImg";
import { GlyphBadge } from "../components/GlyphIcon";
import { LIBRARY_TABS, useMegaBoxStore } from "../store/useMegaBoxStore";

const SORT_OPTIONS: ReadonlyArray<{ id: GameSortBy; label: string }> = [
  { id: "title_asc", label: "Alphabetical" },
  { id: "last_played_desc", label: "Recent" },
  { id: "playtime_desc", label: "Hours Played" },
  { id: "recently_added_desc", label: "Date Added" },
];

/**
 * Exact Steam Big Picture Library view:
 * - Clean LB/RB centered pill/underline category bar directly beneath the top status strip.
 * - Edge-to-edge 2:3 vertical posters with zero redundant overlay text & crisp white Steam focus frame.
 */
export function LibraryView() {
  const games = useMegaBoxStore((s) => s.games);
  const bootstrap = useMegaBoxStore((s) => s.bootstrap);
  const libraryTab = useMegaBoxStore((s) => s.libraryTab);
  const librarySort = useMegaBoxStore((s) => s.librarySort);
  const selectedCollectionId = useMegaBoxStore((s) => s.selectedCollectionId);
  const searchQuery = useMegaBoxStore((s) => s.searchQuery);
  const scanning = useMegaBoxStore((s) => s.scanning);

  const setLibraryTab = useMegaBoxStore((s) => s.setLibraryTab);
  const setLibrarySort = useMegaBoxStore((s) => s.setLibrarySort);
  const openCollection = useMegaBoxStore((s) => s.openCollection);
  const setSearchQuery = useMegaBoxStore((s) => s.setSearchQuery);
  const setFocusedCard = useMegaBoxStore((s) => s.setFocusedCard);
  const openGameDetails = useMegaBoxStore((s) => s.openGameDetails);
  const setShowAddGame = useMegaBoxStore((s) => s.setShowAddGame);
  const scanLibrary = useMegaBoxStore((s) => s.scanLibrary);

  const currentSortLabel =
    SORT_OPTIONS.find((s) => s.id === librarySort)?.label ?? "Alphabetical";

  const cycleSort = () => {
    const idx = SORT_OPTIONS.findIndex((s) => s.id === librarySort);
    const next = SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length].id;
    void setLibrarySort(next);
  };

  return (
    <div
      data-testid="library-view"
      className="h-full pt-[44px] flex flex-col bg-[#0e141b] overflow-hidden"
    >
      {/* Steam Big Picture LB/RB Category Header */}
      <div className="px-7 pt-3 pb-3 bg-[#121820] border-b border-white/8 shrink-0 space-y-2.5">
        <div className="flex items-center justify-between gap-4">
          <span className="shrink-0 opacity-85">
            <GlyphBadge button="page_prev" />
          </span>

          <div className="flex items-center gap-1.5 overflow-x-auto mb-no-scrollbar">
            {LIBRARY_TABS.map((tab) => {
              const active = libraryTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-focusable="true"
                  data-focus-row="library-tabs"
                  data-testid={`library-tab-${tab.id}`}
                  onClick={() => void setLibraryTab(tab.id)}
                  className={`sbp-pill-tab px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.06em] whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-[#2c333e] text-white"
                      : "bg-transparent text-[#9aa3ae] hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span className="shrink-0 opacity-85">
            <GlyphBadge button="page_next" />
          </span>
        </div>

        <div className="flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-[#9aa3ae] font-semibold uppercase tracking-wider text-[11px]">
              {games.length} {games.length === 1 ? "game" : "games"}
            </span>
            {searchQuery && (
              <button
                type="button"
                data-focusable="true"
                data-focus-row="library-subbar"
                onClick={() => void setSearchQuery("")}
                className="sbp-white-focus inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] bg-[#242c38] text-[#66c0f4] font-semibold cursor-pointer"
              >
                <span>Filter: &ldquo;{searchQuery}&rdquo;</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {libraryTab === "collections" && bootstrap && (
              <div className="flex items-center gap-1.5">
                {bootstrap.collections.map((col) => {
                  const active = selectedCollectionId === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      data-focusable="true"
                      data-focus-row="library-subbar"
                      onClick={() => void openCollection(col.id)}
                      className={`sbp-white-focus px-3 py-1 rounded-[2px] font-semibold cursor-pointer ${
                        active ? "bg-[#1a9fff] text-white" : "bg-[#242a34] text-[#c7d0db]"
                      }`}
                    >
                      {col.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-focusable="true"
              data-focus-row="library-subbar"
              data-testid="library-sort-btn"
              onClick={cycleSort}
              className="sbp-setting-btn px-3.5 py-1.5 text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort: {currentSortLabel}</span>
            </button>

            <button
              type="button"
              data-focusable="true"
              data-focus-row="library-subbar"
              data-testid="library-add-game-btn"
              onClick={() => setShowAddGame(true)}
              className="sbp-setting-btn px-3.5 py-1.5 text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Game</span>
            </button>
          </div>
        </div>
      </div>

      {/* Crisp 2:3 Steam Big Picture Poster Grid */}
      <div className="flex-1 overflow-y-auto mb-no-scrollbar px-8 py-6">
        {games.length === 0 ? (
          <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center gap-4">
            <div className="text-lg font-bold text-white">No games in this view</div>
            <p className="text-sm text-[#8e98a6] max-w-md">
              {searchQuery
                ? `No matches for "${searchQuery}". Clear the search filter or add a custom game.`
                : "Scan your PC storefronts or add any custom game executable or ROM."}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                data-focusable="true"
                data-focus-default="true"
                onClick={() => setShowAddGame(true)}
                className="sbp-game-play px-6 py-2.5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Custom Game</span>
              </button>
              <button
                type="button"
                data-focusable="true"
                onClick={() => void scanLibrary()}
                className="sbp-setting-btn px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${scanning ? "animate-spin" : ""}`} />
                <span>Scan Libraries</span>
              </button>
            </div>
          </div>
        ) : (
          <div
            data-testid="library-poster-grid"
            className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-4 pb-8"
          >
            {games.map((card, idx) => (
              <button
                key={card.game.id}
                type="button"
                data-focusable="true"
                data-focus-default={idx === 0 ? "true" : undefined}
                data-testid={`game-card-${card.game.id}`}
                aria-label={card.game.title}
                title={card.game.title}
                onFocus={() => setFocusedCard(card)}
                onMouseEnter={() => setFocusedCard(card)}
                onClick={() => void openGameDetails(card.game.id)}
                className="sbp-poster aspect-[2/3] w-full overflow-hidden bg-[#1a2029] text-left cursor-pointer"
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
      </div>
    </div>
  );
}
