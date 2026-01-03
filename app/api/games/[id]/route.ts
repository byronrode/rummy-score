import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  games,
  gamePlayers,
  players,
  rounds,
  roundScores,
} from "@/lib/db/schema";
import { eq, asc } from "drizzle-orm";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const { id } = await params;
    const gameId = parseInt(id, 10);

    if (isNaN(gameId)) {
      return NextResponse.json({ error: "Invalid game ID" }, { status: 400 });
    }

    // Get the game
    const [game] = await db.select().from(games).where(eq(games.id, gameId));

    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    // Get players for this game
    const gamePlayersData = await db
      .select({
        id: gamePlayers.id,
        playerId: gamePlayers.playerId,
        playerName: players.name,
        position: gamePlayers.position,
        totalScore: gamePlayers.totalScore,
      })
      .from(gamePlayers)
      .innerJoin(players, eq(gamePlayers.playerId, players.id))
      .where(eq(gamePlayers.gameId, gameId))
      .orderBy(gamePlayers.position);

    // Get all rounds with scores
    const roundsData = await db
      .select()
      .from(rounds)
      .where(eq(rounds.gameId, gameId))
      .orderBy(asc(rounds.roundNumber));

    const roundsWithScores = await Promise.all(
      roundsData.map(async (round) => {
        const scores = await db
          .select({
            id: roundScores.id,
            gamePlayerId: roundScores.gamePlayerId,
            score: roundScores.score,
          })
          .from(roundScores)
          .where(eq(roundScores.roundId, round.id));

        return { ...round, scores };
      })
    );

    return NextResponse.json({
      ...game,
      players: gamePlayersData,
      rounds: roundsWithScores,
    });
  } catch (error) {
    console.error("Error fetching game:", error);
    return NextResponse.json(
      { error: "Failed to fetch game" },
      { status: 500 }
    );
  }
}

export async function PATCH(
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

    const updateData: Record<string, unknown> = {};

    if (body.status) {
      updateData.status = body.status;
      if (body.status === "completed") {
        updateData.completedAt = new Date();
      }
    }

    if (body.winnerId !== undefined) {
      updateData.winnerId = body.winnerId;
    }

    const [updatedGame] = await db
      .update(games)
      .set(updateData)
      .where(eq(games.id, gameId))
      .returning();

    return NextResponse.json(updatedGame);
  } catch (error) {
    console.error("Error updating game:", error);
    return NextResponse.json(
      { error: "Failed to update game" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const { id } = await params;
    const gameId = parseInt(id, 10);

    if (isNaN(gameId)) {
      return NextResponse.json({ error: "Invalid game ID" }, { status: 400 });
    }

    await db.delete(games).where(eq(games.id, gameId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting game:", error);
    return NextResponse.json(
      { error: "Failed to delete game" },
      { status: 500 }
    );
  }
}
