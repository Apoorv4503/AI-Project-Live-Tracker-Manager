import { Router, Response } from 'express';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router({ mergeParams: true });

router.use(authMiddleware as any);

// GET /api/projects/:projectId/activities - Get project activity logs
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    // Validate membership
    const membership = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } }
    });
    const isOwner = await prisma.project.findFirst({
      where: { id: projectId, ownerId: userId }
    });

    if (!membership && !isOwner) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const activities = await prisma.projectActivity.findMany({
      where: { projectId },
      include: {
        user: {
          select: { id: true, name: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 50 // Limit to latest 50 logs
    });

    return res.status(200).json({ activities });
  } catch (error) {
    console.error('Fetch activities error:', error);
    return res.status(500).json({ error: 'Failed to retrieve project activity logs.' });
  }
});

export default router;
