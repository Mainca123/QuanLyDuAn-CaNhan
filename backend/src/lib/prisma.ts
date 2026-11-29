import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

export function toNumber(v: bigint | number | null | undefined): number {
  if (typeof v === 'bigint') return Number(v);
  return typeof v === 'number' ? v : 0;
}

export function todayVN(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
}
