"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import { GameWithDetails, GamePlayer } from "@/lib/types";

export default function GamePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [game, setGame] = useState<GameWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddRound, setShowAddRound] = useState(false);
  const [showDateBreak, setShowDateBreak] = useState(false);
  const [scores, setScores] = useState<Record<number, string>>({});
  const [dateBreakLabel, setDateBreakLabel] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchGame = useCallback(async () => {
    try {
      const res = await fetch(`/api/games/${id}`);
      if (res.ok) {
        const data = await res.json();
        setGame(data);
        // Initialize scores for each player
        const initialScores: Record<number, string> = {};
        data.players.forEach((p: GamePlayer) => {
          initialScores[p.id] = "";
        });
        setScores(initialScores);
      }
    } catch (error) {
      console.error("Failed to fetch game:", error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchGame();
  }, [fetchGame]);

  async function addRound() {
    if (!game) return;

    // Validate all scores are entered
    const hasAllScores = game.players.every(
      (p) => scores[p.id] !== "" && !isNaN(parseInt(scores[p.id]))
    );

    if (!hasAllScores) {
      alert("Please enter scores for all players");
      return;
    }

    setSubmitting(true);

    try {
      const scoreData: Record<number, number> = {};
      game.players.forEach((p) => {
        scoreData[p.id] = parseInt(scores[p.id]);
      });

      const res = await fetch(`/api/games/${id}/rounds`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scores: scoreData }),
      });

      if (res.ok) {
        // Reset scores and refresh
        const resetScores: Record<number, string> = {};
        game.players.forEach((p) => {
          resetScores[p.id] = "";
        });
        setScores(resetScores);
        setShowAddRound(false);
        fetchGame();
      }
    } catch (error) {
      console.error("Failed to add round:", error);
    } finally {
      setSubmitting(false);
    }
  }

  async function addDateBreak() {
    if (!game) return;

    setSubmitting(true);

    try {
      const label =
        dateBreakLabel.trim() || new Date().toLocaleDateString("en-GB");

      const res = await fetch(`/api/games/${id}/rounds`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDateBreak: true, dateBreakLabel: label }),
      });

      if (res.ok) {
        setDateBreakLabel("");
        setShowDateBreak(false);
        fetchGame();
      }
    } catch (error) {
      console.error("Failed to add date break:", error);
    } finally {
      setSubmitting(false);
    }
  }

  async function endGame() {
    if (!game) return;
    if (!confirm("End this game? This will mark it as completed.")) return;

    // Find the winner (lowest score)
    const lowestScore = Math.min(...game.players.map((p) => p.totalScore));
    const winner = game.players.find((p) => p.totalScore === lowestScore);

    try {
      await fetch(`/api/games/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "completed",
          winnerId: winner?.playerId,
        }),
      });

      fetchGame();
    } catch (error) {
      console.error("Failed to end game:", error);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen p-4 max-w-2xl mx-auto">
        <p>Loading...</p>
      </main>
    );
  }

  if (!game) {
    return (
      <main className="min-h-screen p-4 max-w-2xl mx-auto">
        <p>Game not found</p>
        <Link href="/" className="btn btn-secondary mt-4 inline-block">
          Back to Home
        </Link>
      </main>
    );
  }

  // Calculate rules summary
  const rulesSummary = [
    game.allInRule ? "All In" : null,
    `Aces ${game.acesRule === "low" ? "Low" : game.acesRule === "high" ? "High" : "Both"}`,
    game.jokersEnabled ? "Jokers" : "No Jokers",
  ]
    .filter(Boolean)
    .join(", ");

  // Find current leader
  const lowestScore = Math.min(...game.players.map((p) => p.totalScore));
  const leader = game.players.find((p) => p.totalScore === lowestScore);

  return (
    <main className="min-h-screen p-4 max-w-2xl mx-auto pb-32">
      <Link href="/" className="text-sm mb-4 inline-block">
        &larr; Back
      </Link>

      <div className="flex justify-between items-start mb-2">
        <h1 className="text-2xl font-bold">{game.name}</h1>
        {game.status === "active" && (
          <span className="text-sm border border-current px-2 py-1">LIVE</span>
        )}
        {game.status === "completed" && (
          <span className="text-sm border border-current px-2 py-1 bg-foreground text-background">
            DONE
          </span>
        )}
      </div>

      <p className="text-sm text-[var(--muted)] mb-1">
        {new Date(game.createdAt).toLocaleDateString("en-GB")}
      </p>
      <p className="text-sm text-[var(--muted)] mb-4">Rules: {rulesSummary}</p>

      {/* Score Table */}
      <div className="overflow-x-auto mb-6">
        <table className="score-table">
          <thead>
            <tr>
              {game.players.map((player) => (
                <th
                  key={player.id}
                  className={player.id === leader?.id ? "font-bold" : ""}
                >
                  {player.playerName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {game.rounds?.map((round) => {
              if (round.isDateBreak) {
                return (
                  <tr key={round.id}>
                    <td
                      colSpan={game.players.length}
                      className="text-center text-[var(--muted)] text-sm py-1"
                    >
                      — {round.dateBreakLabel}
                    </td>
                  </tr>
                );
              }

              return (
                <tr key={round.id}>
                  {game.players.map((player) => {
                    const score = round.scores.find(
                      (s) => s.gamePlayerId === player.id
                    );
                    return (
                      <td
                        key={player.id}
                        className={score?.score === 0 ? "font-bold" : ""}
                      >
                        {score?.score ?? "-"}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {/* Totals row */}
            {game.rounds && game.rounds.length > 0 && (
              <tr className="font-bold border-t-2 border-current">
                {game.players.map((player) => (
                  <td
                    key={player.id}
                    className={player.id === leader?.id ? "underline" : ""}
                  >
                    {player.totalScore}
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {game.status === "completed" && leader && (
        <div className="card mb-6 text-center">
          <p className="text-lg font-bold">
            Winner: {leader.playerName} ({leader.totalScore} pts)
          </p>
        </div>
      )}

      {/* Add Round Form */}
      {game.status === "active" && showAddRound && (
        <div className="card mb-4">
          <h3 className="font-bold mb-4">Add Round Scores</h3>
          <div className="space-y-3">
            {game.players.map((player) => (
              <div key={player.id} className="flex items-center gap-3">
                <label className="w-24 font-medium">{player.playerName}</label>
                <input
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  className="input flex-1"
                  placeholder="Score"
                  value={scores[player.id]}
                  onChange={(e) =>
                    setScores({ ...scores, [player.id]: e.target.value })
                  }
                />
                <button
                  className="btn btn-secondary px-3"
                  onClick={() => setScores({ ...scores, [player.id]: "0" })}
                >
                  0
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setShowAddRound(false)}
              className="btn btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              onClick={addRound}
              disabled={submitting}
              className="btn btn-primary flex-1"
            >
              {submitting ? "Saving..." : "Save Round"}
            </button>
          </div>
        </div>
      )}

      {/* Date Break Form */}
      {game.status === "active" && showDateBreak && (
        <div className="card mb-4">
          <h3 className="font-bold mb-4">Add Date Break</h3>
          <input
            type="text"
            className="input mb-4"
            placeholder="e.g., 02.01 or leave empty for today"
            value={dateBreakLabel}
            onChange={(e) => setDateBreakLabel(e.target.value)}
          />
          <div className="flex gap-2">
            <button
              onClick={() => setShowDateBreak(false)}
              className="btn btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              onClick={addDateBreak}
              disabled={submitting}
              className="btn btn-primary flex-1"
            >
              {submitting ? "Adding..." : "Add Break"}
            </button>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {game.status === "active" && !showAddRound && !showDateBreak && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-background border-t-2 border-current">
          <div className="max-w-2xl mx-auto flex gap-2">
            <button
              onClick={() => setShowAddRound(true)}
              className="btn btn-primary flex-1"
            >
              + Add Round
            </button>
            <button
              onClick={() => setShowDateBreak(true)}
              className="btn btn-secondary"
            >
              Date
            </button>
            <button onClick={endGame} className="btn btn-secondary">
              End
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
