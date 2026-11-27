import { useCallback, useEffect } from "react";
import type { ControllerFamily, InputAction } from "./bindings";
import { AddCustomGameModal } from "./components/AddCustomGameModal";
import { BottomFooterBar } from "./components/BottomFooterBar";
import { KioskPinModal } from "./components/KioskPinModal";
import { LeftMainMenu } from "./components/LeftMainMenu";
import { OnScreenKeyboard } from "./components/OnScreenKeyboard";
import { RightQuickAccess } from "./components/RightQuickAccess";
import { TopStatusBar } from "./components/TopStatusBar";
import {
  activateFocusedElement,
  ensureScopeFocus,
  moveSpatialFocus,
} from "./input/spatialNav";
import { claimInputAction, useHtml5GamepadPoller } from "./input/useGamepadPoller";
import { api } from "./ipc/client";
import { useMegaBoxStore } from "./store/useMegaBoxStore";
import { GameDetailsView } from "./views/GameDetailsView";
import { HomeHub } from "./views/HomeHub";
import { LibraryView } from "./views/LibraryView";
import { OnboardingWizard } from "./views/OnboardingWizard";
import { ProfileView } from "./views/ProfileView";
import { SettingsView } from "./views/SettingsView";

export function App() {
  const init = useMegaBoxStore((s) => s.init);
  const loading = useMegaBoxStore((s) => s.loading);
  const activeTab = useMegaBoxStore((s) => s.activeTab);
  const showDetails = useMegaBoxStore((s) => s.showDetails);
  const showGameContextMenu = useMegaBoxStore((s) => s.showGameContextMenu);
  const showGameProperties = useMegaBoxStore((s) => s.showGameProperties);
  const showSettings = useMegaBoxStore((s) => s.showSettings);
  const showProfile = useMegaBoxStore((s) => s.showProfile);
  const showAddGame = useMegaBoxStore((s) => s.showAddGame);
  const showOsk = useMegaBoxStore((s) => s.showOsk);
  const showOnboarding = useMegaBoxStore((s) => s.showOnboarding);
  const showLeftMenu = useMegaBoxStore((s) => s.showLeftMenu);
  const showQuickAccess = useMegaBoxStore((s) => s.showQuickAccess);
  const pinModal = useMegaBoxStore((s) => s.pinModal);
  const searchQuery = useMegaBoxStore((s) => s.searchQuery);
  const sessionState = useMegaBoxStore((s) => s.sessionState);

  const setShowOsk = useMegaBoxStore((s) => s.setShowOsk);
  const setSearchQuery = useMegaBoxStore((s) => s.setSearchQuery);
  const openPinModal = useMegaBoxStore((s) => s.openPinModal);
  const kioskSetPin = useMegaBoxStore((s) => s.kioskSetPin);
  const kioskUnlock = useMegaBoxStore((s) => s.kioskUnlock);

  useEffect(() => {
    void init();
  }, [init]);

  const dispatchInputAction = useCallback((action: InputAction, family: ControllerFamily) => {
    const store = useMegaBoxStore.getState();
    store.setGlyphFamily(family);

    switch (action) {
      case "up":
      case "down":
      case "left":
      case "right":
        moveSpatialFocus(action);
        break;
      case "confirm":
        activateFocusedElement();
        break;
      case "back":
        if (store.pinModal) store.openPinModal(null);
        else if (store.showTopSearch) store.setShowTopSearch(false);
        else if (store.showOsk) store.setShowOsk(false);
        else if (store.showAddGame) store.setShowAddGame(false);
        else if (store.showGameContextMenu) store.setShowGameContextMenu(false);
        else if (store.showGameProperties) store.setShowGameProperties(false);
        else if (store.showQuickAccess) store.setShowQuickAccess(false);
        else if (store.showLeftMenu) store.setShowLeftMenu(false);
        else if (store.showProfile) store.setShowProfile(false);
        else if (store.showSettings) store.closeSettings();
        else if (store.showDetails) store.closeGameDetails();
        else if (store.activeTab !== "home") store.setTab("home");
        break;
      case "menu":
        store.setShowLeftMenu(!store.showLeftMenu);
        break;
      case "quick_access":
        store.setShowQuickAccess(!store.showQuickAccess);
        break;
      case "view_switch":
        store.setShowTopSearch(!store.showTopSearch);
        break;
      case "favorite":
        if (store.showDetails && !store.showGameProperties) {
          store.setShowGameContextMenu(!store.showGameContextMenu);
        } else if (store.selectedGameId && !store.showAddGame && !store.showSettings) {
          void store.toggleFavorite(store.selectedGameId);
        }
        break;
      case "page_prev":
        if (store.showDetails || store.showAddGame || store.showSettings || store.showOsk) break;
        if (store.activeTab === "library") {
          void store.cycleLibraryTab(-1);
        } else {
          store.setTab("library");
        }
        break;
      case "page_next":
        if (store.showDetails || store.showAddGame || store.showSettings || store.showOsk) break;
        if (store.activeTab === "library") {
          void store.cycleLibraryTab(1);
        } else {
          store.setTab("library");
        }
        break;
      case "guide_chord":
        store.setShowLeftMenu(true);
        break;
    }
  }, []);

  // Layer 1: HTML5 Gamepad API 60fps poller (native in WebView2 & browsers)
  useHtml5GamepadPoller(
    sessionState.status !== "running",
    dispatchInputAction,
    useCallback((family: ControllerFamily, name: string) => {
      useMegaBoxStore.getState().setGlyphFamily(family, name);
    }, []),
  );

  // Layer 2: Rust native XInput gamepad events + launch session state + live auto-artwork sync
  useEffect(() => {
    let unlistenGamepad: (() => void) | null = null;
    let unlistenSession: (() => void) | null = null;
    let unlistenArtwork: (() => void) | null = null;
    let artworkRefreshTimer: number | null = null;

    void api
      .onGamepadEvent((ev) => {
        const store = useMegaBoxStore.getState();
        if (ev.kind === "controller_changed") {
          store.setGlyphFamily(ev.family, ev.name);
          return;
        }
        if (ev.kind === "action") {
          if (claimInputAction(ev.action)) {
            dispatchInputAction(ev.action, ev.family);
          }
        }
      })
      .then((fn) => {
        unlistenGamepad = fn;
      });

    void api
      .onSessionState((ev) => {
        useMegaBoxStore.getState().setSessionState(ev);
      })
      .then((fn) => {
        unlistenSession = fn;
      });

    void api
      .onArtworkUpdated((ev) => {
        if (artworkRefreshTimer !== null) {
          window.clearTimeout(artworkRefreshTimer);
        }
        artworkRefreshTimer = window.setTimeout(() => {
          artworkRefreshTimer = null;
          const store = useMegaBoxStore.getState();
          void store.refreshGames();
          if (store.showDetails && store.selectedGameId === ev.game_id) {
            void api.getGameDetails(ev.game_id).then((details) => {
              if (details && useMegaBoxStore.getState().selectedGameId === ev.game_id) {
                useMegaBoxStore.setState({ selectedGameDetails: details });
              }
            });
          }
        }, 250);
      })
      .then((fn) => {
        unlistenArtwork = fn;
      });

    return () => {
      if (artworkRefreshTimer !== null) window.clearTimeout(artworkRefreshTimer);
      unlistenGamepad?.();
      unlistenSession?.();
      unlistenArtwork?.();
    };
  }, [dispatchInputAction]);

  // Layer 3: Keyboard 10-foot navigation (F1 = Menu, Esc = Back, Enter = Select, Arrows = Move)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inTextInput =
        target &&
        ((target.tagName === "INPUT" && (target as HTMLInputElement).type !== "range") ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT");

      const store = useMegaBoxStore.getState();
      if (store.glyphFamily !== "keyboard_mouse") {
        store.setGlyphFamily("keyboard_mouse");
      }

      if (e.key === "Escape") {
        e.preventDefault();
        dispatchInputAction("back", "keyboard_mouse");
        return;
      }
      if (e.key === "F1") {
        e.preventDefault();
        dispatchInputAction("menu", "keyboard_mouse");
        return;
      }
      if (inTextInput) return;

      if (e.key === "ArrowUp") {
        e.preventDefault();
        moveSpatialFocus("up");
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        moveSpatialFocus("down");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        moveSpatialFocus("left");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        moveSpatialFocus("right");
      } else if (e.key === "Enter" || e.key === " ") {
        const active = document.activeElement as HTMLElement | null;
        if (!active || active === document.body) {
          e.preventDefault();
          activateFocusedElement();
        }
      } else if (e.key === "m" || e.key === "M") {
        dispatchInputAction("menu", "keyboard_mouse");
      } else if (e.key === "q" || e.key === "Q") {
        dispatchInputAction("quick_access", "keyboard_mouse");
      } else if (e.key === "o" || e.key === "O") {
        if (store.showDetails) {
          store.setShowGameContextMenu(!store.showGameContextMenu);
        } else if (store.selectedGameId) {
          void store.openGameDetails(store.selectedGameId).then(() => {
            useMegaBoxStore.getState().setShowGameContextMenu(true);
          });
        }
      } else if (e.key === "f" || e.key === "F") {
        dispatchInputAction("favorite", "keyboard_mouse");
      } else if (e.key === "/") {
        e.preventDefault();
        store.setShowTopSearch(true);
      } else if (e.key === "[") {
        dispatchInputAction("page_prev", "keyboard_mouse");
      } else if (e.key === "]") {
        dispatchInputAction("page_next", "keyboard_mouse");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dispatchInputAction]);

  // Auto-focus preferred default control whenever active view/overlay changes
  useEffect(() => {
    if (loading) return;
    const raf = window.requestAnimationFrame(() => {
      ensureScopeFocus(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [
    loading,
    activeTab,
    showDetails,
    showGameContextMenu,
    showGameProperties,
    showLeftMenu,
    showQuickAccess,
    showProfile,
    showSettings,
    showAddGame,
    showOsk,
    showOnboarding,
    pinModal,
  ]);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#0e141b] text-sm font-semibold text-[#9aa3ae]">
        Starting MegaBox...
      </div>
    );
  }

  const solidTopBar =
    showSettings || showProfile || showGameProperties || showLeftMenu || activeTab === "library";

  return (
    <div
      data-focus-scope="main"
      className="h-full flex flex-col bg-[#0e141b] text-white"
    >
      <TopStatusBar solid={solidTopBar} />

      {sessionState.status === "running" && (
        <div
          data-testid="session-running-banner"
          className="fixed top-[44px] inset-x-0 z-30 bg-[#59bf40]/20 border-b border-[#59bf40]/40 px-7 py-1.5 text-xs font-semibold text-[#d2f9c9]"
        >
          Playing {sessionState.game_id} — MegaBox controller input paused while in-game.
        </div>
      )}

      <main className="flex-1 min-h-0 overflow-hidden">
        {showDetails ? (
          <GameDetailsView />
        ) : activeTab === "home" ? (
          <HomeHub />
        ) : (
          <LibraryView />
        )}
      </main>

      <BottomFooterBar
        showOptions={activeTab === "home" || showDetails}
        onOptions={() => {
          const st = useMegaBoxStore.getState();
          if (st.showDetails) {
            st.setShowGameContextMenu(!st.showGameContextMenu);
          } else if (st.selectedGameId) {
            void st.openGameDetails(st.selectedGameId).then(() => {
              useMegaBoxStore.getState().setShowGameContextMenu(true);
            });
          }
        }}
        onBack={() => dispatchInputAction("back", "keyboard_mouse")}
      />

      {/* Exact Steam Big Picture Slide-overs & Overlays */}
      <LeftMainMenu />
      <RightQuickAccess />
      <ProfileView />
      {showSettings && <SettingsView />}
      <AddCustomGameModal />
      {showOnboarding && <OnboardingWizard />}
      {showOsk && (
        <OnScreenKeyboard
          initialValue={searchQuery}
          onSubmit={(q) => void setSearchQuery(q)}
          onClose={() => setShowOsk(false)}
        />
      )}
      {pinModal && (
        <KioskPinModal
          modal={pinModal}
          onSubmitPin={async (pin) => {
            if (pinModal.mode === "set") await kioskSetPin(pin);
            else await kioskUnlock(pin);
          }}
          onClose={() => openPinModal(null)}
        />
      )}
    </div>
  );
}
