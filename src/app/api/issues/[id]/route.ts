import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

// Points configuration
const POINTS = {
  ISSUE_RESOLVED: 25,  // Bonus points when issue is resolved
};

// Calculate level based on points
function calculateLevel(points: number): number {
  if (points >= 1000) return 10;
  if (points >= 500) return 5;
  if (points >= 250) return 4;
  if (points >= 100) return 3;
  if (points >= 50) return 2;
  return 1;
}

// GET issue by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const issue = await db.issue.findUnique({
      where: { id },
      include: {
        reporter: {
          select: { 
            id: true, 
            name: true, 
            email: true, 
            phone: true, 
            address: true,
            points: true,
            level: true,
          },
        },
        assignedTo: {
          select: { id: true, name: true, email: true, phone: true },
        },
        feedbacks: {
          include: {
            user: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    if (!issue) {
      return NextResponse.json(
        { error: "Issue not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ issue });
  } catch (error) {
    console.error("Error fetching issue:", error);
    return NextResponse.json(
      { error: "Failed to fetch issue" },
      { status: 500 }
    );
  }
}

// PUT update issue (status, priority, assign worker)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSession();
    const { id } = await params;

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const updateData: Record<string, unknown> = {};

    if (body.status) updateData.status = body.status;
    if (body.priority) updateData.priority = body.priority;
    if (body.assignedToId !== undefined) updateData.assignedToId = body.assignedToId || null;
    if (body.workerNotes !== undefined) updateData.workerNotes = body.workerNotes;
    if (body.proofPhotoUrl !== undefined) updateData.proofPhotoUrl = body.proofPhotoUrl;
    if (body.status === "Resolved") {
      updateData.completedAt = new Date();
    }

    // Check if we're resolving the issue - award bonus points to reporter
    let bonusPointsAwarded = 0;
    
    if (body.status === "Resolved") {
      // Get the issue first to find the reporter
      const existingIssue = await db.issue.findUnique({
        where: { id },
        select: { 
          reporterId: true, 
          status: true,
          pointsAwarded: true,
        },
      });

      // Only award bonus if not already resolved
      if (existingIssue && existingIssue.status !== "Resolved") {
        const reporter = await db.user.findUnique({
          where: { id: existingIssue.reporterId },
          select: { points: true, issuesResolved: true },
        });

        if (reporter) {
          const bonus = POINTS.ISSUE_RESOLVED;
          const newPoints = reporter.points + bonus;
          const newLevel = calculateLevel(newPoints);

          // Update reporter's points
          await db.user.update({
            where: { id: existingIssue.reporterId },
            data: {
              points: newPoints,
              issuesResolved: reporter.issuesResolved + 1,
              level: newLevel,
            },
          });

          bonusPointsAwarded = bonus;

          // Update the issue with total points
          updateData.pointsAwarded = (existingIssue.pointsAwarded || 0) + bonus;
        }
      }
    }

    const issue = await db.issue.update({
      where: { id },
      data: updateData,
      include: {
        reporter: {
          select: { id: true, name: true, email: true, points: true, level: true },
        },
        assignedTo: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    return NextResponse.json({ 
      issue,
      bonusPointsAwarded,
      message: bonusPointsAwarded > 0 
        ? `Reporter earned ${bonusPointsAwarded} bonus points for resolved issue!` 
        : undefined,
    });
  } catch (error) {
    console.error("Error updating issue:", error);
    return NextResponse.json(
      { error: "Failed to update issue" },
      { status: 500 }
    );
  }
}

// DELETE issue
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSession();
    const { id } = await params;

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    await db.issue.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting issue:", error);
    return NextResponse.json(
      { error: "Failed to delete issue" },
      { status: 500 }
    );
  }
}
