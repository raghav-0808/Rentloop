import { cleanE2EFixtures } from "./testDatabase.mjs";

export default async function globalTeardown() {
  await cleanE2EFixtures();
}
