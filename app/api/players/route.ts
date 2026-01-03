import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { players } from "@/lib/db/schema";

export async function GET() {
  try {
    const db = getDb();
    const allPlayers = await db.select().from(players).orderBy(players.name);
    return NextResponse.json(allPlayers);
  } catch (error) {
    console.error("Error fetching players:", error);
    return NextResponse.json(
      { error: "Failed to fetch players" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const db = getDb();
    const { name } = await request.json();
    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { error: "Player name is required" },
        { status: 400 }
      );
    }

    const [newPlayer] = await db
      .insert(players)
      .values({ name: name.trim() })
      .returning();

    return NextResponse.json(newPlayer);
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      error.message.includes("UNIQUE constraint failed")
    ) {
      return NextResponse.json(
        { error: "Player already exists" },
        { status: 409 }
      );
    }
    console.error("Error creating player:", error);
    return NextResponse.json(
      { error: "Failed to create player" },
      { status: 500 }
    );
  }
}
