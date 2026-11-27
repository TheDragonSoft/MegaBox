import { GlyphPrompt } from "./GlyphIcon";
import { activateFocusedElement } from "../input/spatialNav";
import { useMegaBoxStore } from "../store/useMegaBoxStore";

/**
 * Exact 40px solid-black Steam Big Picture footer legend bar (`143356`, `143451`, `143659`).
 */
export function BottomFooterBar({
  onBack,
  onOptions,
  selectLabel = "Select",
  showOptions = false,
}: {
  onBack: () => void;
  onOptions?: () => void;
  selectLabel?: string;
  showOptions?: boolean;
}) {
  const showLeftMenu = useMegaBoxStore((s) => s.showLeftMenu);
  const setShowLeftMenu = useMegaBoxStore((s) => s.setShowLeftMenu);
  const toast = useMegaBoxStore((s) => s.toast);

  return (
    <footer className="h-[40px] px-5 bg-[#000000] flex items-center justify-between z-40 shrink-0">
      <div className="flex items-center gap-4">
        <GlyphPrompt
          button="menu"
          label="Menu"
          onClick={() => setShowLeftMenu(!showLeftMenu)}
        />
        {toast && (
          <span
            data-testid="toast-message"
            className="text-[12px] font-semibold text-[#66c0f4] tracking-wide"
          >
            {toast}
          </span>
        )}
      </div>

      <div className="flex items-center gap-5">
        {showOptions && onOptions && (
          <GlyphPrompt button="options" label="Options" onClick={onOptions} />
        )}
        <GlyphPrompt
          button="confirm"
          label={selectLabel}
          onClick={() => activateFocusedElement()}
        />
        <GlyphPrompt button="back" label="Back" onClick={onBack} />
      </div>
    </footer>
  );
}
