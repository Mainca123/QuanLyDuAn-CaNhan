import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { prisma, toNumber, todayVN } from '../lib/prisma';
import { requireAuth, resolveOwnerId } from '../middleware/auth';
import { saveUploadedImage } from '../lib/storage';

export const contractorRouter = Router();
contractorRouter.use(requireAuth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    cb(null, ok);
  },
});

function serializeProject(p: {
  id: string;
  ownerId: string;
  name: string;
  place: string;
  budget: bigint;
  startDate: string;
  endDate: string;
  settled: boolean;
  settledAt: string;
  projectWorkers?: { workerId: string }[];
}) {
  return {
    id: p.id,
    ownerId: p.ownerId,
    name: p.name,
    place: p.place,
    budget: toNumber(p.budget),
    startDate: p.startDate,
    endDate: p.endDate,
    settled: p.settled,
    settledAt: p.settledAt,
    workerIds: p.projectWorkers ? p.projectWorkers.map((pw) => pw.workerId) : undefined,
  };
}

function serializeEntry(e: {
  id: string;
  ownerId: string;
  projectId: string;
  type: string;
  title: string;
  amount: bigint;
  entryDate: string;
  categoryId: string | null;
  workerId: string | null;
  paidAt: string;
  receiptUrl: string;
  note: string;
  createdBy: string;
}) {
  return {
    id: e.id,
    ownerId: e.ownerId,
    projectId: e.projectId,
    type: e.type,
    title: e.title,
    amount: toNumber(e.amount),
    entryDate: e.entryDate,
    categoryId: e.categoryId,
    workerId: e.workerId,
    paidAt: e.paidAt,
    receiptUrl: e.receiptUrl,
    note: e.note,
    createdBy: e.createdBy,
  };
}

// --- CATEGORIES (Read-only for Contractor; Admin manages via /api/admin) ---
contractorRouter.get('/categories', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  if (!ownerId) {
    res.status(400).json({ error: 'Thiếu thông tin chủ thầu.' });
    return;
  }
  const categories = await prisma.expenseCategory.findMany({
    where: { ownerId },
    orderBy: { createdAt: 'asc' },
  });
  res.json(categories);
});

// --- UPLOADS (Google Cloud Storage with automatic local fallback) ---
contractorRouter.post('/uploads', upload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP tối đa 10 MB.' });
    return;
  }
  const ownerId = resolveOwnerId(req) || req.user!.id;
  try {
    const saved = await saveUploadedImage({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      ownerId,
    });
    res.status(201).json(saved);
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Không thể tải ảnh lên Google Cloud Storage. Kiểm tra lại cấu hình GCS trong .env.' });
  }
});

// --- PROJECTS ---
contractorRouter.get('/projects', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  if (!ownerId) {
    res.status(400).json({ error: 'Thiếu thông tin chủ thầu.' });
    return;
  }
  const projects = await prisma.project.findMany({
    where: { ownerId },
    include: { projectWorkers: { select: { workerId: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(projects.map(serializeProject));
});

const createProjectSchema = z.object({
  ownerId: z.string().optional(),
  name: z.string().trim().min(1).max(100),
  place: z.string().trim().min(1).max(120),
  budget: z.number().int().positive(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  workerIds: z.array(z.string()).default([]),
});

contractorRouter.post('/projects', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  if (!ownerId) {
    res.status(400).json({ error: 'Thiếu thông tin chủ thầu.' });
    return;
  }
  const parsed = createProjectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Vui lòng điền đủ tên, địa điểm, ngân sách và ngày bắt đầu/kết thúc.' });
    return;
  }
  const { name, place, budget, startDate, endDate, workerIds } = parsed.data;
  if (endDate < startDate) {
    res.status(400).json({ error: 'Ngày dự kiến kết thúc phải từ ngày bắt đầu trở đi.' });
    return;
  }

  const validWorkers = workerIds.length
    ? await prisma.worker.findMany({ where: { ownerId, id: { in: workerIds } }, select: { id: true } })
    : [];

  const created = await prisma.project.create({
    data: {
      ownerId,
      name,
      place,
      budget: BigInt(budget),
      startDate,
      endDate,
      projectWorkers: { create: validWorkers.map((w) => ({ workerId: w.id })) },
    },
    include: { projectWorkers: { select: { workerId: true } } },
  });
  res.status(201).json(serializeProject(created));
});

contractorRouter.patch('/projects/:id', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const existing = await prisma.project.findUnique({ where: { id: req.params.id } });
  if (!existing || (req.user?.role !== 'ADMIN' && existing.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }
  const schema = z.object({
    name: z.string().trim().min(1).max(100).optional(),
    place: z.string().trim().min(1).max(120).optional(),
    budget: z.number().int().positive().optional(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dữ liệu dự án không hợp lệ.' });
    return;
  }
  const nextStart = parsed.data.startDate ?? existing.startDate;
  const nextEnd = parsed.data.endDate ?? existing.endDate;
  if (nextEnd && nextEnd < nextStart) {
    res.status(400).json({ error: 'Ngày dự kiến kết thúc phải từ ngày bắt đầu trở đi.' });
    return;
  }
  const updated = await prisma.project.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.place !== undefined ? { place: parsed.data.place } : {}),
      ...(parsed.data.budget !== undefined ? { budget: BigInt(parsed.data.budget) } : {}),
      ...(parsed.data.startDate !== undefined ? { startDate: parsed.data.startDate } : {}),
      ...(parsed.data.endDate !== undefined ? { endDate: parsed.data.endDate } : {}),
    },
    include: { projectWorkers: { select: { workerId: true } } },
  });
  res.json(serializeProject(updated));
});

contractorRouter.delete('/projects/:id', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const existing = await prisma.project.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { entries: true, attendance: true } } },
  });
  if (!existing || (req.user?.role !== 'ADMIN' && existing.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }
  if (existing._count.entries > 0 || existing._count.attendance > 0) {
    res.status(400).json({ error: 'Dự án đang có giao dịch hoặc bản ghi chấm công.' });
    return;
  }
  await prisma.project.delete({ where: { id: existing.id } });
  res.json({ ok: true });
});

