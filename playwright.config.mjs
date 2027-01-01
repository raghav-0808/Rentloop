import { randomBytes } from "node:crypto";
import { defineConfig } from "@playwright/test";
import { assertLocalTestMongoUri } from "./server/src/utils/localTestDatabase.js";

const testDatabaseUri = process.env.MONGODB_TEST_URI
  || "mongodb://127.0.0.1:27018/rentloop_test?replicaSet=rs0";
assertLocalTestMongoUri(testDatabaseUri);
process.env.RENTLOOP_E2E_JWT_SECRET ||= randomBytes(32).toString("hex");

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.js",
  globalSetup: "./e2e/global-setup.mjs",
  globalTeardown: "./e2e/global-teardown.mjs",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 8_000 },
  reporter: "list",
  outputDir: "test-results/e2e",
  use: {
    baseURL: "http://127.0.0.1:5174",
    browserName: "chromium",
    launchOptions: { channel: "msedge" },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "npm --prefix server start",
      url: "http://127.0.0.1:5010/api/health",
      timeout: 120_000,
      reuseExistingServer: false,
      env: {
        PORT: "5010",
        NODE_ENV: "test",
        MONGODB_URI: testDatabaseUri,
        JWT_SECRET: process.env.RENTLOOP_E2E_JWT_SECRET,
        CLIENT_URL: "http://127.0.0.1:5174",
        CLOUDINARY_CLOUD_NAME: "",
        CLOUDINARY_API_KEY: "",
        CLOUDINARY_API_SECRET: "",
      },
    },
    {
      command: "npm --prefix client run dev -- --host 127.0.0.1 --port 5174 --strictPort --bypass-lock",
      url: "http://127.0.0.1:5174",
      timeout: 120_000,
      reuseExistingServer: false,
      env: { VITE_API_URL: "http://127.0.0.1:5010/api" },
    },
  ],
});
