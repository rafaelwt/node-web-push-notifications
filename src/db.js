import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const dataDir = path.join(import.meta.dirname, "..", "data");
fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, "subscriptions.db"));

db.exec(`
  CREATE TABLE IF NOT EXISTS subscriptions (
    endpoint   TEXT PRIMARY KEY,
    subscription TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

const upsertStmt = db.prepare(`
  INSERT INTO subscriptions (endpoint, subscription) VALUES (?, ?)
  ON CONFLICT(endpoint) DO UPDATE SET subscription = excluded.subscription
`);
const removeStmt = db.prepare("DELETE FROM subscriptions WHERE endpoint = ?");
const listStmt = db.prepare("SELECT subscription FROM subscriptions");

export function saveSubscription(subscription) {
  upsertStmt.run(subscription.endpoint, JSON.stringify(subscription));
}

export function removeSubscription(endpoint) {
  removeStmt.run(endpoint);
}

export function listSubscriptions() {
  return listStmt.all().map((row) => JSON.parse(row.subscription));
}
