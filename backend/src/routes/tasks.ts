import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router({ mergeParams: true }); // mergeParams is essential to receive :projectId from parent router

const taskSchema = z.object({
  title: z.string().min(1, 'Task title is required'),
  description: z.string().optional().nullable(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'COMPLETED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  dueDate: z.string().optional().nullable(),
  estimatedHours: z.number().optional().nullable(),
  actualHours: z.number().optional().nullable(),
  tags: z.string().optional(),
  assigneeId: z.string().optional().nullable(),
  milestoneId: z.string().optional().nullable(),
  dependencyIds: z.array(z.string()).optional(),
});

const commentSchema = z.object({
  content: z.string().min(1, 'Comment content is required'),
});

// Helper for activity logging
const logActivity = async (projectId: string, userId: string, type: string, description: string) => {
  try {
    await prisma.projectActivity.create({
      data: {
        projectId,
        userId,
        type,
        description
      }
    });
  } catch (err) {
    console.error('Failed to log project activity:', err);
  }
};

// Protect routes
router.use(authMiddleware as any);

// GET /api/projects/:projectId/tasks - Fetch all tasks
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    // Validate membership
    const membership = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } }
    });
    const projectOwner = await prisma.project.findUnique({
      where: { id: projectId, ownerId: userId }
    });

    if (!membership && !projectOwner) {
      return res.status(403).json({ error: 'Access denied to this project.' });
    }

    const tasks = await prisma.task.findMany({
      where: { projectId },
      include: {
        assignee: {
          select: { id: true, name: true, email: true }
        },
        milestone: {
          select: { id: true, name: true }
        },
        dependencies: {
          select: { id: true, title: true }
        },
        comments: {
          include: {
            author: { select: { id: true, name: true, email: true } }
          },
          orderBy: { createdAt: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.status(200).json({ tasks });
  } catch (error) {
    console.error('Fetch tasks error:', error);
    return res.status(500).json({ error: 'Failed to retrieve tasks.' });
  }
});

// POST /api/projects/:projectId/tasks - Create a task
router.post('/', async (req: AuthRequest, res: Response) => {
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
      return res.status(403).json({ error: 'Only project members can add tasks.' });
    }

    const validatedData = taskSchema.parse(req.body);
    const { 
      title, description, status, priority, dueDate, 
      estimatedHours, actualHours, tags, assigneeId, milestoneId, dependencyIds 
    } = validatedData;

    const task = await prisma.task.create({
      data: {
        title,
        description: description || null,
        status: status || 'TODO',
        priority: priority || 'MEDIUM',
        dueDate: dueDate ? new Date(dueDate) : null,
        estimatedHours: estimatedHours || null,
        actualHours: actualHours || null,
        tags: tags || '',
        projectId,
        assigneeId: assigneeId || null,
        milestoneId: milestoneId || null,
        dependencies: dependencyIds && dependencyIds.length > 0 ? {
          connect: dependencyIds.map(id => ({ id }))
        } : undefined
      },
      include: {
        assignee: { select: { id: true, name: true } },
        milestone: { select: { id: true, name: true } },
        dependencies: { select: { id: true, title: true } }
      }
    });

    // Log Activity
    await logActivity(projectId, userId, 'task_created', `Created task: "${title}"`);

    return res.status(201).json({ task });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Create task error:', error);
    return res.status(500).json({ error: 'Failed to create task.' });
  }
});

