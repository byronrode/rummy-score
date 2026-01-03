import Database from "better-sqlite3";
import { drizzle, BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import path from "path";
import fs from "fs";

let sqlite: Database.Database | null = null;
let drizzleDb: BetterSQLite3Database<typeof schema> | null = null;
let initialized = false;

function getDatabase(): Database.Database {
  if (!sqlite) {
    // Ensure the data directory exists
    const dataDir = path.join(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    sqlite = new Database(path.join(dataDir, "rummy.db"));
    sqlite.pragma("journal_mode = WAL");
  }
  return sqlite;
}

export function getDb(): BetterSQLite3Database<typeof schema> {
  if (!drizzleDb) {
    drizzleDb = drizzle(getDatabase(), { schema });
    initializeDatabase();
  }
  return drizzleDb;
}

// Alias for convenience
export const db = {
  get instance() {
    return getDb();
  },
};

// Initialize the database with schema
function initializeDatabase() {
  if (initialized) return;

  const database = getDatabase();
  // Create tables if they don't exist
  database.exec(`
    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
      aces_rule TEXT NOT NULL DEFAULT 'low' CHECK (aces_rule IN ('low', 'high', 'both')),
      jokers_enabled INTEGER NOT NULL DEFAULT 0,
      all_in_rule INTEGER NOT NULL DEFAULT 1,
      target_score INTEGER,
      winner_id INTEGER REFERENCES players(id),
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      completed_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS game_players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      player_id INTEGER NOT NULL REFERENCES players(id),
      position INTEGER NOT NULL,
      total_score REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS rounds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      round_number INTEGER NOT NULL,
      is_date_break INTEGER NOT NULL DEFAULT 0,
      date_break_label TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS round_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      round_id INTEGER NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
      game_player_id INTEGER NOT NULL REFERENCES game_players(id) ON DELETE CASCADE,
      score INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_game_players_game ON game_players(game_id);
    CREATE INDEX IF NOT EXISTS idx_rounds_game ON rounds(game_id);
    CREATE INDEX IF NOT EXISTS idx_round_scores_round ON round_scores(round_id);
  `);

  initialized = true;
}
