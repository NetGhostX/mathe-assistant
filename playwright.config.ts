import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end checks of the Werkbank page. Runs against `pnpm dev` (the dev seed
 * opens lesson 3.3). First time on a new machine: `pnpm exec playwright install chromium`.
 * PW_CHROMIUM_PATH lets you use an installed Chrome instead.
 */
const executablePath = process.env.PW_CHROMIUM_PATH;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  timeout: 60_000,
  use: {
    baseURL: "http://localhost:3000",
    ...devices["Desktop Chrome"],
    launchOptions: executablePath ? { executablePath, args: ["--no-sandbox"] } : {},
  },
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000/lektion/3-3",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
