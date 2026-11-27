import {
  Download,
  Home,
  LayoutGrid,
  PlusSquare,
  Power,
  Settings,
  SlidersHorizontal,
} from "lucide-react";
import { useMegaBoxStore } from "../store/useMegaBoxStore";

/**
 * Exact 1:1 recreation of Steam Big Picture's Left Main Menu (`Screenshot 143517.png`):
 * - Clean matte #0e141c left rail (`280px`), no header/close clutter, vertically positioned ~24% down.
 * - Full-screen darkened + blurred backdrop behind the right 82%.
 */
export function LeftMainMenu() {
  const show = useMegaBoxStore((s) => s.showLeftMenu);
  const activeTab = useMegaBoxStore((s) => s.activeTab);
  const showDetails = useMegaBoxStore((s) => s.showDetails);
  const showSettings = useMegaBoxStore((s) => s.showSettings);
  const setShowLeftMenu = useMegaBoxStore((s) => s.setShowLeftMenu);
  const setTab = useMegaBoxStore((s) => s.setTab);
  const setShowAddGame = useMegaBoxStore((s) => s.setShowAddGame);
  const setShowQuickAccess = useMegaBoxStore((s) => s.setShowQuickAccess);
  const scanLibrary = useMegaBoxStore((s) => s.scanLibrary);
  const openSettings = useMegaBoxStore((s) => s.openSettings);

  if (!show) return null;

  const items = [
    {
      id: "home",
      label: "Home",
      icon: Home,
      active: activeTab === "home" && !showDetails && !showSettings,
      onClick: () => setTab("home"),
    },
    {
      id: "library",
      label: "Library",
      icon: LayoutGrid,
      active: activeTab === "library" && !showDetails && !showSettings,
      onClick: () => setTab("library"),
    },
    {
      id: "add-game",
      label: "Add Custom Game",
      icon: PlusSquare,
      active: false,
      testId: "menu-add-custom-game",
      onClick: () => setShowAddGame(true),
    },
    {
      id: "scan",
      label: "Scan Libraries",
      icon: Download,
      active: false,
      onClick: () => {
        setShowLeftMenu(false);
        void scanLibrary();
      },
    },
    {
      id: "quick-access",
      label: "Quick Access",
      icon: SlidersHorizontal,
      active: false,
      onClick: () => setShowQuickAccess(true),
    },
    {
      id: "settings",
      label: "Settings",
      icon: Settings,
      active: showSettings,
      testId: "menu-open-settings",
      onClick: () => openSettings("system"),
    },
    {
      id: "power",
      label: "Power",
      icon: Power,
      active: false,
      testId: "menu-open-power",
      onClick: () => openSettings("power"),
    },
  ];

  return (
    <div
      data-testid="left-main-menu"
      data-focus-scope="drawer"
      className="fixed inset-x-0 top-[44px] bottom-[40px] z-40 flex bg-black/55 backdrop-blur-[12px]"
      onClick={() => setShowLeftMenu(false)}
    >
      <aside
        className="w-[270px] h-full bg-[#0e141c] flex flex-col pt-[18vh] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <nav className="flex flex-col">
          {items.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                data-focusable="true"
                data-focus-default={item.active || idx === 0 ? "true" : undefined}
                data-testid={item.testId ?? `left-menu-${item.id}`}
                onClick={item.onClick}
                className={`sbp-white-focus w-full flex items-center gap-4 px-7 py-3.5 text-[16px] font-medium text-left cursor-pointer ${
                  item.active
                    ? "bg-[#28303b] text-white font-semibold"
                    : "text-[#c3cad3] hover:bg-[#1b222c] hover:text-white"
                }`}
              >
                <Icon className="w-[19px] h-[19px] shrink-0 text-[#c3cad3]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>
    </div>
  );
}