// PATCH /api/projects/:projectId/tasks/:taskId - Update a task
router.patch('/:taskId', async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, taskId } = req.params;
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
      return res.status(403).json({ error: 'Only project members can update tasks.' });
    }

    const currentTask = await prisma.task.findUnique({
      where: { id: taskId }
    });

    if (!currentTask) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const validatedData = taskSchema.parse(req.body);
    const { 
      title, description, status, priority, dueDate, 
      estimatedHours, actualHours, tags, assigneeId, milestoneId, dependencyIds 
    } = validatedData;

    // Build update data
    const updateData: any = {
      title: title !== undefined ? title : undefined,
      description: description !== undefined ? description : undefined,
      status: status !== undefined ? status : undefined,
      priority: priority !== undefined ? priority : undefined,
      dueDate: dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : undefined,
      estimatedHours: estimatedHours !== undefined ? estimatedHours : undefined,
      actualHours: actualHours !== undefined ? actualHours : undefined,
      tags: tags !== undefined ? tags : undefined,
      assigneeId: assigneeId !== undefined ? assigneeId : undefined,
      milestoneId: milestoneId !== undefined ? milestoneId : undefined,
    };

    // Handle dependency list updates explicitly
    if (dependencyIds !== undefined) {
      updateData.dependencies = {
        set: dependencyIds.map(id => ({ id }))
      };
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: updateData,
      include: {
        assignee: { select: { id: true, name: true } },
        milestone: { select: { id: true, name: true } },
        dependencies: { select: { id: true, title: true } }
      }
    });

    // Logging Specific Activity Detail
    if (status && status !== currentTask.status) {
      await logActivity(
        projectId, 
        userId, 
        'task_status_updated', 
        `Moved task "${updatedTask.title}" to ${status}`
      );
    } else {
      await logActivity(
        projectId, 
        userId, 
        'task_updated', 
        `Updated details of task: "${updatedTask.title}"`
      );
    }

    return res.status(200).json({ task: updatedTask });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Update task error:', error);
    return res.status(500).json({ error: 'Failed to update task.' });
  }
});

// DELETE /api/projects/:projectId/tasks/:taskId - Delete a task
router.delete('/:taskId', async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, taskId } = req.params;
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
      return res.status(403).json({ error: 'Only project members can delete tasks.' });
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId }
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    await prisma.task.delete({
      where: { id: taskId }
    });

    // Log Activity
    await logActivity(projectId, userId, 'task_deleted', `Deleted task: "${task.title}"`);

    return res.status(200).json({ message: 'Task deleted successfully.' });
  } catch (error) {
    console.error('Delete task error:', error);
    return res.status(500).json({ error: 'Failed to delete task.' });
  }
});

// POST /api/projects/:projectId/tasks/:taskId/comments - Add a comment
router.post('/:taskId/comments', async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, taskId } = req.params;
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

    const validatedData = commentSchema.parse(req.body);
    const { content } = validatedData;

    const comment = await prisma.taskComment.create({
      data: {
        content,
        taskId,
        authorId: userId
      },
      include: {
        author: { select: { id: true, name: true, email: true } }
      }
    });

    return res.status(201).json({ comment });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Create comment error:', error);
    return res.status(500).json({ error: 'Failed to add comment.' });
  }
});

// GET /api/projects/:projectId/tasks/:taskId/comments - Fetch comments
router.get('/:taskId/comments', async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, taskId } = req.params;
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

    const comments = await prisma.taskComment.findMany({
      where: { taskId },
      include: {
        author: { select: { id: true, name: true, email: true } }
      },
      orderBy: { createdAt: 'asc' }
    });

    return res.status(200).json({ comments });
  } catch (error) {
    console.error('Fetch comments error:', error);
    return res.status(500).json({ error: 'Failed to fetch comments.' });
  }
});

// DELETE /api/projects/:projectId/tasks/:taskId/comments/:commentId - Delete comment
router.delete('/:taskId/comments/:commentId', async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, commentId } = req.params;
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const comment = await prisma.taskComment.findUnique({
      where: { id: commentId }
    });

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    // Only comment author or project owner can delete comment
    const project = await prisma.project.findUnique({
      where: { id: projectId }
    });

    if (comment.authorId !== userId && project?.ownerId !== userId) {
      return res.status(403).json({ error: 'Unauthorized to delete this comment.' });
    }

    await prisma.taskComment.delete({
      where: { id: commentId }
    });

    return res.status(200).json({ message: 'Comment deleted successfully.' });
  } catch (error) {
    console.error('Delete comment error:', error);
    return res.status(500).json({ error: 'Failed to delete comment.' });
  }
});

export default router;
