"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Player, AcesRule } from "@/lib/types";

export default function NewGamePage() {
  const router = useRouter();
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<number[]>([]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [gameName, setGameName] = useState("");
  const [acesRule, setAcesRule] = useState<AcesRule>("low");
  const [jokersEnabled, setJokersEnabled] = useState(false);
  const [allInRule, setAllInRule] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchPlayers();
  }, []);

  async function fetchPlayers() {
    try {
      const res = await fetch("/api/players");
      const data = await res.json();
      setPlayers(data);
    } catch (error) {
      console.error("Failed to fetch players:", error);
    }
  }

  async function addPlayer() {
    if (!newPlayerName.trim()) return;

    try {
      const res = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newPlayerName.trim() }),
      });

      if (res.ok) {
        const player = await res.json();
        setPlayers([...players, player]);
        setSelectedPlayerIds([...selectedPlayerIds, player.id]);
        setNewPlayerName("");
      } else {
        const data = await res.json();
        setError(data.error || "Failed to add player");
      }
    } catch {
      setError("Failed to add player");
    }
  }

  function togglePlayer(playerId: number) {
    if (selectedPlayerIds.includes(playerId)) {
      setSelectedPlayerIds(selectedPlayerIds.filter((id) => id !== playerId));
    } else {
      setSelectedPlayerIds([...selectedPlayerIds, playerId]);
    }
  }

  async function startGame() {
    if (selectedPlayerIds.length < 2) {
      setError("Select at least 2 players");
      return;
    }

    if (!gameName.trim()) {
      setError("Enter a game name");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: gameName.trim(),
          playerIds: selectedPlayerIds,
          acesRule,
          jokersEnabled,
          allInRule,
        }),
      });

      if (res.ok) {
        const game = await res.json();
        router.push(`/game/${game.id}`);
      } else {
        const data = await res.json();
        setError(data.error || "Failed to create game");
      }
    } catch {
      setError("Failed to create game");
    } finally {
      setLoading(false);
    }
  }

  // Generate rules summary
  const rulesSummary = [
    allInRule ? "All In" : null,
    `Aces ${acesRule === "low" ? "Low" : acesRule === "high" ? "High" : "Both"}`,
    jokersEnabled ? "Jokers" : "No Jokers",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <main className="min-h-screen p-4 max-w-lg mx-auto">
      <Link href="/" className="text-sm mb-4 inline-block">
        &larr; Back
      </Link>

      <h1 className="text-3xl font-bold mb-6">New Game</h1>

      {error && (
        <div className="border-2 border-current bg-red-100 dark:bg-red-900 p-3 mb-4">
          {error}
        </div>
      )}

      {/* Game Name */}
      <section className="mb-6">
        <label className="block font-bold mb-2">Game Name</label>
        <input
          type="text"
          className="input"
          placeholder="e.g., Sunday Rummy, Date Night"
          value={gameName}
          onChange={(e) => setGameName(e.target.value)}
        />
      </section>

      {/* Players Selection */}
      <section className="mb-6">
        <label className="block font-bold mb-2">
          Players ({selectedPlayerIds.length} selected)
        </label>

        {/* Add new player */}
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            className="input flex-1"
            placeholder="New player name"
            value={newPlayerName}
            onChange={(e) => setNewPlayerName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addPlayer()}
          />
          <button onClick={addPlayer} className="btn btn-secondary">
            Add
          </button>
        </div>

        {/* Player list */}
        <div className="grid grid-cols-2 gap-2">
          {players.map((player) => (
            <button
              key={player.id}
              onClick={() => togglePlayer(player.id)}
              className={`btn ${
                selectedPlayerIds.includes(player.id)
                  ? "btn-primary"
                  : "btn-secondary"
              }`}
            >
              {player.name}
              {selectedPlayerIds.includes(player.id) && " ✓"}
            </button>
          ))}
        </div>

        {players.length === 0 && (
          <p className="text-[var(--muted)] text-center py-4">
            No players yet. Add some above!
          </p>
        )}
      </section>

      {/* Rules */}
      <section className="mb-6">
        <label className="block font-bold mb-2">Rules</label>

        <div className="space-y-4">
          {/* Aces Rule */}
          <div>
            <label className="block text-sm mb-2">Aces</label>
            <div className="flex gap-2">
              {(["low", "high", "both"] as AcesRule[]).map((rule) => (
                <button
                  key={rule}
                  onClick={() => setAcesRule(rule)}
                  className={`btn flex-1 ${
                    acesRule === rule ? "btn-primary" : "btn-secondary"
                  }`}
                >
                  {rule.charAt(0).toUpperCase() + rule.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Jokers */}
          <div>
            <label className="block text-sm mb-2">Jokers</label>
            <div className="flex gap-2">
              <button
                onClick={() => setJokersEnabled(false)}
                className={`btn flex-1 ${
                  !jokersEnabled ? "btn-primary" : "btn-secondary"
                }`}
              >
                No Jokers
              </button>
              <button
                onClick={() => setJokersEnabled(true)}
                className={`btn flex-1 ${
                  jokersEnabled ? "btn-primary" : "btn-secondary"
                }`}
              >
                With Jokers
              </button>
            </div>
          </div>

          {/* All In */}
          <div>
            <label className="block text-sm mb-2">
              All In (0 pts for going out)
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => setAllInRule(true)}
                className={`btn flex-1 ${
                  allInRule ? "btn-primary" : "btn-secondary"
                }`}
              >
                Yes
              </button>
              <button
                onClick={() => setAllInRule(false)}
                className={`btn flex-1 ${
                  !allInRule ? "btn-primary" : "btn-secondary"
                }`}
              >
                No
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Rules Summary */}
      <div className="card mb-6">
        <p className="text-sm text-[var(--muted)]">Rules: {rulesSummary}</p>
      </div>

      {/* Start Game Button */}
      <button
        onClick={startGame}
        disabled={loading || selectedPlayerIds.length < 2 || !gameName.trim()}
        className="btn btn-primary w-full disabled:opacity-50"
      >
        {loading ? "Starting..." : "Start Game"}
      </button>
    </main>
  );
}
