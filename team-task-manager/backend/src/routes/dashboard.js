const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');
const prisma = new PrismaClient();

router.get('/', auth, async (req, res) => {
  const userId = req.user.id;
  const now = new Date();

  const [projects, tasks] = await Promise.all([
    prisma.project.count({ where: { members: { some: { userId } } } }),
    prisma.task.findMany({
      where: { project: { members: { some: { userId } } } },
      select: { status: true, dueDate: true, assigneeId: true },
    }),
  ]);

  const myTasks = tasks.filter(t => t.assigneeId === userId);
  const overdue = tasks.filter(t => t.dueDate && t.dueDate < now && t.status !== 'DONE');

  res.json({
    totalProjects: projects,
    totalTasks: tasks.length,
    myTasks: myTasks.length,
    overdue: overdue.length,
    byStatus: {
      TODO: tasks.filter(t => t.status === 'TODO').length,
      IN_PROGRESS: tasks.filter(t => t.status === 'IN_PROGRESS').length,
      DONE: tasks.filter(t => t.status === 'DONE').length,
    },
  });
});

module.exports = router;
