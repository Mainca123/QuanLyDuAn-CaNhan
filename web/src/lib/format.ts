import { Project } from '../types';

const vnNumber = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
export const number = (v: number) => vnNumber.format(v);
export const money = (v: number) => `${number(v)}\u00A0₫`;

export const todayVN = (): string =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());

export const dateText = (iso: string): string => (iso ? iso.split('-').reverse().join('/') : '');
export const toDate = (iso: string): Date => new Date(iso + 'T12:00:00Z');
export const isoDate = (d: Date): string => d.toISOString().slice(0, 10);
export const addDays = (iso: string, days: number): string => {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return isoDate(d);
};
export const weekday = (iso: string): number => (toDate(iso).getUTCDay() + 6) % 7;
export const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
export const firstOfMonth = (iso: string): string => iso.slice(0, 7) + '-01';
export const monthOffset = (month: string, offset: number): string => {
  const d = toDate(month);
  d.setUTCMonth(d.getUTCMonth() + offset);
  return isoDate(d);
};
export const monthText = (iso: string): string => `Tháng ${Number(iso.slice(5, 7))}/${iso.slice(0, 4)}`;

export function calendarDates(month: string): string[] {
  const start = addDays(month, -weekday(month));
  const last = addDays(monthOffset(month, 1), -1);
  const cells = Number(last.slice(8)) + weekday(month) + 6 - weekday(last);
  return Array.from({ length: cells }, (_, i) => addDays(start, i));
}

export function parseMoney(raw: string | number | undefined): number {
  const digits = String(raw ?? '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

export function formatMoneyText(value: string | number | undefined): string {
  const num = parseMoney(value);
  return num ? num.toLocaleString('vi-VN') : '';
}

function readThreeDigits(num: number, full: boolean): string {
  const digits = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const hundred = Math.floor(num / 100);
  const ten = Math.floor((num % 100) / 10);
  const unit = num % 10;
  const parts: string[] = [];
  if (hundred > 0 || full) {
    parts.push(digits[hundred] + ' trăm');
    if (ten === 0 && unit > 0) parts.push('lẻ');
  }
  if (ten > 1) {
    parts.push(digits[ten] + ' mươi');
    if (unit === 1) parts.push('mốt');
    else if (unit === 4) parts.push('tư');
    else if (unit === 5) parts.push('lăm');
    else if (unit > 0) parts.push(digits[unit]);
  } else if (ten === 1) {
    parts.push('mười');
    if (unit === 5) parts.push('lăm');
    else if (unit > 0) parts.push(digits[unit]);
  } else if (unit > 0) {
    parts.push(digits[unit]);
  }
  return parts.join(' ');
}

export function moneyToWords(value: string | number | undefined): string {
  const num = parseMoney(value);
  if (!num) return '';
  if (num > 999999999999) return 'Số tiền quá lớn';
  const scales = ['', ' nghìn', ' triệu', ' tỷ'];
  const groups: number[] = [];
  let n = num;
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }
  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i -= 1) {
    if (groups[i] === 0) continue;
    parts.push(readThreeDigits(groups[i], i < groups.length - 1) + scales[i]);
  }
  const sentence = parts.join(' ').trim() + ' đồng';
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

export function projectStatus(item: Pick<Project, 'settled' | 'endDate'>): { label: string; cls: 'ontrack' | 'delayed' | 'settled' } {
  if (item.settled) return { label: 'Đã quyết toán', cls: 'settled' };
  if (item.endDate && todayVN() > item.endDate) return { label: 'Chậm tiến độ', cls: 'delayed' };
  return { label: 'Đúng tiến độ', cls: 'ontrack' };
}

export function workerInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase();
}

export function normalizeVN(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function isValidVNPhone(raw: string): boolean {
  const cleaned = raw.replace(/[\s.-]/g, '').replace(/^\+84/, '0');
  return /^(0(3|5|7|8|9)\d{8}|02\d{9})$/.test(cleaned);
}
