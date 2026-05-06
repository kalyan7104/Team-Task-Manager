const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');
const prisma = new PrismaClient();

// Helper: check if user is admin of project
async function requireAdmin(userId, projectId, res) {
  const member = await prisma.projectMember.findUnique({
    where: { userId_projectId: { userId, projectId } },
  });
  if (!member || member.role !== 'ADMIN') {
    res.status(403).json({ error: 'Admin access required' });
    return false;
  }
  return true;
}

// Helper: check membership
async function requireMember(userId, projectId, res) {
  const member = await prisma.projectMember.findUnique({
    where: { userId_projectId: { userId, projectId } },
  });
  if (!member) {
    res.status(403).json({ error: 'Not a project member' });
    return null;
  }
  return member;
}

// GET /api/projects - list user's projects
router.get('/', auth, async (req, res) => {
  const projects = await prisma.project.findMany({
    where: { members: { some: { userId: req.user.id } } },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      _count: { select: { members: true, tasks: true } },
    },
  });
  res.json(projects);
});

// POST /api/projects - create project
router.post('/', auth, async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Project name required' });

  const project = await prisma.project.create({
    data: {
      name,
      description,
      ownerId: req.user.id,
      members: { create: { userId: req.user.id, role: 'ADMIN' } },
    },
    include: { owner: { select: { id: true, name: true, email: true } } },
  });
  res.status(201).json(project);
});

// GET /api/projects/:id
router.get('/:id', auth, async (req, res) => {
  const projectId = parseInt(req.params.id);
  const member = await requireMember(req.user.id, projectId, res);
  if (!member) return;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      members: { include: { user: { select: { id: true, name: true, email: true } } } },
      tasks: {
        include: {
          assignee: { select: { id: true, name: true, email: true } },
          creator: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });
  res.json({ ...project, currentUserRole: member.role });
});

// PUT /api/projects/:id
router.put('/:id', auth, async (req, res) => {
  const projectId = parseInt(req.params.id);
  if (!(await requireAdmin(req.user.id, projectId, res))) return;

  const { name, description } = req.body;
  const project = await prisma.project.update({
    where: { id: projectId },
    data: { name, description },
  });
  res.json(project);
});

// DELETE /api/projects/:id
router.delete('/:id', auth, async (req, res) => {
  const projectId = parseInt(req.params.id);
  if (!(await requireAdmin(req.user.id, projectId, res))) return;

  await prisma.project.delete({ where: { id: projectId } });
  res.json({ message: 'Project deleted' });
});

// POST /api/projects/:id/members - add member by email
router.post('/:id/members', auth, async (req, res) => {
  const projectId = parseInt(req.params.id);
  if (!(await requireAdmin(req.user.id, projectId, res))) return;

  const { email, role = 'MEMBER' } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(404).json({ error: 'User not found' });

  const existing = await prisma.projectMember.findUnique({
    where: { userId_projectId: { userId: user.id, projectId } },
  });
  if (existing) return res.status(400).json({ error: 'User already a member' });

  const member = await prisma.projectMember.create({
    data: { userId: user.id, projectId, role },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  res.status(201).json(member);
});

// DELETE /api/projects/:id/members/:userId
router.delete('/:id/members/:userId', auth, async (req, res) => {
  const projectId = parseInt(req.params.id);
  if (!(await requireAdmin(req.user.id, projectId, res))) return;

  const userId = parseInt(req.params.userId);
  await prisma.projectMember.delete({
    where: { userId_projectId: { userId, projectId } },
  });
  res.json({ message: 'Member removed' });
});

module.exports = router;
