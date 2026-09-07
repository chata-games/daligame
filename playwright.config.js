import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  timeout: 30000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:5173/daligame/",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "webkit",
      use: {
        ...devices["iPhone 13"],
        launchOptions: process.env.WEBKIT_EXECUTABLE
          ? { executablePath: process.env.WEBKIT_EXECUTABLE }
          : {},
      },
    },
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "iphone",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
    { name: "android", use: { ...devices["Pixel 7"] } },
    {
      name: "tablet",
      use: { ...devices["iPad Mini"], defaultBrowserType: "chromium" },
    },
    {
      name: "landscape",
      use: { ...devices["Pixel 7"], viewport: { width: 915, height: 412 } },
    },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
});
