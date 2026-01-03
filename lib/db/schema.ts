import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

// Players table - stores all players
export const players = sqliteTable("players", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Games table - stores game sessions
export const games = sqliteTable("games", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(), // e.g., "Sunday Rummy", "Date Night 19.11"
  status: text("status", { enum: ["active", "completed"] })
    .notNull()
    .default("active"),
  // Rules
  acesRule: text("aces_rule", { enum: ["low", "high", "both"] })
    .notNull()
    .default("low"),
  jokersEnabled: integer("jokers_enabled", { mode: "boolean" })
    .notNull()
    .default(false),
  allInRule: integer("all_in_rule", { mode: "boolean" })
    .notNull()
    .default(true), // 0 points for going out
  targetScore: integer("target_score"), // Optional target to end game
  // Winner tracking
  winnerId: integer("winner_id").references(() => players.id),
  // Timestamps
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  completedAt: integer("completed_at", { mode: "timestamp" }),
});

// Game Players - links players to games
export const gamePlayers = sqliteTable("game_players", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  gameId: integer("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  playerId: integer("player_id")
    .notNull()
    .references(() => players.id),
  position: integer("position").notNull(), // Order in the table
  totalScore: real("total_score").notNull().default(0),
});

// Rounds table - each round in a game
export const rounds = sqliteTable("rounds", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  gameId: integer("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  roundNumber: integer("round_number").notNull(),
  isDateBreak: integer("is_date_break", { mode: "boolean" })
    .notNull()
    .default(false), // For marking day breaks like "— 02.01"
  dateBreakLabel: text("date_break_label"), // The label for date breaks
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Round Scores - individual scores per player per round
export const roundScores = sqliteTable("round_scores", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  roundId: integer("round_id")
    .notNull()
    .references(() => rounds.id, { onDelete: "cascade" }),
  gamePlayerId: integer("game_player_id")
    .notNull()
    .references(() => gamePlayers.id, { onDelete: "cascade" }),
  score: integer("score").notNull(),
});

// Types for TypeScript
export type Player = typeof players.$inferSelect;
export type NewPlayer = typeof players.$inferInsert;

export type Game = typeof games.$inferSelect;
export type NewGame = typeof games.$inferInsert;

export type GamePlayer = typeof gamePlayers.$inferSelect;
export type NewGamePlayer = typeof gamePlayers.$inferInsert;

export type Round = typeof rounds.$inferSelect;
export type NewRound = typeof rounds.$inferInsert;

export type RoundScore = typeof roundScores.$inferSelect;
export type NewRoundScore = typeof roundScores.$inferInsert;
