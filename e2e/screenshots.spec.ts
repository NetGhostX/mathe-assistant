import { test } from "@playwright/test";

/** Screenshots for review: `pnpm exec playwright test screenshots` writes docs/screenshots/. */
const SIZES = [
  { name: "3440x1440", width: 3440, height: 1440, full: false },
  { name: "1920x1080", width: 1920, height: 1080, full: false },
  { name: "390x844", width: 390, height: 844, full: true },
];

for (const theme of ["dark", "light"] as const) {
  for (const size of SIZES) {
    test(`screenshot ${theme} ${size.name}`, async ({ page }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.addInitScript((t) => localStorage.setItem("mathe-assistant:theme", t), theme);
      await page.goto("/lektion/3-3");
      await page.evaluate(() => localStorage.removeItem("mathe-assistant:fortschritt:v1"));
      await page.reload();
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(800);
      await page.screenshot({ path: `docs/screenshots/werkbank-${theme}-${size.name}.png`, fullPage: size.full });
    });
  }
}
