import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { games, gamePlayers, players } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const query = db
      .select({
        id: games.id,
        name: games.name,
        status: games.status,
        acesRule: games.acesRule,
        jokersEnabled: games.jokersEnabled,
        allInRule: games.allInRule,
        targetScore: games.targetScore,
        winnerId: games.winnerId,
        createdAt: games.createdAt,
        completedAt: games.completedAt,
      })
      .from(games)
      .orderBy(desc(games.createdAt));

    const allGames =
      status === "active" || status === "completed"
        ? await query.where(eq(games.status, status))
        : await query;

    // Get players for each game
    const gamesWithPlayers = await Promise.all(
      allGames.map(async (game) => {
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
          .where(eq(gamePlayers.gameId, game.id))
          .orderBy(gamePlayers.position);

        return { ...game, players: gamePlayersData };
      })
    );

    return NextResponse.json(gamesWithPlayers);
  } catch (error) {
    console.error("Error fetching games:", error);
    return NextResponse.json(
      { error: "Failed to fetch games" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const db = getDb();
    const body = await request.json();
    const {
      name,
      playerIds,
      acesRule = "low",
      jokersEnabled = false,
      allInRule = true,
      targetScore,
    } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { error: "Game name is required" },
        { status: 400 }
      );
    }

    if (!playerIds || !Array.isArray(playerIds) || playerIds.length < 2) {
      return NextResponse.json(
        { error: "At least 2 players are required" },
        { status: 400 }
      );
    }

    // Create the game
    const [newGame] = await db
      .insert(games)
      .values({
        name: name.trim(),
        acesRule,
        jokersEnabled,
        allInRule,
        targetScore: targetScore || null,
      })
      .returning();

    // Add players to the game
    await Promise.all(
      playerIds.map((playerId: number, index: number) =>
        db.insert(gamePlayers).values({
          gameId: newGame.id,
          playerId,
          position: index,
          totalScore: 0,
        })
      )
    );

    return NextResponse.json(newGame);
  } catch (error) {
    console.error("Error creating game:", error);
    return NextResponse.json(
      { error: "Failed to create game" },
      { status: 500 }
    );
  }
}
