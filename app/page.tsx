"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Game } from "@/lib/types";

export default function Home() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGames();
  }, []);

  async function fetchGames() {
    try {
      const res = await fetch("/api/games");
      const data = await res.json();
      setGames(data);
    } catch (error) {
      console.error("Failed to fetch games:", error);
    } finally {
      setLoading(false);
    }
  }

  const activeGames = games.filter((g) => g.status === "active");
  const completedGames = games.filter((g) => g.status === "completed");

  if (loading) {
    return (
      <main className="min-h-screen p-4 max-w-lg mx-auto">
        <h1 className="text-3xl font-bold mb-6">Rummy Score</h1>
        <p>Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-4 max-w-lg mx-auto">
      <h1 className="text-3xl font-bold mb-6">Rummy Score</h1>

      <Link href="/new-game" className="btn btn-primary block text-center mb-8">
        + New Game
      </Link>

      {activeGames.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-bold mb-4 border-b-2 border-current pb-2">
            Active Games
          </h2>
          <div className="space-y-3">
            {activeGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </section>
      )}

      {completedGames.length > 0 && (
        <section>
          <h2 className="text-xl font-bold mb-4 border-b-2 border-current pb-2">
            Completed Games
          </h2>
          <div className="space-y-3">
            {completedGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </section>
      )}

      {games.length === 0 && (
        <p className="text-center py-8 text-[var(--muted)]">
          No games yet. Start a new game!
        </p>
      )}
    </main>
  );
}

function GameCard({ game }: { game: Game }) {
  const playerNames = game.players.map((p) => p.playerName).join(", ");
  const lowestScore = Math.min(...game.players.map((p) => p.totalScore));
  const leader = game.players.find((p) => p.totalScore === lowestScore);

  return (
    <Link href={`/game/${game.id}`} className="card block hover:bg-accent">
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-bold text-lg">{game.name}</h3>
        {game.status === "active" && (
          <span className="text-sm border border-current px-2 py-1">LIVE</span>
        )}
      </div>
      <p className="text-sm mb-1">{playerNames}</p>
      {leader && game.players.length > 0 && (
        <p className="text-sm text-[var(--muted)]">
          Leading: {leader.playerName} ({leader.totalScore} pts)
        </p>
      )}
      <p className="text-xs text-[var(--muted)] mt-2">
        {new Date(game.createdAt).toLocaleDateString()}
      </p>
    </Link>
  );
}
