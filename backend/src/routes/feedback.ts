import { Router, Response } from 'express';
import { db } from '../lib/db.js';
import { authMiddleware } from '../middleware/auth.js';
import { RequestWithUser } from '../types.js';

const router = Router();

interface Request extends RequestWithUser {}

// GET /api/feedback - Get all feedbacks
router.get('/', async (req: Request, res: Response) => {
  try {
    const feedbacks = await db.feedback.findMany({
      orderBy: {
        createdAt: 'desc',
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

    return res.json({ feedbacks });
  } catch (error) {
    console.error('Error fetching feedbacks:', error);
    return res.status(500).json({ error: 'Failed to fetch feedbacks' });
  }
});

// POST /api/feedback - Create new feedback
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { rating, comment, issueId } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    const feedback = await db.feedback.create({
      data: {
        rating,
        comment: comment || null,
        issueId: issueId || null,
        userId: req.user?.id || null,
      },
    });

    return res.status(201).json({ feedback });
  } catch (error) {
    console.error('Error creating feedback:', error);
    return res.status(500).json({ error: 'Failed to create feedback' });
  }
});

export default router;
