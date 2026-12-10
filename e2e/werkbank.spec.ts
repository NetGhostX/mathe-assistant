import { expect, test, type Page } from "@playwright/test";

const URL = "/lektion/3-3";

async function open(page: Page, size = { width: 1920, height: 1080 }) {
  await page.setViewportSize(size);
  await page.goto(URL);
  await page.evaluate(() => localStorage.removeItem("mathe-assistant:fortschritt:v1"));
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Betrag und Argument.");
}

/** Type into a MathLive field like a person would (MathLive needs a moment after focus). */
async function typeMath(page: Page, id: string, keys: string) {
  const field = page.locator(`math-field#${id}`);
  await field.evaluate((el: HTMLElement & { value: string }) => {
    el.value = "";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await field.click();
  await page.waitForTimeout(400);
  await page.keyboard.type(keys, { delay: 40 });
}

test("Werkzeugkasten shows statuses computed from progress", async ({ page }) => {
  await open(page);
  const rail = page.getByRole("complementary", { name: "Werkzeugkasten" });
  await expect(rail.getByLabel("3.3 Betrag und Argument, Offen")).toBeVisible();
  await expect(rail.getByLabel("3.4 Polarform, Gesperrt · Braucht 3.3")).toBeVisible();
  await expect(rail.getByLabel("3.6 Potenzen und Wurzeln, Gesperrt · Braucht 3.4 und 3.5")).toBeVisible();
  await expect(page.getByText("0/4", { exact: true })).toBeVisible();
});

test("play, pause and the chapter timeline", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Abspielen" }).click();
  await page.waitForTimeout(1600);
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText(/^0:0[1-3]$/).or(page.locator("text=/0:0[1-3] \\//"))).toBeVisible();

  const timeline = page.getByRole("group", { name: "Kapitel" });
  await timeline.getByRole("button", { name: /Kapitel 3 von 5: Betrag und Richtung, ab 2:10/ }).click();
  await expect(page.locator("dd", { hasText: "3/ 5" }).or(page.locator("dd", { hasText: /^3/ }))).toBeVisible();
  await expect(page.getByText("2:10 / 6:12")).toBeVisible();
  await expect(page.locator("figcaption")).toContainText("rechtwinkliges Dreieck");

  await timeline.getByRole("button", { name: /Kapitel 5 von 5/ }).click();
  await expect(page.locator("figcaption")).toContainText("2. Quadranten");
  await expect(page.locator("figcaption")).toContainText("−1 + i");
});

test("lab: presets, ± buttons and the arctan warning", async ({ page }) => {
  await open(page);
  const lab = page.getByRole("region", { name: "[B] Labor · Geometrische Ansicht" });
  const live = lab.locator("#labor-live");
  await expect(live).toHaveText("z = 3 + 4i, Betrag 5, Argument 53,13 Grad, 1. Quadrant");
  await expect(lab.getByText("53,13°", { exact: true })).toBeVisible();
  await expect(lab.getByText(/stimmt hier, weil/)).toBeVisible();

  await lab.getByRole("button", { name: "z = −1 + i" }).click();
  await expect(live).toHaveText("z = −1 + i, Betrag √2, Argument 135 Grad, 2. Quadrant");
  await expect(lab.getByText("135°", { exact: true })).toBeVisible();
  await expect(lab.getByText("links oben")).toBeVisible();
  await expect(lab.getByText("≈ 1,414")).toBeVisible();
  await expect(lab.getByText(/falsch hier, weil/)).toBeVisible();

  await lab.getByRole("button", { name: "a um 1 verkleinern" }).click();
  await expect(live).toHaveText("z = −2 + i, Betrag √5, Argument 153,43 Grad, 2. Quadrant");
  await lab.getByRole("button", { name: "b um 1 verkleinern" }).click();
  await expect(live).toHaveText("z = −2, Betrag 2, Argument 180 Grad, auf der negativen reellen Achse");

  await lab.getByRole("application").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(live).toHaveText("z = 0, Betrag 0, kein Winkel");
  await expect(lab.getByText(/keine Richtung/)).toBeVisible();
});

