import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { gamePlayers, rounds, roundScores } from "@/lib/db/schema";
import { eq, sql, max } from "drizzle-orm";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const { id } = await params;
    const gameId = parseInt(id, 10);
    const body = await request.json();

    if (isNaN(gameId)) {
      return NextResponse.json({ error: "Invalid game ID" }, { status: 400 });
    }

    // Check if this is a date break
    if (body.isDateBreak) {
      // Get the next round number
      const [maxRound] = await db
        .select({ maxNum: max(rounds.roundNumber) })
        .from(rounds)
        .where(eq(rounds.gameId, gameId));

      const nextRoundNumber = (maxRound?.maxNum || 0) + 1;

      const [newRound] = await db
        .insert(rounds)
        .values({
          gameId,
          roundNumber: nextRoundNumber,
          isDateBreak: true,
          dateBreakLabel: body.dateBreakLabel || new Date().toLocaleDateString(),
        })
        .returning();

      return NextResponse.json(newRound);
    }

    // Regular round with scores
    const { scores } = body;

    if (!scores || typeof scores !== "object") {
      return NextResponse.json(
        { error: "Scores are required for a regular round" },
        { status: 400 }
      );
    }

    // Get the next round number
    const [maxRound] = await db
      .select({ maxNum: max(rounds.roundNumber) })
      .from(rounds)
      .where(eq(rounds.gameId, gameId));

    const nextRoundNumber = (maxRound?.maxNum || 0) + 1;

    // Create the round
    const [newRound] = await db
      .insert(rounds)
      .values({
        gameId,
        roundNumber: nextRoundNumber,
        isDateBreak: false,
      })
      .returning();

    // Add scores for each player
    const scoreEntries = Object.entries(scores) as [string, number][];
    await Promise.all(
      scoreEntries.map(([gamePlayerId, score]) =>
        db.insert(roundScores).values({
          roundId: newRound.id,
          gamePlayerId: parseInt(gamePlayerId, 10),
          score,
        })
      )
    );

    // Update total scores for each player
    await Promise.all(
      scoreEntries.map(async ([gamePlayerId, score]) => {
        const gpId = parseInt(gamePlayerId, 10);
        await db
          .update(gamePlayers)
          .set({
            totalScore: sql`${gamePlayers.totalScore} + ${score}`,
          })
          .where(eq(gamePlayers.id, gpId));
      })
    );

    // Get the updated round with scores
    const roundWithScores = {
      ...newRound,
      scores: scoreEntries.map(([gamePlayerId, score]) => ({
        gamePlayerId: parseInt(gamePlayerId, 10),
        score,
      })),
    };

    return NextResponse.json(roundWithScores);
  } catch (error) {
    console.error("Error creating round:", error);
    return NextResponse.json(
      { error: "Failed to create round" },
      { status: 500 }
    );
  }
}
