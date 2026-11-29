import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  phone: string;
  role: 'ADMIN' | 'CONTRACTOR';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || '';
if (process.env.NODE_ENV === 'production' && JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set (>= 32 chars) in production.');
}
const EFFECTIVE_JWT_SECRET = JWT_SECRET || 'quanlyduan_dev_jwt_secret_change_in_prod_2026';

export function signToken(user: AuthUser): string {
  return jwt.sign({ sub: user.id, role: user.role }, EFFECTIVE_JWT_SECRET, { expiresIn: '14d' });
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Vui lòng đăng nhập.' });
    return;
  }
  try {
    const payload = jwt.verify(token, EFFECTIVE_JWT_SECRET) as { sub: string };
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.active) {
      res.status(401).json({ error: 'Tài khoản không tồn tại hoặc đã bị khóa.' });
      return;
    }
    req.user = {
      id: user.id,
      username: user.username,
      name: user.name,
      phone: user.phone,
      role: user.role,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Phiên đăng nhập hết hạn, vui lòng đăng nhập lại.' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'ADMIN') {
    res.status(403).json({ error: 'Chức năng chỉ dành cho Quản trị viên.' });
    return;
  }
  next();
}

/**
 * Strict multi-tenant owner resolution:
 * - CONTRACTOR always uses their own user.id (never trusts client ownerId).
 * - ADMIN may pass ?ownerId=... or body.ownerId when supporting a specific contractor.
 */
export function resolveOwnerId(req: Request): string | null {
  if (!req.user) return null;
  if (req.user.role === 'CONTRACTOR') return req.user.id;
  const fromQuery = typeof req.query.ownerId === 'string' ? req.query.ownerId.trim() : '';
  const fromBody = typeof req.body?.ownerId === 'string' ? req.body.ownerId.trim() : '';
  return fromQuery || fromBody || null;
}
