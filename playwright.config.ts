import { defineConfig } from "@playwright/test";

// These are browser tests against a mocked host, not true end-to-end tests.
// Set PW_CHANNEL=msedge (or chrome) to use an installed browser instead of Playwright's chromium.
export default defineConfig({
    testDir: "test/browser",
    use: {
        baseURL: "http://localhost:3100",
        channel: process.env.PW_CHANNEL || undefined
    },
    webServer: {
        command: "node test/harness/server.js",
        url: "http://localhost:3100",
        reuseExistingServer: true,
        timeout: 120000
    }
});
