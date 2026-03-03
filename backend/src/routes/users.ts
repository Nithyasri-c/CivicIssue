import { Router, Response } from 'express';
import { db } from '../lib/db.js';
import { authMiddleware, adminOnly } from '../middleware/auth.js';
import { hashPassword } from '../lib/auth.js';
import { RequestWithUser } from '../types.js';

const router = Router();

// Extend Request type
interface Request extends RequestWithUser {}

// GET /api/users - Get all users (admin) or workers list
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const role = req.query.role as string | undefined;

    let whereClause: Record<string, unknown> = {};

    if (role) {
      whereClause.role = role;
    }

    // Admin can see all users
    if (req.user?.role === 'ADMIN') {
      const users = await db.user.findMany({
        where: whereClause,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          phone: true,
          address: true,
          isActive: true,
          createdAt: true,
          points: true,
          level: true,
          issuesReported: true,
          issuesResolved: true,
          _count: {
            select: {
              reportedIssues: true,
              assignedIssues: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return res.json({ users });
    }

    // Workers and citizens can only see workers list
    if (role === 'WORKER') {
      const workers = await db.user.findMany({
        where: { role: 'WORKER', isActive: true },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          _count: {
            select: {
              assignedIssues: true,
            },
          },
        },
      });

      return res.json({ users: workers });
    }

    return res.json({ users: [] });
  } catch (error) {
    console.error('Error fetching users:', error);
    return res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// POST /api/users - Create new user (admin only)
router.post('/', authMiddleware, adminOnly, async (req: Request, res: Response) => {
  try {
    const { email, password, name, role, phone, address } = req.body;

    if (!email || !password || !name || !role) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const existingUser = await db.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await hashPassword(password);

    const newUser = await db.user.create({
      data: {
        email: email.toLowerCase(),
        password: hashedPassword,
        name,
        role,
        phone: phone || null,
        address: address || null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        address: true,
        isActive: true,
        createdAt: true,
      },
    });

    return res.status(201).json({ user: newUser });
  } catch (error) {
    console.error('Error creating user:', error);
    return res.status(500).json({ error: 'Failed to create user' });
  }
});

// PUT /api/users/:id - Update user (admin only)
router.put('/:id', authMiddleware, adminOnly, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, phone, address, isActive } = req.body;

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (address !== undefined) updateData.address = address;
    if (isActive !== undefined) updateData.isActive = isActive;

    const user = await db.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        address: true,
        isActive: true,
      },
    });

    return res.json({ user });
  } catch (error) {
    console.error('Error updating user:', error);
    return res.status(500).json({ error: 'Failed to update user' });
  }
});

// DELETE /api/users/:id - Delete user (admin only)
router.delete('/:id', authMiddleware, adminOnly, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Don't allow deleting yourself
    if (id === req.user?.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    await db.user.delete({
      where: { id },
    });

    return res.json({ success: true });
  } catch (error) {
    console.error('Error deleting user:', error);
    return res.status(500).json({ error: 'Failed to delete user' });
  }
});

export default router;
