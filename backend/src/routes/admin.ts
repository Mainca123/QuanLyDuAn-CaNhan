import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, requireAdmin } from '../middleware/auth';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

function isValidVNPhone(raw: string): boolean {
  const cleaned = raw.replace(/[\s.-]/g, '').replace(/^\+84/, '0');
  return /^(0(3|5|7|8|9)\d{8}|02\d{9})$/.test(cleaned);
}

adminRouter.get('/overview', async (_req, res) => {
  const [contractors, adminsCount, projects, workers, categories] = await Promise.all([
    prisma.user.findMany({ where: { role: 'CONTRACTOR' }, orderBy: { createdAt: 'desc' } }),
    prisma.user.count({ where: { role: 'ADMIN', active: true } }),
    prisma.project.findMany(),
    prisma.worker.findMany(),
    prisma.expenseCategory.findMany(),
  ]);

  const contractorSummaries = contractors.map((c) => {
    const cProjects = projects.filter((p) => p.ownerId === c.id);
    const cWorkers = workers.filter((w) => w.ownerId === c.id);
    const cCategories = categories.filter((cat) => cat.ownerId === c.id);
    return {
      id: c.id,
      username: c.username,
      name: c.name,
      phone: c.phone,
      active: c.active,
      projectCount: cProjects.length,
      workerCount: cWorkers.length,
      categoryCount: cCategories.length,
    };
  });

  res.json({
    stats: {
      totalContractors: contractors.length,
      activeContractors: contractors.filter((c) => c.active).length,
      totalProjects: projects.length,
      settledProjects: projects.filter((p) => p.settled).length,
      totalWorkers: workers.length,
      totalAdmins: adminsCount,
    },
    contractors: contractorSummaries,
  });
});

adminRouter.get('/contractors', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const contractors = await prisma.user.findMany({
    where: { role: 'CONTRACTOR' },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { projects: true, workers: true, categories: true } },
    },
  });
  const filtered = q
    ? contractors.filter((c) =>
        `${c.name} ${c.username} ${c.phone}`.toLowerCase().includes(q)
      )
    : contractors;

  res.json(
    filtered.map((c) => ({
      id: c.id,
      username: c.username,
      name: c.name,
      phone: c.phone,
      active: c.active,
      projectCount: c._count.projects,
      workerCount: c._count.workers,
      categoryCount: c._count.categories,
    }))
  );
});

const createContractorSchema = z.object({
  name: z.string().trim().min(1),
  username: z.string().trim().min(2).max(40),
  password: z.string().min(4).max(60),
  phone: z.string().trim().min(1).max(25),
  categories: z.array(z.string().trim().min(1)).min(1),
});

adminRouter.post('/contractors', async (req, res) => {
  const parsed = createContractorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Vui lòng điền đủ thông tin chủ thầu và ít nhất 1 danh mục chi.' });
    return;
  }
  const { name, username, password, phone, categories } = parsed.data;
  if (!isValidVNPhone(phone)) {
    res.status(400).json({ error: 'Số điện thoại không hợp lệ (gồm 10 số bắt đầu bằng 03, 05, 07, 08, 09).' });
    return;
  }
  const existing = await prisma.user.findFirst({
    where: { username: { equals: username, mode: 'insensitive' } },
  });
  if (existing) {
    res.status(409).json({ error: 'Tên đăng nhập này đã tồn tại.' });
    return;
  }

  const uniqueCats = [...new Set(categories.map((c) => c.trim()).filter(Boolean))];
  const passwordHash = await bcrypt.hash(password, 10);

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { name, username, passwordHash, phone, role: 'CONTRACTOR', active: true },
    });
    await tx.expenseCategory.createMany({
      data: uniqueCats.map((catName) => ({ ownerId: user.id, name: catName })),
    });
    return user;
  });

  res.status(201).json({
    id: created.id,
    username: created.username,
    name: created.name,
    phone: created.phone,
    active: created.active,
    categoryCount: uniqueCats.length,
  });
});

const updateContractorSchema = z.object({
  name: z.string().trim().min(1).optional(),
  username: z.string().trim().min(2).max(40).optional(),
  password: z.string().min(4).max(60).optional(),
  phone: z.string().trim().max(25).optional(),
  active: z.boolean().optional(),
});

