import { execFileSync } from "node:child_process";
import { cleanE2EFixtures, e2eEnvironment, mongoose, testDatabaseUri } from "./testDatabase.mjs";

export default async function globalSetup() {
  const testEnvironment = e2eEnvironment();
  await mongoose.connect(testDatabaseUri);
  try {
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    if (!hello.setName) {
      throw new Error("Playwright workflows require the dedicated rentloop_test replica set.");
    }
  } finally {
    await mongoose.disconnect();
  }
  execFileSync(process.execPath, ["server/scripts/seed.js"], {
    cwd: process.cwd(),
    env: testEnvironment,
    stdio: "inherit",
  });
  await cleanE2EFixtures();
}
