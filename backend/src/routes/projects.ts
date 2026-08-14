import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// Zod schema for project input validation
const projectSchema = z.object({
  name: z.string().min(2, 'Project name must be at least 2 characters long'),
  description: z.string().optional().nullable(),
  status: z.enum(['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']).optional(),
  startDate: z.string().optional().nullable(),
  deadline: z.string().optional().nullable(),
  repositoryUrl: z.string().url('Invalid repository URL').or(z.string().length(0)).optional().nullable(),
});

const memberSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER']).default('MEMBER'),
});

// Protect all routes with authMiddleware
router.use(authMiddleware as any);

// GET /api/projects - List all projects user is owner or member of
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const projects = await prisma.project.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { members: { some: { userId } } }
        ]
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc',
      }
    });

    return res.status(200).json({ projects });
  } catch (error) {
    console.error('Fetch projects error:', error);
    return res.status(500).json({ error: 'Failed to retrieve projects.' });
  }
});

// GET /api/projects/:id - Get a specific project
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { id } = req.params;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              }
            }
          }
        }
      }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // Check if user is owner or member
    const isOwner = project.ownerId === userId;
    const isMember = project.members.some(member => member.userId === userId);

    if (!isOwner && !isMember) {
      return res.status(403).json({ error: 'Access denied to this project.' });
    }

    return res.status(200).json({ project });
  } catch (error) {
    console.error('Fetch project detail error:', error);
    return res.status(500).json({ error: 'Failed to retrieve project details.' });
  }
});

// POST /api/projects - Create a new project
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const validatedData = projectSchema.parse(req.body);
    const { name, description, status, startDate, deadline, repositoryUrl } = validatedData;

    const project = await prisma.project.create({
      data: {
        name,
        description,
        status: status || 'PLANNING',
        startDate: startDate ? new Date(startDate) : null,
        deadline: deadline ? new Date(deadline) : null,
        repositoryUrl: repositoryUrl || null,
        ownerId: userId,
        members: {
          create: {
            userId: userId,
            role: 'OWNER',
          }
        }
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              }
            }
          }
        }
      }
    });

    return res.status(201).json({ project });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Create project error:', error);
    return res.status(500).json({ error: 'Failed to create project.' });
  }
});

// PATCH /api/projects/:id - Update a project
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { id } = req.params;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const project = await prisma.project.findUnique({
      where: { id },
      include: { members: true }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // Only owner or admin role can update project details
    const isOwner = project.ownerId === userId;
    const isAdmin = project.members.some(member => member.userId === userId && member.role === 'ADMIN');

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'Only owners or admins can modify project details.' });
    }

    const validatedData = projectSchema.parse(req.body);
    const { name, description, status, startDate, deadline, repositoryUrl } = validatedData;

    const updatedProject = await prisma.project.update({
      where: { id },
      data: {
        name: name !== undefined ? name : undefined,
        description: description !== undefined ? description : undefined,
        status: status !== undefined ? status : undefined,
        startDate: startDate !== undefined ? (startDate ? new Date(startDate) : null) : undefined,
        deadline: deadline !== undefined ? (deadline ? new Date(deadline) : null) : undefined,
        repositoryUrl: repositoryUrl !== undefined ? (repositoryUrl || null) : undefined,
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              }
            }
          }
        }
      }
    });

    return res.status(200).json({ project: updatedProject });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Update project error:', error);
    return res.status(500).json({ error: 'Failed to update project.' });
  }
});

// DELETE /api/projects/:id - Delete a project
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { id } = req.params;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const project = await prisma.project.findUnique({
      where: { id }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // Only owner can delete project
    if (project.ownerId !== userId) {
      return res.status(403).json({ error: 'Only the project owner can delete this project.' });
    }

    await prisma.project.delete({
      where: { id }
    });

    return res.status(200).json({ message: 'Project deleted successfully.' });
  } catch (error) {
    console.error('Delete project error:', error);
    return res.status(500).json({ error: 'Failed to delete project.' });
  }
});

// POST /api/projects/:id/members - Add a project member
router.post('/:id/members', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { id } = req.params;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const project = await prisma.project.findUnique({
      where: { id },
      include: { members: true }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // Only owner or admin can add members
    const isOwner = project.ownerId === userId;
    const isAdmin = project.members.some(member => member.userId === userId && member.role === 'ADMIN');

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'Only owners or admins can manage members.' });
    }

    const validatedData = memberSchema.parse(req.body);
    const { email, role } = validatedData;

    // Find the user to add by email
    const targetUser = await prisma.user.findUnique({
      where: { email }
    });

    if (!targetUser) {
      return res.status(404).json({ error: 'User with this email not found.' });
    }

    // Check if user is already a member
    const alreadyMember = project.members.some(member => member.userId === targetUser.id);
    if (alreadyMember) {
      return res.status(400).json({ error: 'User is already a member of this project.' });
    }

    const newMember = await prisma.projectMember.create({
      data: {
        projectId: id,
        userId: targetUser.id,
        role
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      }
    });

    return res.status(201).json({ member: newMember });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Add member error:', error);
    return res.status(500).json({ error: 'Failed to add project member.' });
  }
});

// DELETE /api/projects/:id/members/:userId - Remove a project member
router.delete('/:id/members/:memberUserId', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { id, memberUserId } = req.params;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const project = await prisma.project.findUnique({
      where: { id },
      include: { members: true }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // Check permissions (only owner or admin can remove members)
    const isOwner = project.ownerId === userId;
    const isAdmin = project.members.some(member => member.userId === userId && member.role === 'ADMIN');

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'Only owners or admins can manage members.' });
    }

    // Cannot remove project owner
    if (project.ownerId === memberUserId) {
      return res.status(400).json({ error: 'Cannot remove the project owner.' });
    }

    // Find member record
    const memberRecord = project.members.find(member => member.userId === memberUserId);
    if (!memberRecord) {
      return res.status(404).json({ error: 'Member not found in this project.' });
    }

    await prisma.projectMember.delete({
      where: { id: memberRecord.id }
    });

    return res.status(200).json({ message: 'Member removed successfully.' });
  } catch (error) {
    console.error('Remove member error:', error);
    return res.status(500).json({ error: 'Failed to remove project member.' });
  }
});

export default router;
