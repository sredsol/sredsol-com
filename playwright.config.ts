import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./src/test",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://127.0.0.1:4399",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    // Runs the real production server; needs `pnpm build` and a seeded database.
    command: "node ./dist/server/entry.mjs",
    env: {
      HOST: "127.0.0.1",
      PORT: "4399",
      // src/test/enquiry.spec.ts runs a mail server here.
      SMTP_HOST: "127.0.0.1",
      SMTP_PORT: "4398",
      SMTP_SECURE: "false",
      SMTP_USER: "",
      SMTP_PASS: "",
      EMAIL_FROM: "SREDSOL <noreply@sredsol.com>",
      ENQUIRY_EMAIL: "",
    },
    url: "http://127.0.0.1:4399",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
