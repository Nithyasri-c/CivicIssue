import { Router, Response } from 'express';
import { db } from '../lib/db.js';
import { authMiddleware } from '../middleware/auth.js';
import { RequestWithUser } from '../types.js';
import { upload } from '../lib/upload.js';

const router = Router();

// Points configuration
const POINTS = {
  ISSUE_REPORTED: 10,
  ISSUE_RESOLVED: 25,
  ISSUE_WITH_PHOTO: 5,
  ISSUE_WITH_LOCATION: 3,
  ISSUE_WITH_GPS: 5,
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

interface Request extends RequestWithUser {}

// GET /api/issues - Get all issues with filters
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string | undefined;
    const assignedTo = req.query.assignedTo as string | undefined;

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
        createdAt: 'desc',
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

    return res.json({ issues, currentUser: req.user });
  } catch (error) {
    console.error('Error fetching issues:', error);
    return res.status(500).json({ error: 'Failed to fetch issues' });
  }
});

// GET /api/issues/:id - Get single issue
router.get('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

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
      return res.status(404).json({ error: 'Issue not found' });
    }

    return res.json({ issue });
  } catch (error) {
    console.error('Error fetching issue:', error);
    return res.status(500).json({ error: 'Failed to fetch issue' });
  }
});

// POST /api/issues - Create new issue
router.post('/', authMiddleware, upload.single('photo'), async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { title, description, category, location, latitude, longitude } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    let photoUrl = null;
    if (req.file) {
      photoUrl = `/uploads/${req.file.filename}`;
    }

    // Calculate points for this issue
    let pointsAwarded = POINTS.ISSUE_REPORTED;
    if (photoUrl) pointsAwarded += POINTS.ISSUE_WITH_PHOTO;
    if (location) pointsAwarded += POINTS.ISSUE_WITH_LOCATION;
    if (latitude && longitude) pointsAwarded += POINTS.ISSUE_WITH_GPS;

    // Parse coordinates
    const lat = latitude ? parseFloat(latitude) : null;
    const lng = longitude ? parseFloat(longitude) : null;

    // Create issue and update user points in a transaction
    const issue = await db.$transaction(async (tx) => {
      // Get current user data
      const currentUser = await tx.user.findUnique({
        where: { id: req.user!.id },
        select: { points: true, issuesReported: true },
      });

      if (!currentUser) throw new Error('User not found');

      const newPoints = currentUser.points + pointsAwarded;
      const newLevel = calculateLevel(newPoints);

      // Update user points
      await tx.user.update({
        where: { id: req.user!.id },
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
          latitude: lat,
          longitude: lng,
          photoUrl,
          status: 'Pending',
          priority: 'Normal',
          reporterId: req.user!.id,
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

    return res.status(201).json({
      issue,
      pointsEarned: pointsAwarded,
      message: `You earned ${pointsAwarded} points for reporting this issue!`,
    });
  } catch (error) {
    console.error('Error creating issue:', error);
    return res.status(500).json({ error: 'Failed to create issue' });
  }
});

// PUT /api/issues/:id - Update issue (status, priority, assign worker)
router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const body = req.body;

    const updateData: Record<string, unknown> = {};

    if (body.status) updateData.status = body.status;
    if (body.priority) updateData.priority = body.priority;
    if (body.assignedToId !== undefined) updateData.assignedToId = body.assignedToId || null;
    if (body.workerNotes !== undefined) updateData.workerNotes = body.workerNotes;
    if (body.proofPhotoUrl !== undefined) updateData.proofPhotoUrl = body.proofPhotoUrl;
    if (body.status === 'Resolved') {
      updateData.completedAt = new Date();
    }

    // Check if we're resolving the issue - award bonus points to reporter
    let bonusPointsAwarded = 0;

    if (body.status === 'Resolved') {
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
      if (existingIssue && existingIssue.status !== 'Resolved') {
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

    return res.json({
      issue,
      bonusPointsAwarded,
      message: bonusPointsAwarded > 0
        ? `Reporter earned ${bonusPointsAwarded} bonus points for resolved issue!`
        : undefined,
    });
  } catch (error) {
    console.error('Error updating issue:', error);
    return res.status(500).json({ error: 'Failed to update issue' });
  }
});

// DELETE /api/issues/:id - Delete issue (admin only)
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user || req.user.role !== 'ADMIN') {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await db.issue.delete({
      where: { id },
    });

    return res.json({ success: true });
  } catch (error) {
    console.error('Error deleting issue:', error);
    return res.status(500).json({ error: 'Failed to delete issue' });
  }
});

export default router;
