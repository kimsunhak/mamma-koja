import { mkdirSync } from "node:fs";
import path from "node:path";
import { type Client, createClient } from "@libsql/client";
import { databaseConfig } from "@/lib/server-config";
import { createSchema } from "./schema";

const FILE_SCHEME = "file:";

export async function openDatabase(): Promise<Client> {
  const config = databaseConfig();
  if (config.url.startsWith(FILE_SCHEME)) {
    mkdirSync(path.dirname(config.url.slice(FILE_SCHEME.length)), {
      recursive: true
    });
  }
  const db = createClient(config);
  await createSchema(db);
  return db;
}