function isValidVNPhone(raw: string): boolean {
  const cleaned = raw.replace(/[\s.-]/g, '').replace(/^\+84/, '0');
  return /^(0(3|5|7|8|9)\d{8}|02\d{9})$/.test(cleaned);
}

function dateVN(iso: string): string {
  return iso ? iso.split('-').reverse().join('/') : '';
}

function shiftIsoDate(iso: string, deltaDays: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

function diffIsoDays(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T12:00:00Z`).getTime();
  const b = new Date(`${toIso}T12:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

// Start project early: shift startDate to today and shift endDate by same offset
contractorRouter.post('/projects/:id/start-early', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const existing = await prisma.project.findUnique({
    where: { id: req.params.id },
    include: { projectWorkers: { select: { workerId: true } } },
  });
  if (!existing || (req.user?.role !== 'ADMIN' && existing.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }
  if (existing.settled) {
    res.status(400).json({ error: 'Dự án đã quyết toán.' });
    return;
  }
  const today = todayVN();
  if (!existing.startDate || existing.startDate <= today) {
    res.json(serializeProject(existing));
    return;
  }
  const deltaDays = diffIsoDays(existing.startDate, today); // negative
  const nextEnd = existing.endDate ? shiftIsoDate(existing.endDate, deltaDays) : '';
  const updated = await prisma.project.update({
    where: { id: existing.id },
    data: { startDate: today, endDate: nextEnd },
    include: { projectWorkers: { select: { workerId: true } } },
  });
  res.json(serializeProject(updated));
});

// Add-only workers to project (with optional per-worker dailyRate saved in settlement_lines)
contractorRouter.post('/projects/:id/workers', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const proj = await prisma.project.findUnique({ where: { id: req.params.id } });
  if (!proj || (req.user?.role !== 'ADMIN' && proj.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }
  if (proj.settled) {
    res.status(400).json({ error: 'Dự án đã quyết toán, không thể thêm nhân công.' });
    return;
  }
  const workerIds: string[] = Array.isArray(req.body?.workerIds) ? req.body.workerIds : [];
  if (!workerIds.length) {
    res.status(400).json({ error: 'Chọn ít nhất một nhân công.' });
    return;
  }
  const rawRates = req.body?.rates && typeof req.body.rates === 'object' ? (req.body.rates as Record<string, unknown>) : {};
  const valid = await prisma.worker.findMany({
    where: { ownerId: proj.ownerId, id: { in: workerIds } },
    select: { id: true },
  });
  await prisma.$transaction(async (tx) => {
    await tx.projectWorker.createMany({
      data: valid.map((w) => ({ projectId: proj.id, workerId: w.id })),
      skipDuplicates: true,
    });
    for (const w of valid) {
      const rateNum = Number(rawRates[w.id]);
      if (Number.isFinite(rateNum) && rateNum >= 0 && rawRates[w.id] !== undefined) {
        const rateInt = Math.round(rateNum);
        await tx.settlementLine.upsert({
          where: { projectId_workerId: { projectId: proj.id, workerId: w.id } },
          create: { projectId: proj.id, workerId: w.id, dailyRate: BigInt(rateInt) },
          update: { dailyRate: BigInt(rateInt) },
        });
      }
    }
  });
  const all = await prisma.projectWorker.findMany({ where: { projectId: proj.id } });
  res.json({ workerIds: all.map((pw) => pw.workerId) });
});

// Update a single worker's dailyRate in a project (editable from Workers tab)
contractorRouter.patch('/projects/:id/workers/:workerId/rate', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const proj = await prisma.project.findUnique({ where: { id: req.params.id } });
  if (!proj || (req.user?.role !== 'ADMIN' && proj.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }
  if (proj.settled) {
    res.status(400).json({ error: 'Dự án đã quyết toán, không thể sửa tiền công tại đây.' });
    return;
  }
  const dailyRate = Math.round(Number(req.body?.dailyRate));
  if (!Number.isFinite(dailyRate) || dailyRate < 0) {
    res.status(400).json({ error: 'Mức tiền công không hợp lệ.' });
    return;
  }
  const worker = await prisma.worker.findFirst({ where: { id: req.params.workerId, ownerId: proj.ownerId } });
  if (!worker) {
    res.status(404).json({ error: 'Không tìm thấy nhân công.' });
    return;
  }
  await prisma.settlementLine.upsert({
    where: { projectId_workerId: { projectId: proj.id, workerId: worker.id } },
    create: { projectId: proj.id, workerId: worker.id, dailyRate: BigInt(dailyRate) },
    update: { dailyRate: BigInt(dailyRate) },
  });
  res.json({ projectId: proj.id, workerId: worker.id, dailyRate });
});

// Project summary (used by Home / Finance)
contractorRouter.get('/projects/:id/summary', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const proj = await prisma.project.findUnique({
    where: { id: req.params.id },
    include: { projectWorkers: { select: { workerId: true } }, settlementLines: true },
  });
  if (!proj || (req.user?.role !== 'ADMIN' && proj.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }
  const [entries, shifts] = await Promise.all([
    prisma.ledgerEntry.findMany({ where: { projectId: proj.id }, orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }] }),
    prisma.attendanceRecord.findMany({ where: { projectId: proj.id }, orderBy: [{ workDate: 'desc' }] }),
  ]);

  let expenses = 0;
  let advances = 0;
  let reimbursed = 0;
  let pending = 0;
  for (const e of entries) {
    const amt = toNumber(e.amount);
    if (e.type === 'EXPENSE') expenses += amt;
    else if (e.type === 'ADVANCE') advances += amt;
    else if (e.type === 'OUTLAY') {
      if (e.paidAt) reimbursed += amt;
      else pending += amt;
    }
  }
  const rateByWorker = new Map<string, number>();
  for (const line of proj.settlementLines) {
    rateByWorker.set(line.workerId, toNumber(line.dailyRate));
  }
  let laborCost = 0;
  for (const s of shifts) {
    const rate = rateByWorker.get(s.workerId) ?? 0;
    laborCost += Math.round(s.units * rate);
  }
  const laborRemaining = Math.max(0, laborCost - advances);
  const spent = expenses + advances + reimbursed;
  const budget = toNumber(proj.budget);
  const balance = budget - spent;
  const projectedSpent = expenses + reimbursed + pending + Math.max(laborCost, advances);
  const available = budget - projectedSpent;
  const units = shifts.reduce((s, x) => s + x.units, 0);
  const people = new Set(shifts.filter((x) => x.units > 0).map((x) => x.workerId)).size;

  res.json({
    project: serializeProject(proj),
    stats: {
      budget,
      expenses,
      advances,
      reimbursed,
      pending,
      laborCost,
      laborRemaining,
      spent,
      balance,
      available,
      units,
      people,
    },
    entries: entries.map(serializeEntry),
    shifts,
  });
});