adminRouter.patch('/contractors/:id', async (req, res) => {
  const parsed = updateContractorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dữ liệu cập nhật không hợp lệ.' });
    return;
  }
  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!target || target.role !== 'CONTRACTOR') {
    res.status(404).json({ error: 'Không tìm thấy chủ thầu.' });
    return;
  }
  const data: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) data.name = parsed.data.name;
  if (parsed.data.phone !== undefined) data.phone = parsed.data.phone;
  if (parsed.data.active !== undefined) data.active = parsed.data.active;
  if (parsed.data.username !== undefined) {
    const dup = await prisma.user.findFirst({
      where: { id: { not: target.id }, username: { equals: parsed.data.username, mode: 'insensitive' } },
    });
    if (dup) {
      res.status(409).json({ error: 'Tên đăng nhập này đã tồn tại.' });
      return;
    }
    data.username = parsed.data.username;
  }
  if (parsed.data.password) {
    data.passwordHash = await bcrypt.hash(parsed.data.password, 10);
  }

  const updated = await prisma.user.update({ where: { id: target.id }, data });
  res.json({
    id: updated.id,
    username: updated.username,
    name: updated.name,
    phone: updated.phone,
    active: updated.active,
  });
});

adminRouter.get('/contractors/:id/detail', async (req, res) => {
  const contractor = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!contractor || contractor.role !== 'CONTRACTOR') {
    res.status(404).json({ error: 'Không tìm thấy chủ thầu.' });
    return;
  }
  const [categories, projects, workers] = await Promise.all([
    prisma.expenseCategory.findMany({
      where: { ownerId: contractor.id },
      include: { _count: { select: { entries: true } } },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.project.findMany({
      where: { ownerId: contractor.id },
      include: { _count: { select: { projectWorkers: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.worker.findMany({
      where: { ownerId: contractor.id },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  res.json({
    contractor: {
      id: contractor.id,
      username: contractor.username,
      name: contractor.name,
      phone: contractor.phone,
      active: contractor.active,
    },
    categories: categories.map((c) => ({ id: c.id, name: c.name, usageCount: c._count.entries })),
    projects: projects.map((p) => ({
      id: p.id,
      name: p.name,
      place: p.place,
      startDate: p.startDate,
      endDate: p.endDate,
      settled: p.settled,
      settledAt: p.settledAt,
      workerCount: p._count.projectWorkers,
    })),
    workers,
  });
});

const adminCreateProjectSchema = z.object({
  name: z.string().trim().min(1).max(160),
  place: z.string().trim().max(200).optional(),
  budget: z.coerce.number().int().min(0).optional(),
  startDate: z.string().trim().max(20).optional(),
  endDate: z.string().trim().max(20).optional(),
});

adminRouter.post('/contractors/:id/projects', async (req, res) => {
  const contractor = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!contractor || contractor.role !== 'CONTRACTOR') {
    res.status(404).json({ error: 'Không tìm thấy chủ thầu.' });
    return;
  }
  const parsed = adminCreateProjectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Vui lòng nhập tên dự án hợp lệ.' });
    return;
  }
  const created = await prisma.project.create({
    data: {
      ownerId: contractor.id,
      name: parsed.data.name,
      place: parsed.data.place ?? '',
      budget: BigInt(parsed.data.budget ?? 0),
      startDate: parsed.data.startDate ?? '',
      endDate: parsed.data.endDate ?? '',
    },
  });
  res.status(201).json({
    id: created.id,
    name: created.name,
    place: created.place,
    startDate: created.startDate,
    endDate: created.endDate,
    settled: created.settled,
    settledAt: created.settledAt,
    workerCount: 0,
  });
});

const adminCreateWorkerSchema = z.object({
  name: z.string().trim().min(1).max(120),
  role: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(25).optional(),
  avatarUrl: z.string().trim().max(500).optional(),
  projectId: z.string().trim().optional(),
});

adminRouter.post('/contractors/:id/workers', async (req, res) => {
  const contractor = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!contractor || contractor.role !== 'CONTRACTOR') {
    res.status(404).json({ error: 'Không tìm thấy chủ thầu.' });
    return;
  }
  const parsed = adminCreateWorkerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Vui lòng nhập họ tên nhân công.' });
    return;
  }
  if (parsed.data.phone && !isValidVNPhone(parsed.data.phone)) {
    res.status(400).json({ error: 'Số điện thoại không hợp lệ (gồm 10 số bắt đầu bằng 03, 05, 07, 08, 09).' });
    return;
  }
  let validProjectId: string | null = null;
  if (parsed.data.projectId) {
    const project = await prisma.project.findFirst({
      where: { id: parsed.data.projectId, ownerId: contractor.id },
    });
    if (!project) {
      res.status(400).json({ error: 'Dự án được chọn không thuộc chủ thầu này.' });
      return;
    }
    validProjectId = project.id;
  }
  const created = await prisma.worker.create({
    data: {
      ownerId: contractor.id,
      name: parsed.data.name,
      role: parsed.data.role ?? '',
      phone: parsed.data.phone ?? '',
      avatarUrl: parsed.data.avatarUrl ?? '',
      ...(validProjectId
        ? { projectWorkers: { create: { projectId: validProjectId } } }
        : {}),
    },
  });
  res.status(201).json(created);
});

adminRouter.post('/contractors/:id/categories', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) {
    res.status(400).json({ error: 'Nhập tên danh mục chi.' });
    return;
  }
  const existing = await prisma.expenseCategory.findFirst({
    where: { ownerId: req.params.id, name: { equals: name, mode: 'insensitive' } },
  });
  if (existing) {
    res.status(409).json({ error: 'Chủ thầu này đã có danh mục mang tên này.' });
    return;
  }
  const created = await prisma.expenseCategory.create({ data: { ownerId: req.params.id, name } });
  res.status(201).json(created);
});

adminRouter.patch('/categories/:id', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) {
    res.status(400).json({ error: 'Nhập tên danh mục.' });
    return;
  }
  const cat = await prisma.expenseCategory.findUnique({ where: { id: req.params.id } });
  if (!cat) {
    res.status(404).json({ error: 'Không tìm thấy danh mục.' });
    return;
  }
  const dup = await prisma.expenseCategory.findFirst({
    where: { ownerId: cat.ownerId, id: { not: cat.id }, name: { equals: name, mode: 'insensitive' } },
  });
  if (dup) {
    res.status(409).json({ error: 'Danh mục này đã tồn tại.' });
    return;
  }
  const updated = await prisma.expenseCategory.update({ where: { id: cat.id }, data: { name } });
  res.json(updated);
});

adminRouter.delete('/categories/:id', async (req, res) => {
  const cat = await prisma.expenseCategory.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { entries: true } } },
  });
  if (!cat) {
    res.status(404).json({ error: 'Không tìm thấy danh mục.' });
    return;
  }
  const count = await prisma.expenseCategory.count({ where: { ownerId: cat.ownerId } });
  if (count <= 1) {
    res.status(400).json({ error: 'Mỗi chủ thầu cần giữ ít nhất một danh mục chi.' });
    return;
  }
  if (cat._count.entries > 0) {
    res.status(400).json({ error: 'Danh mục đang được dùng trong sổ chi.' });
    return;
  }
  await prisma.expenseCategory.delete({ where: { id: cat.id } });
  res.json({ ok: true });
});

