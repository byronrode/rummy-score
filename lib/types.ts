export interface Player {
  id: number;
  name: string;
  createdAt: Date;
}

export interface GamePlayer {
  id: number;
  playerId: number;
  playerName: string;
  position: number;
  totalScore: number;
}

export interface RoundScore {
  id?: number;
  gamePlayerId: number;
  score: number;
}

export interface Round {
  id: number;
  gameId: number;
  roundNumber: number;
  isDateBreak: boolean;
  dateBreakLabel: string | null;
  createdAt: Date;
  scores: RoundScore[];
}

export interface Game {
  id: number;
  name: string;
  status: "active" | "completed";
  acesRule: "low" | "high" | "both";
  jokersEnabled: boolean;
  allInRule: boolean;
  targetScore: number | null;
  winnerId: number | null;
  createdAt: Date;
  completedAt: Date | null;
  players: GamePlayer[];
  rounds?: Round[];
}

export interface GameWithDetails extends Game {
  rounds: Round[];
}

export type AcesRule = "low" | "high" | "both";
