export type UserRole = 'ADMIN' | 'CONTRACTOR';
export type EntryType = 'EXPENSE' | 'ADVANCE' | 'OUTLAY';

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  phone: string;
  role: UserRole;
}

export interface ExpenseCategory {
  id: string;
  ownerId?: string;
  name: string;
  usageCount?: number;
}

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  place: string;
  budget: number;
  startDate: string;
  endDate: string;
  settled: boolean;
  settledAt: string;
  workerIds?: string[];
  spent?: number;
}

export interface Worker {
  id: string;
  ownerId: string;
  name: string;
  role: string;
  phone: string;
  avatarUrl: string;
  projectIds?: string[];
}

export interface AttendanceRecord {
  id: string;
  ownerId: string;
  projectId: string;
  workerId: string;
  workDate: string;
  units: number;
  note: string;
  createdBy: string;
}

export interface LedgerEntry {
  id: string;
  ownerId: string;
  projectId: string;
  type: EntryType;
  title: string;
  amount: number;
  entryDate: string;
  categoryId: string | null;
  workerId: string | null;
  paidAt: string;
  receiptUrl: string;
  note: string;
  createdBy: string;
}

export interface ProjectStats {
  budget: number;
  expenses: number;
  advances: number;
  reimbursed: number;
  pending: number;
  laborCost?: number;
  laborRemaining?: number;
  spent: number;
  balance: number;
  available: number;
  units: number;
  people: number;
}

export interface ProjectSummaryResponse {
  project: Project;
  stats: ProjectStats;
  entries: LedgerEntry[];
  shifts: AttendanceRecord[];
}

export interface SettlementRow {
  worker: Worker;
  units: number;
  advances: number;
  unpaidOutlays: number;
  dailyRate: number;
  wage: number;
  net: number;
  salaryPaid: boolean;
  salaryPaidAt: string;
}

export interface ContractorSummary {
  id: string;
  username: string;
  name: string;
  phone: string;
  active: boolean;
  projectCount: number;
  workerCount: number;
  categoryCount: number;
  spent?: number;
}
