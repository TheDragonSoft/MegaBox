import type { ControllerFamily } from "../bindings";
import { useMegaBoxStore } from "../store/useMegaBoxStore";

export type PromptButton =
  | "confirm"
  | "back"
  | "view_switch"
  | "favorite"
  | "menu"
  | "options"
  | "quick_access"
  | "page_prev"
  | "page_next";

interface GlyphSpec {
  text: string;
  bg: string;
  fg: string;
  shape: "circle" | "pill" | "key" | "bars" | "guide";
}

const GLYPHS: Record<ControllerFamily, Record<PromptButton, GlyphSpec>> = {
  xbox: {
    confirm: { text: "A", bg: "#66b933", fg: "#091206", shape: "circle" },
    back: { text: "B", bg: "#d9483b", fg: "#ffffff", shape: "circle" },
    favorite: { text: "X", bg: "#2b87e8", fg: "#ffffff", shape: "circle" },
    view_switch: { text: "Y", bg: "#e5b822", fg: "#121006", shape: "circle" },
    menu: { text: "M", bg: "#ffffff", fg: "#000000", shape: "guide" },
    options: { text: "≡", bg: "transparent", fg: "#ffffff", shape: "bars" },
    quick_access: { text: "•••", bg: "#e5e9f0", fg: "#0e141b", shape: "pill" },
    page_prev: { text: "LB", bg: "#ffffff", fg: "#0e141b", shape: "pill" },
    page_next: { text: "RB", bg: "#ffffff", fg: "#0e141b", shape: "pill" },
  },
  play_station: {
    confirm: { text: "✕", bg: "#5b9be8", fg: "#0b1220", shape: "circle" },
    back: { text: "○", bg: "#e66a6a", fg: "#1f0909", shape: "circle" },
    favorite: { text: "□", bg: "#d97be3", fg: "#1c0920", shape: "circle" },
    view_switch: { text: "△", bg: "#49c99e", fg: "#071f17", shape: "circle" },
    menu: { text: "PS", bg: "#ffffff", fg: "#000000", shape: "guide" },
    options: { text: "≡", bg: "transparent", fg: "#ffffff", shape: "bars" },
    quick_access: { text: "•••", bg: "#e5e9f0", fg: "#0e141b", shape: "pill" },
    page_prev: { text: "L1", bg: "#ffffff", fg: "#0e141b", shape: "pill" },
    page_next: { text: "R1", bg: "#ffffff", fg: "#0e141b", shape: "pill" },
  },
  nintendo: {
    confirm: { text: "A", bg: "#e5e9f0", fg: "#0e141b", shape: "circle" },
    back: { text: "B", bg: "#e5e9f0", fg: "#0e141b", shape: "circle" },
    favorite: { text: "Y", bg: "#e5e9f0", fg: "#0e141b", shape: "circle" },
    view_switch: { text: "X", bg: "#e5e9f0", fg: "#0e141b", shape: "circle" },
    menu: { text: "+", bg: "#ffffff", fg: "#000000", shape: "guide" },
    options: { text: "≡", bg: "transparent", fg: "#ffffff", shape: "bars" },
    quick_access: { text: "•••", bg: "#e5e9f0", fg: "#0e141b", shape: "pill" },
    page_prev: { text: "L", bg: "#ffffff", fg: "#0e141b", shape: "pill" },
    page_next: { text: "R", bg: "#ffffff", fg: "#0e141b", shape: "pill" },
  },
  keyboard_mouse: {
    confirm: { text: "Enter", bg: "#ffffff", fg: "#0e141b", shape: "key" },
    back: { text: "Esc", bg: "#ffffff", fg: "#0e141b", shape: "key" },
    favorite: { text: "F", bg: "#ffffff", fg: "#0e141b", shape: "key" },
    view_switch: { text: "/", bg: "#ffffff", fg: "#0e141b", shape: "key" },
    menu: { text: "F1", bg: "#ffffff", fg: "#0e141b", shape: "key" },
    options: { text: "O", bg: "#ffffff", fg: "#0e141b", shape: "key" },
    quick_access: { text: "Q", bg: "#ffffff", fg: "#0e141b", shape: "key" },
    page_prev: { text: "LB", bg: "#ffffff", fg: "#0e141b", shape: "pill" },
    page_next: { text: "RB", bg: "#ffffff", fg: "#0e141b", shape: "pill" },
  },
};

export function GlyphBadge({ button }: { button: PromptButton }) {
  const family = useMegaBoxStore((s) => s.glyphFamily);
  const g = GLYPHS[family][button];

  if (g.shape === "guide") {
    return (
      <span className="inline-flex items-center justify-center w-[22px] h-[22px] rounded-full bg-white text-black">
        <svg viewBox="0 0 24 24" className="w-[15px] h-[15px]" fill="none" stroke="currentColor" strokeWidth="2.6">
          <path d="M5 6l14 12M19 6L5 18" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  if (g.shape === "bars") {
    return (
      <span className="inline-flex flex-col justify-center gap-[3px] w-[18px] h-[16px]">
        <span className="block h-[2px] w-full bg-white rounded-full" />
        <span className="block h-[2px] w-full bg-white rounded-full" />
        <span className="block h-[2px] w-full bg-white rounded-full" />
      </span>
    );
  }

  if (g.shape === "circle") {
    return (
      <span
        className="inline-flex items-center justify-center w-[21px] h-[21px] rounded-full text-[11px] font-black leading-none"
        style={{ backgroundColor: g.bg, color: g.fg }}
      >
        {g.text}
      </span>
    );
  }

  if (g.shape === "key") {
    return (
      <span
        className="inline-flex items-center justify-center h-[21px] min-w-[24px] px-2 rounded-[3px] text-[11px] font-extrabold leading-none"
        style={{ backgroundColor: g.bg, color: g.fg }}
      >
        {g.text}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center justify-center h-[19px] px-2.5 rounded-full text-[10px] font-extrabold leading-none tracking-wide"
      style={{ backgroundColor: g.bg, color: g.fg }}
    >
      {g.text}
    </span>
  );
}

export function GlyphPrompt({
  button,
  label,
  onClick,
}: {
  button: PromptButton;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 px-1.5 py-1 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#e5e9f0] hover:text-white transition-colors cursor-pointer"
    >
      <GlyphBadge button={button} />
      <span>{label}</span>
    </button>
  );
}
