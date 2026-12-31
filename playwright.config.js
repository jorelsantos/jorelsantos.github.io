import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  testMatch: ["milestone1.spec.js", "interactions.spec.js", "design-review.spec.js", "layout-c.spec.js", "friends-writeup.spec.js"],
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  timeout: 60_000,
  reporter: "line",
  use: {
    baseURL: "http://127.0.0.1:4173",
  },
  webServer: {
    command: "python3 -m http.server 4173 --bind 127.0.0.1",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        headless: !process.env.CI,
        launchOptions: {
          firefoxUserPrefs: {
            "webgl.disabled": false,
            "webgl.force-enabled": true,
            "webgl.enable-webgl2": true,
            "webgl.disable-fail-if-major-performance-caveat": true,
            "gfx.webrender.all": true,
            "gfx.webrender.software": true,
            "security.sandbox.content.level": 0
          },
          env: Object.assign({}, process.env, {
            LIBGL_ALWAYS_SOFTWARE: "1",
            GALLIUM_DRIVER: "llvmpipe",
            MOZ_DISABLE_CONTENT_SANDBOX: "1",
            MOZ_WEBRENDER: "1"
          })
        }
      }
    },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
});
