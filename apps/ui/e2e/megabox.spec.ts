import { test, expect } from "@playwright/test";

const shotDir =
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
    ?.MEGABOX_SCREENSHOT_DIR ?? "";

test("1:1 Steam Big Picture user flow: Home, Left Menu, Library, Game Page, Context Menu, Properties, Settings, Top Search & Kiosk PIN", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/");
  await expect(page.getByTestId("home-hub-view")).toBeVisible();
  await expect(page.getByTestId("home-spotlight-title")).toContainText("The Witcher 3: Wild Hunt");
  const leadCard = page.getByTestId("home-lead-card-windows:the-witcher-3-wild-hunt");
  await expect(leadCard.locator("img")).toBeVisible();
  if (shotDir) await page.screenshot({ path: `${shotDir}/sbp-01-home.png` });

  // Move right on Recent Games carousel via ArrowRight -> focuses Hades
  await leadCard.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("home-spotlight-title")).toContainText("Hades");

  // Open Left Main Menu (SteamOS F1 / Menu) -> capture screenshot -> go to Library
  await page.keyboard.press("F1");
  await expect(page.getByTestId("left-main-menu")).toBeVisible();
  if (shotDir) await page.screenshot({ path: `${shotDir}/sbp-02-left-menu.png` });
  await page.getByTestId("left-menu-library").click();
  await expect(page.getByTestId("library-view")).toBeVisible();
  await expect(page.getByTestId("library-poster-grid")).toBeVisible();
  if (shotDir) await page.screenshot({ path: `${shotDir}/sbp-03-library.png` });

  // Switch to Non-Steam tab
  await page.getByTestId("library-tab-custom").click();
  await expect(page.getByTestId("game-card-windows:celeste")).toBeVisible();
  await page.getByTestId("library-tab-all").click();

  // Open Witcher 3 Game Details -> capture exact Hero + Action Bar + Pill Tabs
  await page.getByTestId("game-card-windows:the-witcher-3-wild-hunt").click();
  await expect(page.getByTestId("game-details-view")).toBeVisible();
  await expect(page.getByTestId("details-play-btn")).toBeVisible();
  await page.getByTestId("target-btn-gog:1207664643").click();
  await expect(page.getByTestId("toast-message")).toContainText("Default launch version updated");
  await page.getByTestId("details-play-btn").focus();
  if (shotDir) await page.screenshot({ path: `${shotDir}/sbp-04-game-details.png` });

  // Verify Top Search bar is collapsed (not white) by default, expands white ONLY on focus/click, and collapses on Escape/ArrowDown
  await expect(page.getByTestId("top-search-expanded")).toBeHidden();
  await page.getByTestId("open-osk-btn").click();
  await expect(page.getByTestId("top-search-expanded")).toBeVisible();
  if (shotDir) await page.screenshot({ path: `${shotDir}/sbp-08-top-search.png` });
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("top-search-expanded")).toBeHidden();

  // Controller/keyboard focus on Search expands it white, ArrowDown collapses it back out of white
  await page.getByTestId("open-osk-btn").focus();
  await expect(page.getByTestId("top-search-expanded")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByTestId("top-search-expanded")).toBeHidden();

  // Open Centered Game Context Menu via Gear button (`143627`)
  await page.getByTestId("details-gear-btn").click();
  await expect(page.getByTestId("game-context-menu")).toBeVisible();
  if (shotDir) await page.screenshot({ path: `${shotDir}/sbp-05-context-menu.png` });

  // Open Full-Screen 2-Pane SteamOS Properties (`143636`–`143703`)
  await page.getByTestId("ctx-properties-btn").click();
  await expect(page.getByTestId("game-properties-view")).toBeVisible();
  if (shotDir) await page.screenshot({ path: `${shotDir}/sbp-06-game-properties.png` });
  await page.keyboard.press("Escape");

  // Open Left Menu -> Add Custom Game modal -> add Hollow Knight
  await page.keyboard.press("F1");
  await page.getByTestId("menu-add-custom-game").click();
  await expect(page.getByTestId("add-custom-game-modal")).toBeVisible();
  await page.getByTestId("add-game-browse-btn").click();
  await page.getByTestId("add-game-title-input").fill("Hollow Knight");
  await page.getByTestId("add-game-submit-btn").click();
  await expect(page.getByTestId("toast-message")).toContainText('Added "Hollow Knight" to Library');

  // Open Quick Access: 2-step Power + Kiosk PIN ("1234")
  await page.getByTestId("open-quick-access-btn").click();
  await expect(page.getByTestId("right-quick-access")).toBeVisible();
  await page.getByTestId("power-btn-sleep").click();
  await expect(page.getByTestId("power-confirm-box")).toBeVisible();
  await page.getByTestId("power-confirm-box").getByRole("button", { name: "Cancel" }).click();

  await page.getByTestId("quick-kiosk-lock").click();
  await expect(page.getByTestId("kiosk-pin-modal")).toBeVisible();
  for (const key of ["1", "2", "3", "4"]) {
    await page.getByTestId(`pin-key-${key}`).click();
  }
  await expect(page.getByTestId("kiosk-locked-badge")).toBeVisible();

  // Open Left Menu -> Settings while locked prompts PIN -> unlock with 1234 -> capture 2-pane Settings (`143535`)
  await page.keyboard.press("F1");
  await page.getByTestId("menu-open-settings").click();
  await expect(page.getByTestId("kiosk-pin-modal")).toBeVisible();
  for (const key of ["1", "2", "3", "4"]) {
    await page.getByTestId(`pin-key-${key}`).click();
  }
  await expect(page.getByTestId("settings-view")).toBeVisible();
  if (shotDir) await page.screenshot({ path: `${shotDir}/sbp-07-settings.png` });
});
