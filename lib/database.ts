import "server-only";

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Database } from "@/lib/types";

const defaultDatabasePath = path.join(process.cwd(), "data", "database.json");
const seedPath = path.join(process.cwd(), "data", "database.seed.json");

export const databasePath = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : defaultDatabasePath;

let queue = Promise.resolve();

async function ensureDatabase() {
  try {
    await readFile(databasePath, "utf8");
  } catch {
    await mkdir(path.dirname(databasePath), { recursive: true });
    const seed = await readFile(seedPath, "utf8");
    await writeFile(databasePath, seed, "utf8");
  }
}

export async function readDatabase(): Promise<Database> {
  await ensureDatabase();
  const contents = await readFile(databasePath, "utf8");
  return JSON.parse(contents) as Database;
}

async function writeDatabase(data: Database) {
  await mkdir(path.dirname(databasePath), { recursive: true });
  const temporaryPath = `${databasePath}.${process.pid}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(temporaryPath, databasePath);
}

export async function updateDatabase<T>(
  update: (database: Database) => T | Promise<T>,
): Promise<T> {
  let result!: T;
  const operation = queue.then(async () => {
    const database = await readDatabase();
    result = await update(database);
    await writeDatabase(database);
  });
  queue = operation.then(
    () => undefined,
    () => undefined,
  );
  await operation;
  return result;
}

export async function resetDatabase() {
  const seed = JSON.parse(await readFile(seedPath, "utf8")) as Database;
  await updateDatabase((database) => {
    const users = database.users;
    Object.assign(database, seed, { users });
  });
}
