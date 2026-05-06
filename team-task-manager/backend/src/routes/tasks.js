const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');
const prisma = new PrismaClient();

async function getMembership(userId, projectId) {
  return prisma.projectMember.findUnique({
    where: { userId_projectId: { userId, projectId } },
  });
}

// POST /api/tasks - create task
router.post('/', auth, async (req, res) => {
  const { title, description, projectId, assigneeId, dueDate } = req.body;
  if (!title || !projectId) return res.status(400).json({ error: 'Title and projectId required' });

  const member = await getMembership(req.user.id, parseInt(projectId));
  if (!member) return res.status(403).json({ error: 'Not a project member' });

  const task = await prisma.task.create({
    data: {
      title,
      description,
      projectId: parseInt(projectId),
      assigneeId: assigneeId ? parseInt(assigneeId) : null,
      creatorId: req.user.id,
      dueDate: dueDate ? new Date(dueDate) : null,
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true } },
    },
  });
  res.status(201).json(task);
});

// PUT /api/tasks/:id - update task
router.put('/:id', auth, async (req, res) => {
  const task = await prisma.task.findUnique({ where: { id: parseInt(req.params.id) } });
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const member = await getMembership(req.user.id, task.projectId);
  if (!member) return res.status(403).json({ error: 'Not a project member' });

  // Members can only update status of their own tasks; admins can update anything
  const { title, description, status, assigneeId, dueDate } = req.body;
  const isAdmin = member.role === 'ADMIN';
  const isAssignee = task.assigneeId === req.user.id;
  const isCreator = task.creatorId === req.user.id;

  if (!isAdmin && !isAssignee && !isCreator)
    return res.status(403).json({ error: 'Not authorized to update this task' });

  const data = { status };
  if (isAdmin || isCreator) {
    Object.assign(data, {
      title,
      description,
      assigneeId: assigneeId !== undefined ? (assigneeId ? parseInt(assigneeId) : null) : undefined,
      dueDate: dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : undefined,
    });
  }

  const updated = await prisma.task.update({
    where: { id: parseInt(req.params.id) },
    data,
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true } },
    },
  });
  res.json(updated);
});

// DELETE /api/tasks/:id
router.delete('/:id', auth, async (req, res) => {
  const task = await prisma.task.findUnique({ where: { id: parseInt(req.params.id) } });
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const member = await getMembership(req.user.id, task.projectId);
  if (!member || (member.role !== 'ADMIN' && task.creatorId !== req.user.id))
    return res.status(403).json({ error: 'Not authorized' });

  await prisma.task.delete({ where: { id: parseInt(req.params.id) } });
  res.json({ message: 'Task deleted' });
});

module.exports = router;
