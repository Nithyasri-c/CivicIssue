import { Router, Response } from 'express';
import { db } from '../lib/db.js';

const router = Router();

// GET /api/leaderboard - Get leaderboard
router.get('/', async (req, res: Response) => {
  try {
    const role = (req.query.role as string) || 'CITIZEN';
    const limit = parseInt((req.query.limit as string) || '10');

    // Get top users by points
    const leaderboard = await db.user.findMany({
      where: {
        role: role as 'CITIZEN' | 'WORKER' | 'ADMIN',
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
        { points: 'desc' },
        { issuesResolved: 'desc' },
      ],
      take: limit,
    });

    // Add rank to each user
    const rankedLeaderboard = leaderboard.map((user, index) => ({
      ...user,
      rank: index + 1,
    }));

    return res.json({ leaderboard: rankedLeaderboard });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

export default router;