// --- SETTLEMENT & PAYROLL ---
contractorRouter.get('/projects/:id/settlement', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const proj = await prisma.project.findUnique({
    where: { id: req.params.id },
    include: { projectWorkers: true, settlementLines: true },
  });
  if (!proj || (req.user?.role !== 'ADMIN' && proj.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }
  const [shifts, entries] = await Promise.all([
    prisma.attendanceRecord.findMany({ where: { projectId: proj.id } }),
    prisma.ledgerEntry.findMany({ where: { projectId: proj.id } }),
  ]);

  const workerIdSet = new Set<string>([
    ...proj.projectWorkers.map((pw) => pw.workerId),
    ...shifts.map((s) => s.workerId),
    ...entries.filter((e) => e.workerId).map((e) => e.workerId as string),
  ]);
  const workers = await prisma.worker.findMany({
    where: { ownerId: proj.ownerId, id: { in: [...workerIdSet] } },
    orderBy: { createdAt: 'asc' },
  });

  const lineMap = new Map(proj.settlementLines.map((l) => [l.workerId, l]));
  const rows = workers
    .map((w) => {
      const units = shifts.filter((s) => s.workerId === w.id).reduce((sum, s) => sum + s.units, 0);
      const advances = entries
        .filter((e) => e.workerId === w.id && e.type === 'ADVANCE')
        .reduce((sum, e) => sum + toNumber(e.amount), 0);
      const unpaidOutlays = entries
        .filter((e) => e.workerId === w.id && e.type === 'OUTLAY' && !e.paidAt)
        .reduce((sum, e) => sum + toNumber(e.amount), 0);
      const line = lineMap.get(w.id);
      const dailyRate = line ? toNumber(line.dailyRate) : 0;
      const wage = Math.round(units * dailyRate);
      const net = wage + unpaidOutlays - advances;
      return {
        worker: w,
        units,
        advances,
        unpaidOutlays,
        dailyRate,
        wage,
        net,
        salaryPaid: line?.salaryPaid ?? false,
        salaryPaidAt: line?.salaryPaidAt ?? '',
      };
    })
    .filter((r) => r.units > 0 || r.advances > 0 || r.unpaidOutlays > 0);

  res.json({ project: serializeProject(proj), rows });
});

