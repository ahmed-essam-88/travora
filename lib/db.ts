import Database from "better-sqlite3";
import { remoteEnabled, openRemote } from "./remote";
import fs from "fs";
import path from "path";

let db: Database.Database | null = null;

export function dbPath() {
  return process.env.DB_PATH || (process.env.VERCEL ? "/tmp/travora.db" : path.join(process.cwd(), "data", "travora.db"));
}

export function openDb(file = dbPath()): Database.Database {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const d = new Database(file);
  d.pragma("journal_mode = WAL");
  d.pragma("foreign_keys = ON");
  migrate(d);
  return d;
}

export function migrate(d: Database.Database) {
  d.exec("CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')))");
  const dir = path.join(process.cwd(), "migrations");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    const done = d.prepare("SELECT 1 FROM schema_migrations WHERE name = ?").get(f);
    if (done) continue;
    const sql = fs.readFileSync(path.join(dir, f), "utf8");
    d.transaction(() => {
      d.exec(sql);
      d.prepare("INSERT INTO schema_migrations(name) VALUES (?)").run(f);
    })();
  }
}

export function getDb(): Database.Database {
  if (!db && remoteEnabled()) {
    // Free Turso (SQLite over HTTPS): persistent. Schema + sample data are loaded once by scripts/remote-setup.ts.
    db = openRemote() as Database.Database;
  }
  if (!db) {
    db = openDb();
    // Demo hosting (e.g. Vercel, where disk is ephemeral): seed reference data on a fresh database.
    if (process.env.DEMO_AUTOSEED === "1") {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      require("./seed").seedAll(db, { demo: true });
    }
  }
  return db;
}

export function audit(d: Database.Database, actorId: number | null, action: string, entity: string, entityId: string | number | null, meta?: unknown) {
  d.prepare("INSERT INTO audit_logs(actor_id, action, entity, entity_id, meta) VALUES (?,?,?,?,?)").run(
    actorId, action, entity, entityId == null ? null : String(entityId), meta ? JSON.stringify(meta) : null);
}

export function notify(d: Database.Database, userId: number, body: string) {
  d.prepare("INSERT INTO notifications(user_id, body) VALUES (?,?)").run(userId, body);
}
