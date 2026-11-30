import { Database } from "bun:sqlite";

import { TABLES } from "./sql.ts";
import type { Sql, SqlRow, SqlValue } from "./sql.ts";

const SCHEMA_VERSION = 1;

export function migrate(db: Database): void {
  const { user_version: version } = db
    .query<{ user_version: number }, []>("PRAGMA user_version")
    .get() ?? { user_version: 0 };
  if (version >= SCHEMA_VERSION) return;

  db.transaction(() => {
    // Databases made before schema versions stored recorded_at as ISO text.
    const recordedAt = db
      .query<{ name: string; type: string }, []>("PRAGMA table_info(vital_readings)")
      .all()
      .find((column) => column.name === "recorded_at");
    if (recordedAt && recordedAt.type.toUpperCase() !== "INTEGER") {
      db.run("DROP TABLE vital_readings");
    }
    db.run(TABLES);
    db.run(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  })();
}

export function openDatabase(path: string): Database {
  const db = new Database(path, { create: true, strict: true });
  db.run("PRAGMA journal_mode = WAL");
  db.run("PRAGMA foreign_keys = ON");
  db.run("PRAGMA synchronous = NORMAL");
  migrate(db);
  return db;
}

export function bunSql(db: Database): Sql {
  const prepare = (query: string) => db.query<SqlRow, SqlValue[]>(query);
  return {
    all: (query, ...params) => prepare(query).all(...params),
    get: (query, ...params) => prepare(query).get(...params),
    run: (query, ...params) => prepare(query).run(...params).changes,
    transaction: (work) => db.transaction(work)(),
  };
}