contractorRouter.post('/projects/:id/settlement', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const proj = await prisma.project.findUnique({ where: { id: req.params.id } });
  if (!proj || (req.user?.role !== 'ADMIN' && proj.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }
  const schema = z.object({
    rates: z.array(z.object({ workerId: z.string(), dailyRate: z.number().int().min(0) })),
    markSettled: z.boolean().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dữ liệu quyết toán không hợp lệ.' });
    return;
  }

  const requestedWorkerIds = [...new Set(parsed.data.rates.map((r) => r.workerId))];
  const ownedWorkers = await prisma.worker.findMany({
    where: { ownerId: proj.ownerId, id: { in: requestedWorkerIds } },
    select: { id: true },
  });
  if (ownedWorkers.length !== requestedWorkerIds.length) {
    res.status(403).json({ error: 'Có nhân công không thuộc chủ thầu của dự án này.' });
    return;
  }

  const today = todayVN();
  await prisma.$transaction(async (tx) => {
    for (const r of parsed.data.rates) {
      await tx.settlementLine.upsert({
        where: { projectId_workerId: { projectId: proj.id, workerId: r.workerId } },
        create: { projectId: proj.id, workerId: r.workerId, dailyRate: BigInt(r.dailyRate) },
        update: { dailyRate: BigInt(r.dailyRate) },
      });
    }
    await tx.project.update({
      where: { id: proj.id },
      data: {
        settled: parsed.data.markSettled,
        settledAt: parsed.data.markSettled ? (proj.settledAt || today) : '',
      },
    });
  });

  res.json({ ok: true });
});

contractorRouter.patch('/projects/:id/payroll/:workerId', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const proj = await prisma.project.findUnique({ where: { id: req.params.id } });
  if (!proj || (req.user?.role !== 'ADMIN' && proj.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }
  if (!proj.settled) {
    res.status(400).json({ error: 'Chỉ mở bảng trả lương khi dự án đã chốt quyết toán.' });
    return;
  }
  const ownedWorker = await prisma.worker.findFirst({
    where: { id: req.params.workerId, ownerId: proj.ownerId },
    select: { id: true },
  });
  if (!ownedWorker) {
    res.status(403).json({ error: 'Nhân công không thuộc chủ thầu này.' });
    return;
  }
  const salaryPaid = Boolean(req.body?.salaryPaid);
  const updated = await prisma.settlementLine.upsert({
    where: { projectId_workerId: { projectId: proj.id, workerId: req.params.workerId } },
    create: {
      projectId: proj.id,
      workerId: req.params.workerId,
      dailyRate: BigInt(0),
      salaryPaid,
      salaryPaidAt: salaryPaid ? todayVN() : '',
    },
    update: {
      salaryPaid,
      salaryPaidAt: salaryPaid ? todayVN() : '',
    },
  });
  res.json({
    workerId: updated.workerId,
    salaryPaid: updated.salaryPaid,
    salaryPaidAt: updated.salaryPaidAt,
  });
});

// --- WORKERS ---
contractorRouter.get('/workers', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  if (!ownerId) {
    res.status(400).json({ error: 'Thiếu thông tin chủ thầu.' });
    return;
  }
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const projectId = typeof req.query.projectId === 'string' ? req.query.projectId.trim() : '';

  const workers = await prisma.worker.findMany({
    where: { ownerId },
    include: { projectWorkers: { select: { projectId: true } } },
    orderBy: { createdAt: 'asc' },
  });

  let filtered = workers;
  if (projectId) {
    filtered = filtered.filter((w) => w.projectWorkers.some((pw) => pw.projectId === projectId));
  }
  if (q) {
    filtered = filtered.filter((w) => `${w.name} ${w.role}`.toLowerCase().includes(q));
  }
  res.json(
    filtered.map((w) => ({
      id: w.id,
      ownerId: w.ownerId,
      name: w.name,
      role: w.role,
      phone: w.phone,
      avatarUrl: w.avatarUrl,
      projectIds: w.projectWorkers.map((pw) => pw.projectId),
    }))
  );
});