adminRouter.get('/staff', async (_req, res) => {
  const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, orderBy: { createdAt: 'asc' } });
  res.json(admins.map((u) => ({ id: u.id, username: u.username, name: u.name, phone: u.phone, active: u.active })));
});

adminRouter.post('/staff', async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(1),
    username: z.string().trim().min(2).max(40),
    password: z.string().min(4).max(60),
    phone: z.string().trim().max(25).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Nhập đủ họ tên, tên đăng nhập và mật khẩu.' });
    return;
  }
  const dup = await prisma.user.findFirst({
    where: { username: { equals: parsed.data.username, mode: 'insensitive' } },
  });
  if (dup) {
    res.status(409).json({ error: 'Tên đăng nhập này đã tồn tại.' });
    return;
  }
  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const created = await prisma.user.create({
    data: {
      name: parsed.data.name,
      username: parsed.data.username,
      passwordHash,
      phone: parsed.data.phone ?? '',
      role: 'ADMIN',
      active: true,
    },
  });
  res.status(201).json({ id: created.id, username: created.username, name: created.name, phone: created.phone, active: created.active });
});

adminRouter.delete('/staff/:id', async (req, res) => {
  if (req.params.id === req.user?.id) {
    res.status(400).json({ error: 'Không thể xóa tài khoản đang đăng nhập.' });
    return;
  }
  const count = await prisma.user.count({ where: { role: 'ADMIN', active: true } });
  if (count <= 1) {
    res.status(400).json({ error: 'Cần giữ ít nhất một tài khoản Admin.' });
    return;
  }
  await prisma.user.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});
