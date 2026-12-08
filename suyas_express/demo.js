// Optional local preview uses a real MongoDB process. Never used in production.
require("dotenv").config();
const path = require("node:path");
const fs = require("node:fs");
async function main() {
  if (process.env.NODE_ENV === "production")
    throw new Error("Demo mode is local-only. Use npm start in production.");
  const { MongoMemoryServer } = require("mongodb-memory-server");
  const dbPath = path.join(__dirname, ".demo-db");
  fs.mkdirSync(dbPath, { recursive: true });
  const mongo = await MongoMemoryServer.create({
    instance: {
      dbPath,
      args: ["--nounixsocket"],
      storageEngine: "wiredTiger",
      dbName: "fitpulse",
    },
  });
  process.env.MONGODB_URI = mongo.getUri("fitpulse");
  await require("./db").connectDatabase();
  await require("./seed").seed();
  const server = await require("./server").start();
  console.log(
    "LOCAL DEMO: real MongoDB; data persists in .demo-db. This is not a deployed backend.",
  );
  const shutdown = () =>
    server.close(async () => {
      await require("mongoose").disconnect();
      await mongo.stop();
      process.exit(0);
    });
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
