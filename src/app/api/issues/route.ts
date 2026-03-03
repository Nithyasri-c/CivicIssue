import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

// Points configuration
const POINTS = {
  ISSUE_REPORTED: 10,      // Points for reporting an issue
  ISSUE_RESOLVED: 25,      // Bonus points when issue is resolved
  ISSUE_WITH_PHOTO: 5,     // Bonus for including photo
  ISSUE_WITH_LOCATION: 3,  // Bonus for including location
  ISSUE_WITH_GPS: 5,       // Bonus for including GPS coordinates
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

// GET all issues
export async function GET(request: NextRequest) {
  try {
    const user = await getSession();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const assignedTo = searchParams.get("assignedTo");

    let whereClause: Record<string, unknown> = {};

    // Filter by reporter (for citizen dashboard)
    if (userId) {
      whereClause.reporterId = userId;
    }

    // Filter by assigned worker (for worker dashboard)
    if (assignedTo) {
      whereClause.assignedToId = assignedTo;
    }

    const issues = await db.issue.findMany({
      where: whereClause,
      orderBy: {
        createdAt: "desc",
      },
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
      },
    });

    return NextResponse.json({ issues, currentUser: user });
  } catch (error) {
    console.error("Error fetching issues:", error);
    return NextResponse.json(
      { error: "Failed to fetch issues" },
      { status: 500 }
    );
  }
}

// POST new issue
export async function POST(request: NextRequest) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const formData = await request.formData();

    const title = formData.get("title") as string;
    const description = formData.get("description") as string;
    const category = formData.get("category") as string;
    const location = formData.get("location") as string;
    const latitudeStr = formData.get("latitude") as string | null;
    const longitudeStr = formData.get("longitude") as string | null;
    const photo = formData.get("photo") as File | null;

    // Parse coordinates
    const latitude = latitudeStr ? parseFloat(latitudeStr) : null;
    const longitude = longitudeStr ? parseFloat(longitudeStr) : null;

    if (!title || !description || !category) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    let photoUrl = null;
    if (photo && photo.size > 0) {
      photoUrl = `/uploads/${Date.now()}-${photo.name}`;
    }

    // Calculate points for this issue
    let pointsAwarded = POINTS.ISSUE_REPORTED;
    if (photoUrl) pointsAwarded += POINTS.ISSUE_WITH_PHOTO;
    if (location) pointsAwarded += POINTS.ISSUE_WITH_LOCATION;
    if (latitude && longitude) pointsAwarded += POINTS.ISSUE_WITH_GPS; // Bonus for GPS

    // Create issue and update user points in a transaction
    const issue = await db.$transaction(async (tx) => {
      // Get current user data
      const currentUser = await tx.user.findUnique({
        where: { id: user.id },
        select: { points: true, issuesReported: true },
      });

      if (!currentUser) throw new Error("User not found");

      const newPoints = currentUser.points + pointsAwarded;
      const newLevel = calculateLevel(newPoints);

      // Update user points
      await tx.user.update({
        where: { id: user.id },
        data: {
          points: newPoints,
          issuesReported: currentUser.issuesReported + 1,
          level: newLevel,
        },
      });

      // Create the issue
      const newIssue = await tx.issue.create({
        data: {
          title,
          description,
          category,
          location: location || null,
          latitude,
          longitude,
          photoUrl,
          status: "Pending",
          priority: "Normal",
          reporterId: user.id,
          pointsAwarded,
        },
        include: {
          reporter: {
            select: { id: true, name: true, email: true, points: true, level: true },
          },
        },
      });

      return newIssue;
    });

    return NextResponse.json({ 
      issue, 
      pointsEarned: pointsAwarded,
      message: `You earned ${pointsAwarded} points for reporting this issue!`
    }, { status: 201 });
  } catch (error) {
    console.error("Error creating issue:", error);
    return NextResponse.json(
      { error: "Failed to create issue" },
      { status: 500 }
    );
  }
}
