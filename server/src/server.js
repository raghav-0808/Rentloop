import { createServer } from "node:http";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { attachSockets } from "./sockets/index.js";

const httpServer = createServer(app);
attachSockets(httpServer);

try {
  await connectDatabase();
  httpServer.listen(env.port, () => {
    console.info(`RentLoop API listening on port ${env.port}.`);
  });
} catch (error) {
  console.error("RentLoop API startup failed because the MongoDB connection could not be established.", {
    name: error instanceof Error ? error.name : "UnknownError",
  });
  process.exitCode = 1;
}
