// Runs a real MongoDB replica set on this machine for development.
// Prisma needs a replica set because the app uses transactions.
import { mkdirSync } from "node:fs";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";

const dbPath = ".local-db";
mkdirSync(dbPath, { recursive: true });

// 7.0 is the newest line that also runs on Windows 10.
const server = await MongoMemoryReplSet.create({
  binary: { version: "7.0.24" },
  replSet: { name: "rs0", count: 1, storageEngine: "wiredTiger" },
  instanceOpts: [{ port: 27018, dbPath, storageEngine: "wiredTiger" }],
});

console.log("MongoDB ready: mongodb://127.0.0.1:27018/ironforge?replicaSet=rs0");

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await server.stop({ doCleanup: false });
    process.exit(0);
  });
}
