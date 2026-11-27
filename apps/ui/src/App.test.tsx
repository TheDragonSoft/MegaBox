import { describe, expect, it } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { classifyGamepadId, claimInputAction } from "./input/useGamepadPoller";
import { App } from "./App";

describe("1:1 Steam Big Picture MegaBox shell & gamepad helpers", () => {
  it("classifies PlayStation, Nintendo, and Xbox controllers accurately and deduplicates rapid duplicate presses", () => {
    expect(classifyGamepadId("DualSense Wireless Controller (054c-0ce6)")).toBe("play_station");
    expect(classifyGamepadId("Nintendo Switch Pro Controller")).toBe("nintendo");
    expect(classifyGamepadId("Xbox Wireless Controller (STANDARD GAMEPAD)")).toBe("xbox");
    expect(claimInputAction("confirm")).toBe(true);
    expect(claimInputAction("confirm")).toBe(false);
  });

  it("renders Steam Big Picture Home, Left Menu -> Library, Game Context Menu & Properties, Add Custom Game, and honest em-dash metadata", async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByTestId("home-hub-view")).toBeInTheDocument());
    expect(screen.getByTestId("home-spotlight-title")).toHaveTextContent("The Witcher 3: Wild Hunt");

    // Open Left Menu (via F1) -> navigate to Library
    fireEvent.keyDown(window, { key: "F1" });
    await waitFor(() => expect(screen.getByTestId("left-main-menu")).toBeInTheDocument());
    fireEvent.click(screen.getByTestId("left-menu-library"));
    await waitFor(() => expect(screen.getByTestId("library-view")).toBeInTheDocument());
    expect(screen.getByTestId("library-poster-grid")).toBeInTheDocument();

    // Open unscraped game and verify missing fields stay "—" (never fabricated)
    fireEvent.click(screen.getByTestId("game-card-switch:unscraped-indie-prototype"));
    await waitFor(() => expect(screen.getByTestId("game-details-view")).toBeInTheDocument());
    expect(screen.getByTestId("details-year")).toHaveTextContent("—");
    expect(screen.getByTestId("details-developer")).toHaveTextContent("—");

    // Open Game Context Menu via Gear button -> Properties
    fireEvent.click(screen.getByTestId("details-gear-btn"));
    await waitFor(() => expect(screen.getByTestId("game-context-menu")).toBeInTheDocument());
    fireEvent.click(screen.getByTestId("ctx-properties-btn"));
    await waitFor(() => expect(screen.getByTestId("game-properties-view")).toBeInTheDocument());

    // Open Left Menu -> Add Custom Game modal and add a custom PC game
    fireEvent.keyDown(window, { key: "F1" });
    await waitFor(() => expect(screen.getByTestId("left-main-menu")).toBeInTheDocument());
    fireEvent.click(screen.getByTestId("menu-add-custom-game"));
    await waitFor(() => expect(screen.getByTestId("add-custom-game-modal")).toBeInTheDocument());
    fireEvent.change(screen.getByTestId("add-game-path-input"), {
      target: { value: "D:\\Games\\Balatro\\Balatro.exe" },
    });
    fireEvent.change(screen.getByTestId("add-game-title-input"), {
      target: { value: "Balatro" },
    });
    fireEvent.click(screen.getByTestId("add-game-submit-btn"));
    await waitFor(() => expect(screen.getByTestId("toast-message")).toHaveTextContent('Added "Balatro" to Library'));
  });
});
