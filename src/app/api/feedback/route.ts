import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

// GET all feedbacks
export async function GET() {
  try {
    const feedbacks = await db.feedback.findMany({
      orderBy: {
        createdAt: "desc",
      },
      include: {
        issue: {
          select: {
            id: true,
            title: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json({ feedbacks });
  } catch (error) {
    console.error("Error fetching feedbacks:", error);
    return NextResponse.json(
      { error: "Failed to fetch feedbacks" },
      { status: 500 }
    );
  }
}

// POST new feedback
export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    const body = await request.json();

    const { rating, comment, issueId } = body;

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Rating must be between 1 and 5" },
        { status: 400 }
      );
    }

    const feedback = await db.feedback.create({
      data: {
        rating,
        comment: comment || null,
        issueId: issueId || null,
        userId: user?.id || null,
      },
    });

    return NextResponse.json({ feedback }, { status: 201 });
  } catch (error) {
    console.error("Error creating feedback:", error);
    return NextResponse.json(
      { error: "Failed to create feedback" },
      { status: 500 }
    );
  }
}
