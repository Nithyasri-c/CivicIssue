import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET leaderboard
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role") || "CITIZEN";
    const limit = parseInt(searchParams.get("limit") || "10");

    // Get top users by points
    const leaderboard = await db.user.findMany({
      where: {
        role: role as "CITIZEN" | "WORKER" | "ADMIN",
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        points: true,
        issuesReported: true,
        issuesResolved: true,
        level: true,
        createdAt: true,
      },
      orderBy: [
        { points: "desc" },
        { issuesResolved: "desc" },
      ],
      take: limit,
    });

    // Add rank to each user
    const rankedLeaderboard = leaderboard.map((user, index) => ({
      ...user,
      rank: index + 1,
    }));

    return NextResponse.json({ leaderboard: rankedLeaderboard });
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    return NextResponse.json(
      { error: "Failed to fetch leaderboard" },
      { status: 500 }
    );
  }
}