test("Fokus mode hides Werkzeugkasten and Notizen; theme switch persists", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Fokus" }).click();
  await expect(page.getByRole("complementary", { name: "Werkzeugkasten" })).toBeHidden();
  await expect(page.getByRole("region", { name: "[A] Notizen" })).toBeHidden();
  await page.getByRole("button", { name: "Fokus" }).click();
  await expect(page.getByRole("region", { name: "[A] Notizen" })).toBeVisible();

  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Helles Design einschalten" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Dunkles Design einschalten" }).click();
});

test("Rechenweg reveals one step at a time", async ({ page }) => {
  await open(page);
  const notes = page.getByRole("region", { name: "[A] Notizen" });
  await expect(notes.getByText("Rechenweg · Schritt 1 / 5")).toBeVisible();
  await notes.getByRole("button", { name: "Nächster Schritt" }).click();
  await expect(notes.getByText("Rechenweg · Schritt 2 / 5")).toBeVisible();
  await expect(notes.getByText("Quadrieren und addieren · verdeckt")).toBeHidden();
  await notes.getByRole("button", { name: "Von vorn" }).click();
  await expect(notes.getByText("Rechenweg · Schritt 1 / 5")).toBeVisible();
});

test("Prüfe dich: typical mistakes, then a correct answer proves Anwenden", async ({ page }) => {
  await open(page);
  const card = page.getByRole("region", { name: "Prüfe dich · ohne Hilfe" });

  await typeMath(page, "pd-3-3-anwenden-1-abs", "0");
  await typeMath(page, "pd-3-3-anwenden-1-arg", "-45");
  await card.getByRole("button", { name: "Prüfen" }).click();
  await expect(card.getByText(/mit quadriert/)).toBeVisible();
  await expect(card.getByText(/2\. Quadranten/)).toBeVisible();
  await expect(page.getByText("0/4", { exact: true })).toBeVisible();

  await typeMath(page, "pd-3-3-anwenden-1-abs", "1,414");
  await typeMath(page, "pd-3-3-anwenden-1-arg", "135");
  await card.getByRole("button", { name: "Prüfen" }).click();
  await expect(card.getByText("Richtig. „Anwenden“ ist jetzt nachgewiesen.")).toBeVisible();
  await expect(page.getByText("1/4", { exact: true })).toBeVisible();
  const rail = page.getByRole("complementary", { name: "Werkzeugkasten" });
  await expect(rail.getByLabel("3.3 Betrag und Argument, In Arbeit · 1 von 4")).toBeVisible();
  await expect(page.getByRole("region", { name: "Nachweis" }).getByText("Nachgewiesen", { exact: true })).toBeVisible();

  // saved in the browser
  await page.reload();
  await expect(page.getByText("1/4", { exact: true })).toBeVisible();
  await expect(rail.getByLabel("3.3 Betrag und Argument, In Arbeit · 1 von 4")).toBeVisible();
});

test("√2 and 3π/4 are accepted too", async ({ page }) => {
  await open(page);
  const card = page.getByRole("region", { name: "Prüfe dich · ohne Hilfe" });
  await typeMath(page, "pd-3-3-anwenden-1-abs", "sqrt2");
  await typeMath(page, "pd-3-3-anwenden-1-arg", "3pi/4");
  await card.getByRole("button", { name: "Prüfen" }).click();
  await expect(card.getByText("Richtig. „Anwenden“ ist jetzt nachgewiesen.")).toBeVisible();
});

test("phone: one column, Werkzeugkasten opens as a drawer", async ({ page }) => {
  await open(page, { width: 390, height: 844 });
  await expect(page.getByRole("complementary", { name: "Werkzeugkasten" })).toBeHidden();
  await page.getByRole("button", { name: "Werkzeugkasten öffnen" }).click();
  const drawer = page.getByRole("dialog", { name: "Werkzeugkasten" });
  await expect(drawer.getByText("3.4 Polarform")).toBeVisible();
  await drawer.getByRole("button", { name: "Werkzeugkasten schließen" }).click();
  await expect(drawer).toBeHidden();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(390);
});