contractorRouter.get('/workers/:id/detail', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const worker = await prisma.worker.findUnique({ where: { id: req.params.id } });
  if (!worker || (req.user?.role !== 'ADMIN' && worker.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy nhân công.' });
    return;
  }
  const [projects, shifts, settlementLines] = await Promise.all([
    prisma.project.findMany({
      where: {
        ownerId: worker.ownerId,
        OR: [
          { projectWorkers: { some: { workerId: worker.id } } },
          { attendance: { some: { workerId: worker.id } } },
        ],
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.attendanceRecord.findMany({
      where: { ownerId: worker.ownerId, workerId: worker.id },
      orderBy: { workDate: 'asc' },
    }),
    prisma.settlementLine.findMany({
      where: { workerId: worker.id },
    }),
  ]);

  const rateByProject = new Map(settlementLines.map((l) => [l.projectId, toNumber(l.dailyRate)]));
  const projectSummaries = projects.map((p) => {
    const pShifts = shifts.filter((s) => s.projectId === p.id);
    const units = pShifts.reduce((sum, s) => sum + s.units, 0);
    return {
      id: p.id,
      name: p.name,
      settled: p.settled,
      settledAt: p.settledAt,
      units,
      dailyRate: rateByProject.get(p.id) ?? 0,
    };
  });

  res.json({ worker, projects: projectSummaries, shifts });
});

contractorRouter.post('/workers', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  if (!ownerId) {
    res.status(400).json({ error: 'Thiếu thông tin chủ thầu.' });
    return;
  }
  const schema = z.object({
    ownerId: z.string().optional(),
    name: z.string().trim().min(1).max(80),
    role: z.string().trim().max(50).default(''),
    phone: z.string().trim().max(25).default(''),
    avatarUrl: z.string().trim().max(300).default(''),
    projectId: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Nhập họ và tên nhân công.' });
    return;
  }
  if (parsed.data.phone && !isValidVNPhone(parsed.data.phone)) {
    res.status(400).json({ error: 'Số điện thoại không hợp lệ (gồm 10 số bắt đầu bằng 03, 05, 07, 08, 09).' });
    return;
  }
  const created = await prisma.worker.create({
    data: {
      ownerId,
      name: parsed.data.name,
      role: parsed.data.role,
      phone: parsed.data.phone,
      avatarUrl: parsed.data.avatarUrl,
    },
  });
  if (parsed.data.projectId) {
    const proj = await prisma.project.findFirst({ where: { id: parsed.data.projectId, ownerId, settled: false } });
    if (proj) {
      await prisma.projectWorker.createMany({ data: [{ projectId: proj.id, workerId: created.id }], skipDuplicates: true });
    }
  }
  res.status(201).json(created);
});

contractorRouter.patch('/workers/:id', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const existing = await prisma.worker.findUnique({ where: { id: req.params.id } });
  if (!existing || (req.user?.role !== 'ADMIN' && existing.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy nhân công.' });
    return;
  }
  const schema = z.object({
    name: z.string().trim().min(1).max(80).optional(),
    role: z.string().trim().max(50).optional(),
    phone: z.string().trim().max(25).optional(),
    avatarUrl: z.string().trim().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dữ liệu nhân công không hợp lệ.' });
    return;
  }
  if (parsed.data.phone && !isValidVNPhone(parsed.data.phone)) {
    res.status(400).json({ error: 'Số điện thoại không hợp lệ (gồm 10 số bắt đầu bằng 03, 05, 07, 08, 09).' });
    return;
  }
  const updated = await prisma.worker.update({ where: { id: existing.id }, data: parsed.data });
  res.json(updated);
});

contractorRouter.delete('/workers/:id', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const existing = await prisma.worker.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { entries: true, attendance: true } } },
  });
  if (!existing || (req.user?.role !== 'ADMIN' && existing.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy nhân công.' });
    return;
  }
  if (existing._count.entries > 0 || existing._count.attendance > 0) {
    res.status(400).json({ error: 'Nhân công đang có giao dịch hoặc bản ghi chấm công.' });
    return;
  }
  await prisma.worker.delete({ where: { id: existing.id } });
  res.json({ ok: true });
});

