import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, signToken } from '../middleware/auth';

export const authRouter = Router();

const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Nhập tên đăng nhập và mật khẩu.' });
    return;
  }
  const { username, password } = parsed.data;
  const normalized = username.toLowerCase();
  const compactPhone = username.replace(/\s+/g, '');

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { username: { equals: normalized, mode: 'insensitive' } },
        { phone: { not: '' } },
      ],
    },
  });
  const user = users.find(
    (u) =>
      u.username.toLowerCase() === normalized ||
      (u.phone && u.phone.replace(/\s+/g, '') === compactPhone)
  );

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu.' });
    return;
  }
  if (!user.active) {
    res.status(403).json({ error: 'Tài khoản này đang bị tạm khóa. Liên hệ Quản trị viên.' });
    return;
  }

  const authUser = {
    id: user.id,
    username: user.username,
    name: user.name,
    phone: user.phone,
    role: user.role,
  };
  const token = signToken(authUser);
  res.json({ token, user: authUser });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(4).max(60),
});

authRouter.post('/change-password', requireAuth, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Mật khẩu mới cần có ít nhất 4 ký tự.' });
    return;
  }
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) {
    res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    return;
  }
  const match = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
  if (!match) {
    res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
    return;
  }
  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });
  res.json({ ok: true });
});