// --- ATTENDANCE ---
contractorRouter.post('/attendance', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const schema = z.object({
    projectId: z.string().min(1),
    workerId: z.string().min(1),
    workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    units: z.number().min(0).max(1),
    note: z.string().trim().max(180).default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dữ liệu chấm công không hợp lệ.' });
    return;
  }
  const proj = await prisma.project.findUnique({ where: { id: parsed.data.projectId } });
  if (!proj || (req.user?.role !== 'ADMIN' && proj.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }
  if (proj.settled) {
    res.status(400).json({ error: 'Dự án đã quyết toán, không thể chấm công thêm.' });
    return;
  }
  if (proj.startDate && parsed.data.workDate < proj.startDate) {
    res.status(400).json({
      error: `Không thể chấm công trước ngày khởi công (${dateVN(proj.startDate)}). Hãy bấm "Khởi công ngay" nếu dự án bắt đầu sớm.`,
    });
    return;
  }
  const worker = await prisma.worker.findFirst({ where: { id: parsed.data.workerId, ownerId: proj.ownerId } });
  if (!worker) {
    res.status(404).json({ error: 'Nhân công không thuộc chủ thầu này.' });
    return;
  }
  const existing = await prisma.attendanceRecord.findUnique({
    where: { projectId_workerId_workDate: { projectId: proj.id, workerId: worker.id, workDate: parsed.data.workDate } },
  });
  if (existing) {
    res.status(409).json({ error: 'Nhân công đã có bản ghi trong ngày này.' });
    return;
  }
  const created = await prisma.attendanceRecord.create({
    data: {
      ownerId: proj.ownerId,
      projectId: proj.id,
      workerId: worker.id,
      workDate: parsed.data.workDate,
      units: parsed.data.units,
      note: parsed.data.note,
      createdBy: req.user!.id,
    },
  });
  res.status(201).json(created);
});

contractorRouter.post('/attendance/batch', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const schema = z.object({
    projectId: z.string().min(1),
    records: z.array(
      z.object({
        workerId: z.string().min(1),
        workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        units: z.number().min(0).max(1),
        note: z.string().trim().max(180).default(''),
      })
    ).min(1),
    replace: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dữ liệu chấm công hàng loạt không hợp lệ.' });
    return;
  }
  const proj = await prisma.project.findUnique({ where: { id: parsed.data.projectId } });
  if (!proj || (req.user?.role !== 'ADMIN' && proj.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }
  if (proj.settled) {
    res.status(400).json({ error: 'Dự án đã quyết toán, không thể chấm công.' });
    return;
  }
  if (proj.startDate && parsed.data.records.some((r) => r.workDate < proj.startDate)) {
    res.status(400).json({
      error: `Không thể chấm công trước ngày khởi công (${dateVN(proj.startDate)}). Hãy bấm "Khởi công ngay" nếu dự án bắt đầu sớm.`,
    });
    return;
  }
  const batchWorkerIds = [...new Set(parsed.data.records.map((r) => r.workerId))];
  const ownedBatchWorkers = await prisma.worker.findMany({
    where: { ownerId: proj.ownerId, id: { in: batchWorkerIds } },
    select: { id: true },
  });
  if (ownedBatchWorkers.length !== batchWorkerIds.length) {
    res.status(403).json({ error: 'Có nhân công không thuộc chủ thầu này.' });
    return;
  }

  let added = 0;
  let updated = 0;
  await prisma.$transaction(async (tx) => {
    for (const r of parsed.data.records) {
      const existing = await tx.attendanceRecord.findUnique({
        where: { projectId_workerId_workDate: { projectId: proj.id, workerId: r.workerId, workDate: r.workDate } },
      });
      if (existing) {
        if (parsed.data.replace) {
          await tx.attendanceRecord.update({
            where: { id: existing.id },
            data: { units: r.units, ...(r.note ? { note: r.note } : {}) },
          });
          updated += 1;
        }
      } else {
        await tx.attendanceRecord.create({
          data: {
            ownerId: proj.ownerId,
            projectId: proj.id,
            workerId: r.workerId,
            workDate: r.workDate,
            units: r.units,
            note: r.note,
            createdBy: req.user!.id,
          },
        });
        added += 1;
      }
    }
  });
  res.json({ added, updated });
});

contractorRouter.patch('/attendance/:id', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const existing = await prisma.attendanceRecord.findUnique({
    where: { id: req.params.id },
    include: { project: true },
  });
  if (!existing || (req.user?.role !== 'ADMIN' && existing.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy bản ghi chấm công.' });
    return;
  }
  if (existing.project.settled) {
    res.status(400).json({ error: 'Dự án đã quyết toán, không thể sửa chấm công.' });
    return;
  }
  const schema = z.object({
    units: z.number().min(0).max(1).optional(),
    note: z.string().trim().max(180).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dữ liệu không hợp lệ.' });
    return;
  }
  const updated = await prisma.attendanceRecord.update({ where: { id: existing.id }, data: parsed.data });
  res.json(updated);
});

contractorRouter.delete('/attendance/:id', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const existing = await prisma.attendanceRecord.findUnique({
    where: { id: req.params.id },
    include: { project: true },
  });
  if (!existing || (req.user?.role !== 'ADMIN' && existing.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy bản ghi chấm công.' });
    return;
  }
  if (existing.project.settled) {
    res.status(400).json({ error: 'Dự án đã quyết toán, không thể xóa chấm công.' });
    return;
  }
  await prisma.attendanceRecord.delete({ where: { id: existing.id } });
  res.json({ ok: true });
});

// --- LEDGER ENTRIES ---
contractorRouter.post('/entries', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const schema = z.object({
    projectId: z.string().min(1),
    type: z.enum(['EXPENSE', 'ADVANCE', 'OUTLAY']),
    title: z.string().trim().max(120).default(''),
    amount: z.number().int().positive(),
    entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    categoryId: z.string().nullable().optional(),
    workerId: z.string().nullable().optional(),
    paidAt: z.string().default(''),
    receiptUrl: z.string().default(''),
    note: z.string().trim().max(200).default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dữ liệu giao dịch không hợp lệ.' });
    return;
  }
  const d = parsed.data;
  const proj = await prisma.project.findUnique({ where: { id: d.projectId } });
  if (!proj || (req.user?.role !== 'ADMIN' && proj.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }
  if (proj.settled) {
    res.status(400).json({ error: 'Dự án đã quyết toán, không thể ghi thêm chi phí.' });
    return;
  }
  if (d.type !== 'ADVANCE' && !d.title) {
    res.status(400).json({ error: 'Nhập nội dung giao dịch.' });
    return;
  }
  if (d.type === 'OUTLAY' && d.paidAt && d.paidAt < d.entryDate) {
    res.status(400).json({ error: 'Ngày trả tiền phải từ ngày chi hộ trở đi.' });
    return;
  }
  if (d.type !== 'ADVANCE' && d.categoryId) {
    const ownedCat = await prisma.expenseCategory.findFirst({ where: { id: d.categoryId, ownerId: proj.ownerId } });
    if (!ownedCat) {
      res.status(403).json({ error: 'Danh mục chi không thuộc chủ thầu này.' });
      return;
    }
  }
  if (d.type !== 'EXPENSE' && d.workerId) {
    const ownedW = await prisma.worker.findFirst({ where: { id: d.workerId, ownerId: proj.ownerId } });
    if (!ownedW) {
      res.status(403).json({ error: 'Nhân công không thuộc chủ thầu này.' });
      return;
    }
  }

  const created = await prisma.ledgerEntry.create({
    data: {
      ownerId: proj.ownerId,
      projectId: proj.id,
      type: d.type,
      title: d.title,
      amount: BigInt(d.amount),
      entryDate: d.entryDate,
      categoryId: d.type === 'ADVANCE' ? null : (d.categoryId || null),
      workerId: d.type === 'EXPENSE' ? null : (d.workerId || null),
      paidAt: d.type === 'OUTLAY' ? d.paidAt : '',
      receiptUrl: d.receiptUrl,
      note: d.note,
      createdBy: req.user!.id,
    },
  });
  res.status(201).json(serializeEntry(created));
});

contractorRouter.patch('/entries/:id', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const existing = await prisma.ledgerEntry.findUnique({
    where: { id: req.params.id },
    include: { project: true },
  });
  if (!existing || (req.user?.role !== 'ADMIN' && existing.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy giao dịch.' });
    return;
  }
  if (existing.project.settled) {
    res.status(400).json({ error: 'Dự án đã quyết toán, không thể sửa giao dịch.' });
    return;
  }
  const schema = z.object({
    title: z.string().trim().max(120).optional(),
    amount: z.number().int().positive().optional(),
    entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    categoryId: z.string().nullable().optional(),
    workerId: z.string().nullable().optional(),
    paidAt: z.string().optional(),
    receiptUrl: z.string().optional(),
    note: z.string().trim().max(200).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dữ liệu cập nhật không hợp lệ.' });
    return;
  }
  const nextDate = parsed.data.entryDate ?? existing.entryDate;
  const nextPaidAt = parsed.data.paidAt ?? existing.paidAt;
  if (existing.type === 'OUTLAY' && nextPaidAt && nextPaidAt < nextDate) {
    res.status(400).json({ error: 'Ngày trả tiền phải từ ngày chi hộ trở đi.' });
    return;
  }
  if (parsed.data.categoryId) {
    const ownedCat = await prisma.expenseCategory.findFirst({ where: { id: parsed.data.categoryId, ownerId: existing.ownerId } });
    if (!ownedCat) {
      res.status(403).json({ error: 'Danh mục chi không thuộc chủ thầu này.' });
      return;
    }
  }
  if (parsed.data.workerId) {
    const ownedW = await prisma.worker.findFirst({ where: { id: parsed.data.workerId, ownerId: existing.ownerId } });
    if (!ownedW) {
      res.status(403).json({ error: 'Nhân công không thuộc chủ thầu này.' });
      return;
    }
  }
  const updated = await prisma.ledgerEntry.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.amount !== undefined ? { amount: BigInt(parsed.data.amount) } : {}),
      ...(parsed.data.entryDate !== undefined ? { entryDate: parsed.data.entryDate } : {}),
      ...(parsed.data.categoryId !== undefined ? { categoryId: parsed.data.categoryId } : {}),
      ...(parsed.data.workerId !== undefined ? { workerId: parsed.data.workerId } : {}),
      ...(parsed.data.paidAt !== undefined ? { paidAt: parsed.data.paidAt } : {}),
      ...(parsed.data.receiptUrl !== undefined ? { receiptUrl: parsed.data.receiptUrl } : {}),
      ...(parsed.data.note !== undefined ? { note: parsed.data.note } : {}),
    },
  });
  res.json(serializeEntry(updated));
});

contractorRouter.post('/entries/:id/reimburse', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const existing = await prisma.ledgerEntry.findUnique({
    where: { id: req.params.id },
    include: { project: true },
  });
  if (!existing || existing.type !== 'OUTLAY' || (req.user?.role !== 'ADMIN' && existing.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy khoản chi hộ.' });
    return;
  }
  if (existing.project.settled) {
    res.status(400).json({ error: 'Dự án đã quyết toán.' });
    return;
  }
  const paidAt = typeof req.body?.paidAt === 'string' && req.body.paidAt ? req.body.paidAt : todayVN();
  if (paidAt < existing.entryDate) {
    res.status(400).json({ error: 'Ngày trả tiền phải từ ngày chi hộ trở đi.' });
    return;
  }
  const updated = await prisma.ledgerEntry.update({ where: { id: existing.id }, data: { paidAt } });
  res.json(serializeEntry(updated));
});

contractorRouter.delete('/entries/:id', async (req, res) => {
  const ownerId = resolveOwnerId(req);
  const existing = await prisma.ledgerEntry.findUnique({
    where: { id: req.params.id },
    include: { project: true },
  });
  if (!existing || (req.user?.role !== 'ADMIN' && existing.ownerId !== ownerId)) {
    res.status(404).json({ error: 'Không tìm thấy giao dịch.' });
    return;
  }
  if (existing.project.settled) {
    res.status(400).json({ error: 'Dự án đã quyết toán, không thể xóa giao dịch.' });
    return;
  }
  await prisma.ledgerEntry.delete({ where: { id: existing.id } });
  res.json({ ok: true });
});
