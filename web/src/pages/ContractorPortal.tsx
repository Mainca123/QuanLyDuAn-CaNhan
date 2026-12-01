import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Folder,
  Home,
  LogOut,
  PieChart,
  Plus,
  Receipt,
  ShoppingBag,
  Trash2,
  Users,
  Wallet,
  ArrowRight,
  Camera,
  User,
  KeyRound,
  Download,
  RefreshCw,
} from 'lucide-react';
import { api, uploadFile } from '../lib/api';
import {
  AuthUser,
  EntryType,
  ExpenseCategory,
  LedgerEntry,
  Project,
  ProjectSummaryResponse,
  SettlementRow,
  Worker,
} from '../types';
import {
  addDays,
  calendarDates,
  dateText,
  firstOfMonth,
  formatMoneyText,
  isValidVNPhone,
  money,
  moneyToWords,
  monthOffset,
  monthText,
  normalizeVN,
  number,
  parseMoney,
  todayVN,
  weekday,
  weekdays,
  workerInitials,
} from '../lib/format';
import { ProjectBanner } from '../components/ProjectBanner';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DatePicker } from '../components/DatePicker';

interface ContractorPortalProps {
  user: AuthUser;
  onLogout: () => void;
  notify: (msg: string) => void;
}

type UserTab = 'home' | 'workers' | 'attendance' | 'finance' | 'profile';

export const ContractorPortal: React.FC<ContractorPortalProps> = ({ user, onLogout, notify }) => {
  const today = todayVN();
  const [tab, setTab] = useState<UserTab>('home');
  const [projects, setProjects] = useState<Project[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [summary, setSummary] = useState<ProjectSummaryResponse | null>(null);

  // Filters & calendar state
  const [workersSearch, setWorkersSearch] = useState('');
  const [workersProjectFilter, setWorkersProjectFilter] = useState('');
  const [shownMonth, setShownMonth] = useState(firstOfMonth(today));
  const [chosenDate, setChosenDate] = useState(today);
  const [ledgerTab, setLedgerTab] = useState<'ALL' | EntryType>('ALL');

  // Modals
  const [modal, setModal] = useState<
    | null
    | { type: 'new-project' }
    | { type: 'new-worker'; editing?: Worker }
    | { type: 'assign-workers' }
    | { type: 'entry'; entryType: EntryType; editing?: LedgerEntry }
    | { type: 'quick-attendance' }
    | { type: 'multi-attendance' }
    | { type: 'settlement' }
    | { type: 'payroll' }
    | { type: 'worker-detail'; workerId: string }
    | { type: 'receipt'; url: string; title: string }
  >(null);

  // Worker detail data
  const [workerDetail, setWorkerDetail] = useState<{
    worker: Worker;
    projects: { id: string; name: string; settled: boolean; settledAt: string; units: number; dailyRate?: number }[];
    shifts: { projectId: string; workDate: string; units: number }[];
  } | null>(null);
  const [wdProjectId, setWdProjectId] = useState('');
  const [wdMonth, setWdMonth] = useState(firstOfMonth(today));
  const [wdRateEdits, setWdRateEdits] = useState<Record<string, string>>({});
  const [fAssignRates, setFAssignRates] = useState<Record<string, string>>({});

  // Settlement & Payroll state
  const [settleRows, setSettleRows] = useState<SettlementRow[]>([]);
  const [settleStep, setSettleStep] = useState<'rates' | 'summary'>('rates');
  const [settleRates, setSettleRates] = useState<Record<string, number>>({});
  const [settleSelected, setSettleSelected] = useState<Set<string>>(new Set());
  const [settleBatchRate, setSettleBatchRate] = useState('');
  const [settleMark, setSettleMark] = useState(false);

  // Shared form states
  const [fName, setFName] = useState('');
  const [fPlace, setFPlace] = useState('');
  const [fBudget, setFBudget] = useState('');
  const [fStart, setFStart] = useState(today);
  const [fEnd, setFEnd] = useState('');
  const [fSelectedWorkers, setFSelectedWorkers] = useState<Set<string>>(new Set());
  const [fRole, setFRole] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fAvatarUrl, setFAvatarUrl] = useState('');
  const [fUploadingAvatar, setFUploadingAvatar] = useState(false);
  const [fAmount, setFAmount] = useState('');
  const [fCategoryId, setFCategoryId] = useState('');
  const [fWorkerId, setFWorkerId] = useState('');
  const [fDate, setFDate] = useState(today);
  const [fPaidState, setFPaidState] = useState<'unpaid' | 'paid'>('unpaid');
  const [fPaidDate, setFPaidDate] = useState(today);
  const [fNote, setFNote] = useState('');
  const [fReceiptUrl, setFReceiptUrl] = useState('');
  const [fQuickUnits, setFQuickUnits] = useState<Record<string, number | ''>>({});
  const [fMultiDates, setFMultiDates] = useState<Set<string>>(new Set());
  const [fMultiMonth, setFMultiMonth] = useState(firstOfMonth(today));
  const [fMultiWorkers, setFMultiWorkers] = useState<Set<string>>(new Set());
  const [fMultiUnit, setFMultiUnit] = useState<number>(1);
  const [fFieldErrors, setFFieldErrors] = useState<Record<string, string>>({});
  const [fError, setFError] = useState('');

  // Profile / Change Password / App Version check state
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [pwSaving, setPwSaving] = useState(false);
  const [latestRelease, setLatestRelease] = useState<{ version: string; apkUrl: string; checking: boolean; error: string }>({
    version: '',
    apkUrl: '',
    checking: false,
    error: '',
  });

  // Global Confirm dialog
  const [confirmCfg, setConfirmCfg] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => Promise<void>;
  }>({ open: false, title: '', message: '', confirmLabel: 'Đồng ý lưu', onConfirm: async () => {} });

  function askConfirm(title: string, message: string, fn: () => Promise<void>, danger = false, label = 'Đồng ý lưu') {
    setConfirmCfg({
      open: true,
      title,
      message,
      confirmLabel: label,
      danger,
      onConfirm: async () => {
        setConfirmCfg((prev) => ({ ...prev, open: false }));
        try {
          await fn();
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Có lỗi xảy ra.');
        }
      },
    });
  }

  async function refreshBase(keepSelection = true) {
    const [pList, wList, cList] = await Promise.all([
      api<Project[]>('/projects'),
      api<Worker[]>('/workers'),
      api<ExpenseCategory[]>('/categories'),
    ]);
    setProjects(pList);
    setWorkers(wList);
    setCategories(cList);
    if (!keepSelection) {
      const ongoing = pList.filter((p) => !p.settled);
      setActiveProjectId(ongoing.length === 1 ? ongoing[0].id : '');
    } else if (activeProjectId && !pList.some((p) => p.id === activeProjectId)) {
      setActiveProjectId('');
    }
  }

  async function refreshSummary(pid = activeProjectId) {
    if (!pid) {
      setSummary(null);
      return;
    }
    const data = await api<ProjectSummaryResponse>(`/projects/${pid}/summary`);
    setSummary(data);
  }

  useEffect(() => {
    refreshBase(false).catch((e) => notify(e.message));
  }, []);

  useEffect(() => {
    refreshSummary(activeProjectId).catch((e) => notify(e.message));
  }, [activeProjectId]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const projectWorkerList = useMemo(() => {
    if (!activeProject) return [];
    const set = new Set(activeProject.workerIds ?? []);
    return workers.filter((w) => set.has(w.id));
  }, [activeProject, workers]);

  const workerById = (id: string | null) => workers.find((w) => w.id === id);
  const categoryById = (id: string | null) => categories.find((c) => c.id === id);

  // Open modal helpers
  function openNewProject() {
    setFName('');
    setFPlace('');
    setFBudget('');
    setFStart(today);
    setFEnd('');
    setFSelectedWorkers(new Set());
    setFError('');
    setModal({ type: 'new-project' });
  }

  function openWorkerModal(editing?: Worker) {
    setFName(editing?.name ?? '');
    setFRole(editing?.role ?? '');
    setFPhone(editing?.phone ?? '');
    setFAvatarUrl(editing?.avatarUrl ?? '');
    setFFieldErrors({});
    setFError('');
    setModal({ type: 'new-worker', editing });
  }

  function openAssignWorkers() {
    setFSelectedWorkers(new Set());
    setFAssignRates({});
    setFError('');
    setModal({ type: 'assign-workers' });
  }

  function handleStartEarly() {
    if (!activeProject || activeProject.settled || !activeProject.startDate || activeProject.startDate <= today) return;
    const diffMs = new Date(`${today}T12:00:00Z`).getTime() - new Date(`${activeProject.startDate}T12:00:00Z`).getTime();
    const diffDays = Math.round(diffMs / 86400000);
    const nextEnd = activeProject.endDate ? addDays(activeProject.endDate, diffDays) : '';
    askConfirm(
      'Khởi công dự án sớm?',
      nextEnd
        ? `Cập nhật ngày khởi công sang hôm nay (${dateText(today)}) và tự động dời ngày kết thúc dự kiến sang ${dateText(nextEnd)}?`
        : `Cập nhật ngày khởi công sang hôm nay (${dateText(today)})?`,
      async () => {
        await api(`/projects/${activeProject.id}/start-early`, { method: 'POST' });
        await refreshBase(true);
        await refreshSummary();
        notify('Đã khởi công dự án và cập nhật lại mốc thời gian.');
      },
      false,
      'Khởi công ngay'
    );
  }

  function openEntryModal(entryType: EntryType, editing?: LedgerEntry) {
    setFName(editing?.title ?? '');
    setFAmount(editing ? formatMoneyText(editing.amount) : '');
    setFCategoryId(editing?.categoryId ?? '');
    setFWorkerId(editing?.workerId ?? '');
    setFDate(editing?.entryDate ?? today);
    setFPaidState(editing?.paidAt ? 'paid' : 'unpaid');
    setFPaidDate(editing?.paidAt || today);
    setFNote(editing?.note ?? '');
    setFReceiptUrl(editing?.receiptUrl ?? '');
    setFFieldErrors({});
    setFError('');
    setModal({ type: 'entry', entryType, editing });
  }

  function openQuickAttendance() {
    if (!activeProject || !projectWorkerList.length) {
      notify('Dự án này chưa có nhân công. Hãy bấm "Thêm thợ vào dự án" trước.');
      return;
    }
    const map: Record<string, number | ''> = {};
    for (const s of (summary?.shifts ?? []).filter((x) => x.workDate === today)) {
      map[s.workerId] = s.units;
    }
    setFDate(today);
    setFQuickUnits(map);
    setFFieldErrors({});
    setFError('');
    setModal({ type: 'quick-attendance' });
  }

  function openMultiAttendance() {
    if (!activeProject || !projectWorkerList.length) {
      notify('Dự án này chưa có nhân công. Hãy bấm "Thêm thợ vào dự án" trước.');
      return;
    }
    setFMultiDates(new Set([chosenDate || today]));
    setFMultiMonth(firstOfMonth(chosenDate || today));
    setFMultiWorkers(new Set(projectWorkerList.map((w) => w.id)));
    setFMultiUnit(1);
    setFFieldErrors({});
    setFError('');
    setModal({ type: 'multi-attendance' });
  }

  async function openSettlement() {
    if (!activeProject) return;
    const data = await api<{ project: Project; rows: SettlementRow[] }>(`/projects/${activeProject.id}/settlement`);
    setSettleRows(data.rows);
    const rateMap: Record<string, number> = {};
    let allFilled = data.rows.length > 0;
    for (const r of data.rows) {
      rateMap[r.worker.id] = r.dailyRate;
      if (r.units > 0 && !r.dailyRate) allFilled = false;
    }
    setSettleRates(rateMap);
    setSettleSelected(new Set());
    setSettleBatchRate('');
    setSettleMark(data.project.settled);
    setSettleStep(data.project.settled && allFilled ? 'summary' : 'rates');
    setFError('');
    setModal({ type: 'settlement' });
  }

  async function openPayroll() {
    if (!activeProject || !activeProject.settled) return;
    const data = await api<{ project: Project; rows: SettlementRow[] }>(`/projects/${activeProject.id}/settlement`);
    setSettleRows(data.rows);
    setModal({ type: 'payroll' });
  }

  async function openWorkerDetail(workerId: string) {
    const data = await api<NonNullable<typeof workerDetail>>(`/workers/${workerId}/detail`);
    setWorkerDetail(data);
    const rateMap: Record<string, string> = {};
    for (const p of data.projects) {
      rateMap[p.id] = p.dailyRate ? formatMoneyText(p.dailyRate) : '';
    }
    setWdRateEdits(rateMap);
    setWdProjectId('');
    setWdMonth(firstOfMonth(today));
    setModal({ type: 'worker-detail', workerId });
  }

  const navItems: [UserTab, string, React.ReactNode][] = [
    ['home', 'Trang chủ', <Home size={18} />],
    ['workers', 'Nhân công', <Users size={18} />],
    ['attendance', 'Chấm công', <Calendar size={18} />],
    ['finance', 'Chi phí', <Wallet size={18} />],
    ['profile', 'Cá nhân', <User size={18} />],
  ];

  // Filtered workers (fuzzy diacritic-insensitive search)
  const filteredWorkers = useMemo(() => {
    const q = normalizeVN(workersSearch);
    return workers.filter((w) => {
      if (workersProjectFilter && !(w.projectIds ?? []).includes(workersProjectFilter)) return false;
      if (q && !normalizeVN(`${w.name} ${w.role} ${w.phone}`).includes(q)) return false;
      return true;
    });
  }, [workers, workersSearch, workersProjectFilter]);

  // Filtered entries
  const filteredEntries = useMemo(() => {
    const list = summary?.entries ?? [];
    if (ledgerTab === 'ALL') return list;
    return list.filter((e) => e.type === ledgerTab);
  }, [summary, ledgerTab]);

  // Weekly shifts for Home
  const monday = addDays(today, -weekday(today));
  const weekDays = weekdays.map((label, idx) => {
    const date = addDays(monday, idx);
    const units = (summary?.shifts ?? [])
      .filter((s) => s.workDate === date)
      .reduce((acc, s) => acc + s.units, 0);
    return { date, label, units };
  });
  const maxWeekUnits = Math.max(1, ...weekDays.map((d) => d.units));

  // Attendance calendar
  const nextMonth = monthOffset(shownMonth, 1);
  const monthShifts = (summary?.shifts ?? []).filter((s) => s.workDate >= shownMonth && s.workDate < nextMonth);
  const dailyShifts = (summary?.shifts ?? []).filter((s) => s.workDate === chosenDate);

  return (
    <>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Building2 size={22} />
          </span>
          <div>
            <strong>Công Trình</strong>
            <small>Quản lý dự án</small>
          </div>
        </div>
        <span className="side-label">QUẢN LÝ CÔNG TRÌNH</span>
        <nav className="side-nav">
          {navItems.map(([key, label, sym]) => (
            <button
              key={key}
              type="button"
              aria-current={tab === key ? 'page' : undefined}
              onClick={() => setTab(key)}
            >
              {sym}
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="side-footer">
          <div className="side-user">
            <span className="avatar">{workerInitials(user.name)}</span>
            <div>
              <strong>{user.name}</strong>
              <small>Tài khoản Chủ thầu</small>
            </div>
          </div>
          <button type="button" className="btn side-logout" onClick={onLogout}>
            <LogOut size={15} /> Đăng xuất
          </button>
        </div>
      </aside>

      <div className="shell">
        <header className="topbar">
          <div className="brand mobile-brand">
            <span className="brand-mark">
              <Building2 size={18} />
            </span>
            <div>
              <strong>Công Trình</strong>
            </div>
          </div>
          <div className="breadcrumb">
            <Folder size={16} />
            <span>Chủ thầu</span>
            <span className="divider">/</span>
            <strong>{navItems.find(([k]) => k === tab)?.[1]}</strong>
          </div>
          <div className="topbar-right">
            <span className="role-badge user">Chủ thầu</span>
            <div className="today">
              <Calendar size={14} /> {dateText(today)}
            </div>
            <button type="button" className="btn topbar-logout" onClick={onLogout}>
              <LogOut size={14} /> Thoát
            </button>
          </div>
        </header>

        <main>
          {/* TAB 1: TRANG CHỦ */}
          {tab === 'home' && (
            <>
              <div className="page-head">
                <div>
                  <h1>Tổng quan công trình</h1>
                </div>
                <button type="button" className="btn primary" onClick={openNewProject}>
                  <Plus size={16} /> Tạo dự án mới
                </button>
              </div>
              <ProjectBanner
                projects={projects}
                activeProject={activeProject}
                onChange={setActiveProjectId}
              />
              {!activeProject || !summary ? (
                <section className="panel" style={{ marginTop: 16 }}>
                  <div className="empty">
                    <Folder size={24} />
                    <p>Chọn một dự án ở khung phía trên để xem thông tin chi tiết.</p>
                  </div>
                </section>
              ) : (
                <>
                  {!activeProject.settled && activeProject.startDate && activeProject.startDate > today && (
                    <section
                      className="panel"
                      style={{
                        marginTop: 14,
                        padding: '12px 16px',
                        background: '#fff7e6',
                        borderColor: '#efd097',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong style={{ color: '#7a4f0c', fontSize: 14 }}>
                          Dự án chưa đến ngày khởi công ({dateText(activeProject.startDate)})
                        </strong>
                        <p style={{ color: '#8a6121', fontSize: 13, marginTop: 2 }}>
                          Bạn cần khởi công sớm nếu muốn chấm công ngay hôm nay.
                        </p>
                      </div>
                      <button type="button" className="btn primary compact" onClick={handleStartEarly}>
                        Khởi công ngay
                      </button>
                    </section>
                  )}
                  {!activeProject.settled && (
                    <section className="quick-bar">
                      <button type="button" className="btn primary" onClick={openQuickAttendance}>
                        <Check size={16} /> Chấm công ngay
                      </button>
                      <button type="button" className="btn" onClick={() => openEntryModal('EXPENSE')}>
                        <Receipt size={16} /> Chi trực tiếp
                      </button>
                      <button type="button" className="btn" onClick={() => openEntryModal('ADVANCE')}>
                        <ArrowRight size={16} /> Thợ ứng tiền
                      </button>
                      <button type="button" className="btn" onClick={() => openEntryModal('OUTLAY')}>
                        <ShoppingBag size={16} /> Thợ chi hộ
                      </button>
                    </section>
                  )}

                  <section className="grid metrics">
                    <article className="metric">
                      <div className="metric-top">
                        <span className="metric-icon mint">
                          <Wallet size={17} />
                        </span>
                        Ngân sách
                      </div>
                      <strong>{money(summary.stats.budget)}</strong>
                      <small>Ngân sách dự kiến</small>
                    </article>
                    <article className="metric">
                      <div className="metric-top">
                        <span className="metric-icon amber">
                          <Receipt size={17} />
                        </span>
                        Đã chi
                      </div>
                      <strong>{money(summary.stats.spent)}</strong>
                      <small>Gồm {money(summary.stats.advances)} ứng trước</small>
                    </article>
                    <article className="metric">
                      <div className="metric-top">
                        <span className="metric-icon mint">
                          <PieChart size={17} />
                        </span>
                        Còn lại
                      </div>
                      <strong className={summary.stats.balance < 0 ? 'negative' : ''}>
                        {money(summary.stats.balance)}
                      </strong>
                      <small>
                        {summary.stats.balance < 0
                          ? 'Đã vượt ngân sách'
                          : `${Math.round((summary.stats.balance / Math.max(1, summary.stats.budget)) * 100)}% ngân sách`}
                      </small>
                    </article>
                    <article className="metric">
                      <div className="metric-top">
                        <span className="metric-icon blue">
                          <Clock size={17} />
                        </span>
                        Tổng ngày công
                      </div>
                      <strong>{number(summary.stats.units)} công</strong>
                      <small>
                        {(summary.stats.laborCost ?? 0) > 0
                          ? `≈ ${money(summary.stats.laborCost ?? 0)} tiền công · ${summary.stats.people} thợ`
                          : `${summary.stats.people} thợ có công · ${projectWorkerList.length} thợ trong dự án`}
                      </small>
                    </article>
                  </section>

                  <div className="grid intermediate">
                    <section className="panel">
                      <div className="panel-head">
                        <div className="panel-title">
                          <span className="panel-icon">
                            <PieChart size={17} />
                          </span>
                          <div>
                            <h2>Phân bổ ngân sách</h2>
                          </div>
                        </div>
                        <button type="button" className="btn text-btn" onClick={() => setTab('finance')}>
                          Xem sổ chi
                        </button>
                      </div>
                      {(() => {
                        const directSpend = summary.stats.expenses + summary.stats.reimbursed;
                        const pending = summary.stats.pending;
                        const advances = summary.stats.advances;
                        const laborCost = summary.stats.laborCost ?? 0;
                        const laborNet = Math.max(0, laborCost - advances);
                        const totalUsed = directSpend + pending + advances + laborNet;
                        const budget = summary.stats.budget;
                        const remaining = budget - totalUsed;
                        const scale = Math.max(1, budget, totalUsed);
                        const pctOf = (v: number) => Math.round((v / Math.max(1, budget)) * 100);
                        const p1 = (directSpend / scale) * 100;
                        const p2 = ((directSpend + pending) / scale) * 100;
                        const p3 = ((directSpend + pending + advances) / scale) * 100;
                        const p4 = (totalUsed / scale) * 100;
                        return (
                          <>
                            <div className="budget-body">
                              <div
                                className="donut"
                                style={{
                                  background: `conic-gradient(#328061 0% ${p1}%, #d96b52 ${p1}% ${p2}%, #e7b760 ${p2}% ${p3}%, #4f7cac ${p3}% ${p4}%, #dce9dd ${p4}% 100%)`,
                                }}
                              >
                                <div className="donut-core">
                                  <strong>{pctOf(totalUsed)}%</strong>
                                  <small>đã dùng</small>
                                </div>
                              </div>
                              <div className="legend">
                                <div className="legend-row">
                                  <span>
                                    <i className="swatch spend" /> Chi trực tiếp ({pctOf(directSpend)}%)
                                  </span>
                                  <strong>{money(directSpend)}</strong>
                                </div>
                                <div className="legend-row">
                                  <span>
                                    <i className="swatch pending" /> Chi hộ chưa trả ({pctOf(pending)}%)
                                  </span>
                                  <strong>{money(pending)}</strong>
                                </div>
                                <div className="legend-row">
                                  <span>
                                    <i className="swatch advance" /> Lương thợ ứng ({pctOf(advances)}%)
                                  </span>
                                  <strong>{money(advances)}</strong>
                                </div>
                                <div className="legend-row">
                                  <span>
                                    <i className="swatch labor" /> Lương dự kiến ({pctOf(laborNet)}%)
                                  </span>
                                  <strong>{money(laborNet)}</strong>
                                </div>
                                <div className="legend-row">
                                  <span>
                                    <i className="swatch balance" /> Dự kiến còn lại ({Math.max(0, pctOf(remaining))}%)
                                  </span>
                                  <strong className={remaining < 0 ? 'negative' : ''}>{money(remaining)}</strong>
                                </div>
                              </div>
                            </div>
                            <div className="balance-strip">
                              <span>
                                Tổng lương dự kiến<strong>{money(laborCost)}</strong>
                              </span>
                              <span>
                                Tổng chi gồm lương & chi hộ
                                <strong className={remaining < 0 ? 'negative' : ''}>{money(totalUsed)}</strong>
                              </span>
                            </div>
                          </>
                        );
                      })()}
                    </section>

                    <section className="panel">
                      <div className="panel-head">
                        <div className="panel-title">
                          <span className="panel-icon">
                            <Calendar size={17} />
                          </span>
                          <div>
                            <h2>Chấm công tuần này</h2>
                            <p>
                              {dateText(monday).slice(0, 5)} – {dateText(addDays(monday, 6))}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="week">
                        {weekDays.map((d) => (
                          <button
                            key={d.date}
                            type="button"
                            className={d.date === today ? 'current' : ''}
                            onClick={() => {
                              setChosenDate(d.date);
                              setShownMonth(firstOfMonth(d.date));
                              setTab('attendance');
                            }}
                          >
                            <span className="week-name">{d.label}</span>
                            <span className="week-date">{Number(d.date.slice(8))}</span>
                            <span className="week-bar">
                              <i style={{ height: d.units ? 5 + (d.units / maxWeekUnits) * 20 : 0 }} />
                            </span>
                            <span className="week-count">{number(d.units)}</span>
                          </button>
                        ))}
                      </div>
                      <div className="week-footer">
                        <span>
                          <strong>{number(weekDays.reduce((s, d) => s + d.units, 0))} công</strong> trong tuần
                        </span>
                        <button type="button" className="btn text-btn" onClick={() => setTab('attendance')}>
                          Xem lịch
                        </button>
                      </div>
                    </section>
                  </div>

                  <div className="home-bottom-grid">
                    {activeProject.settled ? (
                      <section className="home-action-card payroll-card">
                        <div>
                          <h3>Trả lương nhân công</h3>
                          <p>Xem bảng lương chi tiết theo số công sau quyết toán.</p>
                        </div>
                        <button type="button" className="btn primary" onClick={openPayroll}>
                          <Wallet size={16} /> Xem bảng trả lương
                        </button>
                      </section>
                    ) : (
                      <section className="home-action-card">
                        <div>
                          <h3>Nhân công trong dự án</h3>
                          <p>
                            Hiện có <strong>{projectWorkerList.length} nhân công</strong> tham gia dự án{' '}
                            <strong>{activeProject.name}</strong>.
                          </p>
                        </div>
                        <button type="button" className="btn" onClick={openAssignWorkers}>
                          <Users size={16} /> Thêm thợ vào dự án
                        </button>
                      </section>
                    )}

                    <section className="home-action-card settlement-card">
                      <div>
                        <h3>
                          {activeProject.settled
                            ? `Đã quyết toán (${dateText(activeProject.settledAt)})`
                            : 'Kết thúc & Quyết toán dự án'}
                        </h3>
                        <p>
                          Nhập lương 1 công cho từng nhân công, hệ thống tự tính tổng lương và bù trừ chi hộ,
                          tiền ứng.
                        </p>
                      </div>
                      <button
                        type="button"
                        className={`btn ${activeProject.settled ? '' : 'primary'}`}
                        onClick={openSettlement}
                      >
                        <PieChart size={16} />{' '}
                        {activeProject.settled ? 'Xem / Sửa quyết toán' : 'Quyết toán dự án'}
                      </button>
                    </section>
                  </div>
                </>
              )}
            </>
          )}

          {/* TAB 2: NHÂN CÔNG */}
          {tab === 'workers' && (
            <>
              <div className="page-head">
                <div>
                  <h1>Nhân công</h1>
                </div>
                <button type="button" className="btn primary" onClick={() => openWorkerModal()}>
                  <Plus size={16} /> Thêm nhân công
                </button>
              </div>
              <div className="worker-filter-bar">
                <input
                  type="search"
                  value={workersSearch}
                  onChange={(e) => setWorkersSearch(e.target.value)}
                  placeholder="Tìm nhân công theo tên..."
                />
                <select
                  value={workersProjectFilter}
                  onChange={(e) => setWorkersProjectFilter(e.target.value)}
                >
                  <option value="">Tất cả dự án</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              {filteredWorkers.length ? (
                <div className="worker-list-clean">
                  {filteredWorkers.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      className="worker-item-btn"
                      onClick={() => openWorkerDetail(w.id)}
                    >
                      <div className="worker-info">
                        <span className="avatar">
                          {w.avatarUrl ? <img src={w.avatarUrl} alt={w.name} /> : workerInitials(w.name)}
                        </span>
                        <div>
                          <strong>{w.name}</strong>
                          <small>{w.role || 'Nhân công'}</small>
                        </div>
                      </div>
                      <ChevronRight size={18} className="worker-item-chevron" />
                    </button>
                  ))}
                </div>
              ) : (
                <section className="panel">
                  <div className="empty">Không tìm thấy nhân công phù hợp.</div>
                </section>
              )}
            </>
          )}

          {/* TAB 3: CHẤM CÔNG */}
          {tab === 'attendance' && (
            <>
              <div className="page-head">
                <div>
                  <h1>Chấm công</h1>
                </div>
              </div>
              <ProjectBanner
                projects={projects}
                activeProject={activeProject}
                onChange={setActiveProjectId}
              />
              {!activeProject || !summary ? (
                <section className="panel" style={{ marginTop: 16 }}>
                  <div className="empty">Chọn một dự án ở trên để xem lịch chấm công.</div>
                </section>
              ) : (
                <>
                  {!activeProject.settled && activeProject.startDate && activeProject.startDate > today && (
                    <section
                      className="panel"
                      style={{
                        marginTop: 14,
                        padding: '12px 16px',
                        background: '#fff7e6',
                        borderColor: '#efd097',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong style={{ color: '#7a4f0c', fontSize: 14 }}>
                          Dự án chưa đến ngày khởi công ({dateText(activeProject.startDate)})
                        </strong>
                        <p style={{ color: '#8a6121', fontSize: 13, marginTop: 2 }}>
                          Không thể chấm công trước ngày khởi công. Bấm để khởi công sớm.
                        </p>
                      </div>
                      <button type="button" className="btn primary compact" onClick={handleStartEarly}>
                        Khởi công ngay
                      </button>
                    </section>
                  )}
                  {!activeProject.settled && (
                    <section className="att-action-bar" style={{ marginTop: 16 }}>
                      <button type="button" className="btn primary" onClick={openQuickAttendance}>
                        <Check size={16} /> Chấm công ngay
                      </button>
                      <button type="button" className="btn" onClick={openMultiAttendance}>
                        <Calendar size={16} /> Chấm công nhiều ngày
                      </button>
                    </section>
                  )}
                  <div className="att-stack" style={activeProject.settled ? { marginTop: 16 } : undefined}>
                    <section className="panel">
                      <div className="panel-head">
                        <div className="panel-title">
                          <span className="panel-icon">
                            <Calendar size={17} />
                          </span>
                          <div>
                            <h2>Lịch chấm công</h2>
                            <p>{number(monthShifts.reduce((s, x) => s + x.units, 0))} công trong tháng</p>
                          </div>
                        </div>
                        <div className="month-controls">
                          <button
                            type="button"
                            className="btn icon-btn"
                            onClick={() => setShownMonth(monthOffset(shownMonth, -1))}
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <span className="month-label">{monthText(shownMonth)}</span>
                          <button
                            type="button"
                            className="btn icon-btn"
                            onClick={() => setShownMonth(monthOffset(shownMonth, 1))}
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      </div>
                      <div className="month-grid">
                        {weekdays.map((d) => (
                          <span key={d} className="month-weekday">
                            {d}
                          </span>
                        ))}
                        {calendarDates(shownMonth).map((day) => {
                          const dayRecs = summary.shifts.filter((s) => s.workDate === day);
                          const u = dayRecs.reduce((acc, s) => acc + s.units, 0);
                          const outside = day < shownMonth || day >= nextMonth;
                          return (
                            <button
                              key={day}
                              type="button"
                              className={`month-cell ${outside ? 'outside' : ''}`}
                              aria-pressed={chosenDate === day}
                              aria-current={day === today ? 'date' : undefined}
                              onClick={() => setChosenDate(day)}
                            >
                              <span className="day-number">{Number(day.slice(8))}</span>
                              {dayRecs.length > 0 && (
                                <span className="day-load">{u ? `${number(u)} c` : 'Nghỉ'}</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    <section className="panel">
                      <div className="panel-head">
                        <div className="panel-title">
                          <span className="panel-icon">
                            <Clock size={17} />
                          </span>
                          <div>
                            <h2>Chi tiết ngày {dateText(chosenDate)}</h2>
                          </div>
                        </div>
                      </div>
                      {dailyShifts.length ? (
                        dailyShifts.map((s) => {
                          const w = workerById(s.workerId);
                          return (
                            <div key={s.id} className="daily-item">
                              <span className="avatar">
                                {w?.avatarUrl ? (
                                  <img src={w.avatarUrl} alt={w.name} />
                                ) : (
                                  workerInitials(w?.name ?? 'NC')
                                )}
                              </span>
                              <div className="daily-item-body">
                                <div className="daily-line-top">
                                  <span className="daily-name">{w?.name ?? 'Nhân công'}</span>
                                  <span className={`pill ${s.units ? '' : 'neutral'}`}>
                                    {s.units ? `${number(s.units)} công` : 'Nghỉ'}
                                  </span>
                                </div>
                                <div className="daily-line-bottom">
                                  <span className="daily-role">
                                    {w?.role || 'Nhân công'}
                                    {s.note ? ` · ${s.note}` : ''}
                                  </span>
                                  {!activeProject.settled && (
                                    <div className="daily-actions">
                                      <button
                                        type="button"
                                        className="btn text-btn compact danger-text"
                                        onClick={() =>
                                          askConfirm(
                                            'Xóa bản ghi chấm công?',
                                            `Xóa chấm công ngày ${dateText(s.workDate)} của ${w?.name ?? 'nhân công'}?`,
                                            async () => {
                                              await api(`/attendance/${s.id}`, { method: 'DELETE' });
                                              notify('Đã xóa bản ghi chấm công.');
                                              await refreshSummary();
                                            },
                                            true,
                                            'Xác nhận xóa'
                                          )
                                        }
                                      >
                                        <Trash2 size={13} /> Xóa
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="empty">Chưa có công cho ngày này.</div>
                      )}
                      <div className="daily-total">
                        <span>Tổng ngày công</span>
                        <strong>{number(dailyShifts.reduce((a, s) => a + s.units, 0))} công</strong>
                      </div>
                    </section>
                  </div>
                </>
              )}
            </>
          )}

          {/* TAB 4: CHI PHÍ */}
          {tab === 'finance' && (
            <>
              <div className="page-head">
                <div>
                  <h1>Chi phí</h1>
                </div>
              </div>
              <ProjectBanner
                projects={projects}
                activeProject={activeProject}
                onChange={setActiveProjectId}
              />
              {!activeProject || !summary ? (
                <section className="panel" style={{ marginTop: 16 }}>
                  <div className="empty">Chọn một dự án ở trên để xem sổ chi phí.</div>
                </section>
              ) : (
                <>
                  {(() => {
                    const directSpend = summary.stats.expenses + summary.stats.reimbursed;
                    const advances = summary.stats.advances;
                    const laborCost = summary.stats.laborCost ?? 0;
                    const laborNet = Math.max(0, laborCost - advances);
                    const pending = summary.stats.pending;
                    const actualBalance = summary.stats.budget - (directSpend + advances);
                    const totalUsed = directSpend + advances + laborNet + pending;
                    const projectedRemaining = summary.stats.budget - totalUsed;
                    return (
                      <section className="grid metrics metrics-fin-3x2">
                        {/* Hàng 1: Chi trực tiếp (gồm chi hộ đã trả) & Chi hộ đợi trả */}
                        <article className="metric">
                          <div className="metric-top">
                            <span className="metric-icon mint">
                              <Receipt size={17} />
                            </span>
                            Chi trực tiếp
                          </div>
                          <strong>{money(directSpend)}</strong>
                          <small>Gồm {money(summary.stats.reimbursed)} chi hộ đã trả</small>
                        </article>
                        <article className="metric">
                          <div className="metric-top">
                            <span className="metric-icon amber">
                              <ShoppingBag size={17} />
                            </span>
                            Chi hộ đợi trả
                          </div>
                          <strong>{money(pending)}</strong>
                          <small>Chưa trả tiền cho người chi hộ</small>
                        </article>

                        {/* Hàng 2: Lương ứng trước & Tổng lương dự kiến cần trả */}
                        <article className="metric">
                          <div className="metric-top">
                            <span className="metric-icon amber">
                              <ArrowRight size={17} />
                            </span>
                            Lương ứng trước
                          </div>
                          <strong>{money(advances)}</strong>
                          <small>Khoản thợ đã ứng trước</small>
                        </article>
                        <article className="metric">
                          <div className="metric-top">
                            <span className="metric-icon blue">
                              <Clock size={17} />
                            </span>
                            Tổng lương dự kiến cần trả
                          </div>
                          <strong>{money(laborNet)}</strong>
                          <small>Tổng lương {money(laborCost)} − ứng trước</small>
                        </article>

                        {/* Hàng 3: Ngân sách còn lại thực tế & Tiền dư dự kiến */}
                        <article className="metric">
                          <div className="metric-top">
                            <span className="metric-icon blue">
                              <Wallet size={17} />
                            </span>
                            Ngân sách còn lại thực tế
                          </div>
                          <strong className={actualBalance < 0 ? 'negative' : ''}>
                            {money(actualBalance)}
                          </strong>
                          <small>Ngân sách trừ tiền đã xuất thực tế</small>
                        </article>
                        <article className="metric">
                          <div className="metric-top">
                            <span className="metric-icon mint">
                              <PieChart size={17} />
                            </span>
                            Tiền dư dự kiến
                          </div>
                          <strong className={projectedRemaining < 0 ? 'negative' : ''}>
                            {money(projectedRemaining)}
                          </strong>
                          <small>
                            {projectedRemaining < 0
                              ? 'Vượt ngân sách dự kiến'
                              : 'Đã trừ mọi khoản trực tiếp & dự kiến'}
                          </small>
                        </article>
                      </section>
                    );
                  })()}

                  {activeProject.settled ? (
                    <section className="att-action-bar">
                      <button type="button" className="btn primary" onClick={openPayroll}>
                        <Wallet size={16} /> Bảng trả lương
                      </button>
                      <button type="button" className="btn" onClick={openSettlement}>
                        <PieChart size={16} /> Xem / Sửa quyết toán
                      </button>
                    </section>
                  ) : (
                    <section className="fin-action-bar">
                      <button type="button" className="btn primary" onClick={() => openEntryModal('EXPENSE')}>
                        <Receipt size={16} /> Chi trực tiếp
                      </button>
                      <button type="button" className="btn" onClick={() => openEntryModal('ADVANCE')}>
                        <ArrowRight size={16} /> Thợ ứng tiền
                      </button>
                      <button type="button" className="btn" onClick={() => openEntryModal('OUTLAY')}>
                        <ShoppingBag size={16} /> Thợ chi hộ
                      </button>
                      <button type="button" className="btn" onClick={openSettlement}>
                        <PieChart size={16} /> Quyết toán
                      </button>
                    </section>
                  )}

                  <section className="panel">
                    <div className="panel-head">
                      <div className="panel-title">
                        <span className="panel-icon">
                          <Receipt size={17} />
                        </span>
                        <div>
                          <h2>Sổ chi</h2>
                          <p>{filteredEntries.length} khoản</p>
                        </div>
                      </div>
                    </div>
                    <div className="fin-filter-bar">
                      {(
                        [
                          ['ALL', 'Tất cả'],
                          ['EXPENSE', 'Trực tiếp'],
                          ['ADVANCE', 'Ứng tiền'],
                          ['OUTLAY', 'Chi hộ'],
                        ] as const
                      ).map(([k, label]) => (
                        <button
                          key={k}
                          type="button"
                          className="btn"
                          aria-pressed={ledgerTab === k}
                          onClick={() => setLedgerTab(k)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="ledger-list">
                      {filteredEntries.length ? (
                        filteredEntries.map((item) => {
                          const isOutlay = item.type === 'OUTLAY';
                          const isAdvance = item.type === 'ADVANCE';
                          const w = workerById(item.workerId);
                          const cat = categoryById(item.categoryId);
                          const statusLabel = isOutlay
                            ? item.paidAt
                              ? 'Đã trả'
                              : 'Chờ trả'
                            : isAdvance
                              ? 'Ứng tiền'
                              : 'Chi trực tiếp';
                          const tone = item.paidAt ? 'blue' : isOutlay || isAdvance ? 'amber' : '';
                          return (
                            <div key={item.id} className="ledger-item">
                              <span
                                className={`metric-icon ${isOutlay ? 'blue' : isAdvance ? 'amber' : ''}`}
                              >
                                {isOutlay ? (
                                  <ShoppingBag size={16} />
                                ) : isAdvance ? (
                                  <ArrowRight size={16} />
                                ) : (
                                  <Receipt size={16} />
                                )}
                              </span>
                              <div className="ledger-item-body">
                                <div className="ledger-top">
                                  <span className="ledger-title">
                                    {isAdvance ? `Thợ ứng tiền · ${w?.name ?? 'Nhân công'}` : item.title}
                                  </span>
                                  <span className="ledger-amount">{money(item.amount)}</span>
                                </div>
                                <div className="ledger-bottom">
                                  <div className="ledger-meta">
                                    <span className={`pill ${tone}`}>{statusLabel}</span>
                                    <span>
                                      {[
                                        dateText(item.entryDate),
                                        isOutlay ? w?.name : '',
                                        cat?.name,
                                        item.paidAt ? `Trả ${dateText(item.paidAt)}` : '',
                                        item.note,
                                      ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </span>
                                    {item.receiptUrl && (
                                      <button
                                        type="button"
                                        className="receipt-link"
                                        onClick={() =>
                                          setModal({
                                            type: 'receipt',
                                            url: item.receiptUrl,
                                            title: item.title,
                                          })
                                        }
                                      >
                                        <Camera size={12} /> Hóa đơn
                                      </button>
                                    )}
                                  </div>
                                  {!activeProject.settled && (
                                    <div className="ledger-row-actions">
                                      {isOutlay && !item.paidAt && (
                                        <button
                                          type="button"
                                          className="btn text-btn compact"
                                          onClick={() =>
                                            askConfirm(
                                              'Xác nhận đã trả tiền chi hộ?',
                                              `Đánh dấu đã trả ${money(item.amount)} cho ${w?.name ?? 'nhân công'}?`,
                                              async () => {
                                                await api(`/entries/${item.id}/reimburse`, {
                                                  method: 'POST',
                                                  body: JSON.stringify({ paidAt: today }),
                                                });
                                                notify('Đã đánh dấu Đã trả.');
                                                await refreshSummary();
                                              }
                                            )
                                          }
                                        >
                                          <Check size={13} /> Đã trả
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        className="btn text-btn compact"
                                        onClick={() => openEntryModal(item.type, item)}
                                      >
                                        <Edit3 size={13} /> Sửa
                                      </button>
                                      <button
                                        type="button"
                                        className="btn text-btn compact danger-text"
                                        onClick={() =>
                                          askConfirm(
                                            'Xóa giao dịch?',
                                            'Ngân sách còn lại sẽ được tính lại theo các giao dịch còn trong sổ.',
                                            async () => {
                                              await api(`/entries/${item.id}`, { method: 'DELETE' });
                                              notify('Đã xóa giao dịch.');
                                              await refreshSummary();
                                            },
                                            true,
                                            'Xác nhận xóa'
                                          )
                                        }
                                      >
                                        <Trash2 size={13} /> Xóa
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="empty">Chưa có giao dịch trong mục này.</div>
                      )}
                    </div>
                  </section>
                </>
              )}
            </>
          )}
          {/* TAB 5: CÁ NHÂN */}
          {tab === 'profile' && (
            <>
              <div className="page-head">
                <div>
                  <h1>Cá nhân</h1>
                </div>
              </div>

              <section className="panel" style={{ marginBottom: 16 }}>
                <div className="panel-head">
                  <div className="panel-title">
                    <span className="avatar" style={{ width: 44, height: 44, fontSize: 15 }}>
                      {workerInitials(user.name)}
                    </span>
                    <div>
                      <h2>{user.name}</h2>
                      <p>Tài khoản Chủ thầu</p>
                    </div>
                  </div>
                </div>
                <div className="dialog-body" style={{ paddingTop: 4 }}>
                  <div className="daily-item" style={{ paddingInline: 0 }}>
                    <div className="daily-item-body">
                      <span className="daily-role">Tên đăng nhập</span>
                      <span className="daily-name">{user.username}</span>
                    </div>
                  </div>
                  <div className="daily-item" style={{ paddingInline: 0 }}>
                    <div className="daily-item-body">
                      <span className="daily-role">Số điện thoại</span>
                      <span className="daily-name">{user.phone || 'Chưa cập nhật'}</span>
                    </div>
                  </div>
                </div>
              </section>

              <section className="panel" style={{ marginBottom: 16 }}>
                <div className="panel-head">
                  <div className="panel-title">
                    <span className="panel-icon">
                      <KeyRound size={17} />
                    </span>
                    <div>
                      <h2>Đổi mật khẩu</h2>
                      <p>Cập nhật mật khẩu đăng nhập tài khoản của bạn</p>
                    </div>
                  </div>
                </div>
                <form
                  noValidate
                  className="dialog-body"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const errs: Record<string, string> = {};
                    if (!pwCurrent) errs.current = 'Không được bỏ trống';
                    if (!pwNew) errs.newPw = 'Không được bỏ trống';
                    else if (pwNew.length < 4) errs.newPw = 'Mật khẩu mới cần ít nhất 4 ký tự';
                    if (!pwConfirm) errs.confirm = 'Không được bỏ trống';
                    else if (pwConfirm !== pwNew) errs.confirm = 'Mật khẩu xác nhận không khớp';
                    if (Object.keys(errs).length > 0) {
                      setPwErrors(errs);
                      return;
                    }
                    setPwErrors({});
                    setPwSaving(true);
                    try {
                      await api('/auth/change-password', {
                        method: 'POST',
                        body: JSON.stringify({ currentPassword: pwCurrent, newPassword: pwNew }),
                      });
                      setPwCurrent('');
                      setPwNew('');
                      setPwConfirm('');
                      notify('Đã đổi mật khẩu thành công.');
                    } catch (err) {
                      setPwErrors({ current: err instanceof Error ? err.message : 'Đổi mật khẩu thất bại.' });
                    } finally {
                      setPwSaving(false);
                    }
                  }}
                >
                  <div className="field">
                    <label>Mật khẩu hiện tại *</label>
                    <input
                      type="password"
                      className={pwErrors.current ? 'input-invalid' : ''}
                      value={pwCurrent}
                      onChange={(e) => {
                        setPwCurrent(e.target.value);
                        setPwErrors((p) => ({ ...p, current: '' }));
                      }}
                    />
                    {pwErrors.current && <span className="field-error">{pwErrors.current}</span>}
                  </div>
                  <div className="form-grid">
                    <div className="field">
                      <label>Mật khẩu mới *</label>
                      <input
                        type="password"
                        className={pwErrors.newPw ? 'input-invalid' : ''}
                        value={pwNew}
                        onChange={(e) => {
                          setPwNew(e.target.value);
                          setPwErrors((p) => ({ ...p, newPw: '' }));
                        }}
                      />
                      {pwErrors.newPw && <span className="field-error">{pwErrors.newPw}</span>}
                    </div>
                    <div className="field">
                      <label>Xác nhận mật khẩu mới *</label>
                      <input
                        type="password"
                        className={pwErrors.confirm ? 'input-invalid' : ''}
                        value={pwConfirm}
                        onChange={(e) => {
                          setPwConfirm(e.target.value);
                          setPwErrors((p) => ({ ...p, confirm: '' }));
                        }}
                      />
                      {pwErrors.confirm && <span className="field-error">{pwErrors.confirm}</span>}
                    </div>
                  </div>
                  <div>
                    <button type="submit" className="btn primary" disabled={pwSaving}>
                      <KeyRound size={15} /> {pwSaving ? 'Đang lưu...' : 'Đổi mật khẩu'}
                    </button>
                  </div>
                </form>
              </section>

              <section className="panel" style={{ marginBottom: 16 }}>
                <div className="panel-head">
                  <div className="panel-title">
                    <span className="panel-icon">
                      <Download size={17} />
                    </span>
                    <div>
                      <h2>Phiên bản & Ứng dụng Android</h2>
                      <p>Kiểm tra và tải bản cập nhật APK mới nhất từ GitHub</p>
                    </div>
                  </div>
                </div>
                <div className="dialog-body">
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn"
                      disabled={latestRelease.checking}
                      onClick={async () => {
                        setLatestRelease((p) => ({ ...p, checking: true, error: '' }));
                        try {
                          const res = await fetch(
                            'https://api.github.com/repos/Mainca123/QuanLyDuAn-CaNhan/releases/latest',
                            { headers: { Accept: 'application/vnd.github+json' } }
                          );
                          if (!res.ok) throw new Error('Không kiểm tra được phiên bản mới.');
                          const data = await res.json();
                          const assets = Array.isArray(data.assets) ? data.assets : [];
                          const apk = assets.find((a: { name?: string }) =>
                            String(a.name ?? '').toLowerCase().endsWith('.apk')
                          );
                          setLatestRelease({
                            version: String(data.tag_name ?? ''),
                            apkUrl: String(apk?.browser_download_url ?? data.html_url ?? ''),
                            checking: false,
                            error: '',
                          });
                        } catch (err) {
                          setLatestRelease((p) => ({
                            ...p,
                            checking: false,
                            error: err instanceof Error ? err.message : 'Lỗi kiểm tra phiên bản.',
                          }));
                        }
                      }}
                    >
                      <RefreshCw size={15} /> {latestRelease.checking ? 'Đang kiểm tra...' : 'Kiểm tra phiên bản mới'}
                    </button>
                    {latestRelease.apkUrl && (
                      <a
                        className="btn primary"
                        href={latestRelease.apkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Download size={15} /> Tải APK {latestRelease.version}
                      </a>
                    )}
                  </div>
                  {latestRelease.version && !latestRelease.error && (
                    <p className="form-note">Phiên bản mới nhất hiện có: <strong>{latestRelease.version}</strong></p>
                  )}
                  {latestRelease.error && <p className="form-error">{latestRelease.error}</p>}
                </div>
              </section>

              <button type="button" className="btn danger" style={{ width: '100%' }} onClick={onLogout}>
                <LogOut size={16} /> Đăng xuất khỏi tài khoản
              </button>
            </>
          )}
        </main>
      </div>

      <nav className="mobile-nav" style={{ '--nav-cols': 5 } as React.CSSProperties}>
        {navItems.map(([key, label, sym]) => (
          <button
            key={key}
            type="button"
            aria-current={tab === key ? 'page' : undefined}
            onClick={() => setTab(key)}
          >
            {sym}
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* MODALS */}
      {modal?.type === 'new-project' && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const budget = parseMoney(fBudget);
                if (!fName.trim() || !fPlace.trim() || !budget || !fStart || !fEnd) {
                  setFError('Vui lòng điền đầy đủ tất cả các trường bắt buộc.');
                  return;
                }
                if (fEnd < fStart) {
                  setFError('Ngày dự kiến kết thúc phải từ ngày bắt đầu trở đi.');
                  return;
                }
                if (workers.length && !fSelectedWorkers.size) {
                  setFError('Chọn ít nhất một nhân công tham gia dự án.');
                  return;
                }
                askConfirm('Xác nhận tạo dự án?', `Tạo dự án "${fName.trim()}" với ngân sách ${money(budget)}?`, async () => {
                  const created = await api<Project>('/projects', {
                    method: 'POST',
                    body: JSON.stringify({
                      name: fName.trim(),
                      place: fPlace.trim(),
                      budget,
                      startDate: fStart,
                      endDate: fEnd,
                      workerIds: [...fSelectedWorkers],
                    }),
                  });
                  setModal(null);
                  await refreshBase(true);
                  setActiveProjectId(created.id);
                  notify('Đã tạo dự án mới.');
                });
              }}
            >
              <div className="dialog-head">
                <h2>Tạo dự án mới</h2>
              </div>
              <div className="dialog-body">
                <div className="field">
                  <label>Tên dự án</label>
                  <input value={fName} onChange={(e) => setFName(e.target.value)} required />
                </div>
                <div className="field">
                  <label>Địa điểm</label>
                  <input value={fPlace} onChange={(e) => setFPlace(e.target.value)} required />
                </div>
                <div className="field">
                  <label>Ngân sách dự kiến (₫)</label>
                  <input
                    className="money-input"
                    value={fBudget}
                    onChange={(e) => setFBudget(formatMoneyText(e.target.value))}
                    placeholder="Ví dụ 100.000.000"
                    required
                  />
                  {parseMoney(fBudget) > 0 && <div className="money-words">{moneyToWords(fBudget)}</div>}
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label>Ngày bắt đầu</label>
                    <DatePicker value={fStart} onChange={setFStart} required />
                  </div>
                  <div className="field">
                    <label>Dự kiến kết thúc</label>
                    <DatePicker value={fEnd} onChange={setFEnd} required />
                  </div>
                </div>
                <div className="field">
                  <label>Nhân công tham gia</label>
                  <div className="project-checks">
                    {workers.map((w) => (
                      <label key={w.id} className="check-line">
                        <input
                          type="checkbox"
                          checked={fSelectedWorkers.has(w.id)}
                          onChange={(e) => {
                            const next = new Set(fSelectedWorkers);
                            if (e.target.checked) next.add(w.id);
                            else next.delete(w.id);
                            setFSelectedWorkers(next);
                          }}
                        />
                        <span>
                          {w.name} {w.role ? `· ${w.role}` : ''}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
                {fError && <p className="form-error">{fError}</p>}
              </div>
              <div className="dialog-foot">
                <button type="button" className="btn" onClick={() => setModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn primary">
                  Tạo dự án
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal?.type === 'new-worker' && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const errs: Record<string, string> = {};
                if (!fName.trim()) errs.name = 'Không được bỏ trống';
                if (!fRole.trim()) errs.role = 'Không được bỏ trống';
                if (!fPhone.trim()) errs.phone = 'Không được bỏ trống';
                else if (!isValidVNPhone(fPhone.trim()))
                  errs.phone = 'Số điện thoại không hợp lệ (10 số 03/05/07/08/09)';
                if (Object.keys(errs).length > 0) {
                  setFFieldErrors(errs);
                  setFError('');
                  return;
                }
                setFFieldErrors({});
                askConfirm(
                  modal.editing ? 'Xác nhận sửa nhân công?' : 'Xác nhận thêm nhân công?',
                  `Lưu thông tin cho ${fName.trim()}?`,
                  async () => {
                    if (modal.editing) {
                      await api(`/workers/${modal.editing.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({
                          name: fName.trim(),
                          role: fRole.trim(),
                          phone: fPhone.trim(),
                          avatarUrl: fAvatarUrl,
                        }),
                      });
                      notify('Đã cập nhật nhân công.');
                    } else {
                      await api('/workers', {
                        method: 'POST',
                        body: JSON.stringify({
                          name: fName.trim(),
                          role: fRole.trim(),
                          phone: fPhone.trim(),
                          avatarUrl: fAvatarUrl,
                          projectId: activeProject && !activeProject.settled ? activeProject.id : undefined,
                        }),
                      });
                      notify('Đã thêm nhân công.');
                    }
                    setModal(null);
                    await refreshBase(true);
                  }
                );
              }}
            >
              <div className="dialog-head">
                <h2>{modal.editing ? 'Sửa nhân công' : 'Thêm nhân công'}</h2>
              </div>
              <div className="dialog-body">
                <div className="field">
                  <label>Ảnh đại diện</label>
                  <div className="avatar-upload-row">
                    <span className="avatar-upload-preview">
                      {fAvatarUrl ? (
                        <img src={fAvatarUrl} alt="Ảnh nhân công" />
                      ) : (
                        workerInitials(fName || 'NV')
                      )}
                    </span>
                    <div className="avatar-upload-actions">
                      <label className="btn compact" style={{ cursor: fUploadingAvatar ? 'wait' : 'pointer' }}>
                        <Camera size={15} />
                        <span>{fUploadingAvatar ? 'Đang tải...' : fAvatarUrl ? 'Đổi ảnh' : 'Chọn ảnh'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={fUploadingAvatar}
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setFUploadingAvatar(true);
                            setFError('');
                            try {
                              const url = await uploadFile(file);
                              setFAvatarUrl(url);
                            } catch (err) {
                              setFError(err instanceof Error ? err.message : 'Tải ảnh thất bại.');
                            } finally {
                              setFUploadingAvatar(false);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                      {fAvatarUrl && (
                        <button
                          type="button"
                          className="btn text-btn compact danger-text"
                          onClick={() => setFAvatarUrl('')}
                        >
                          Bỏ ảnh
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="field">
                  <label>Họ và tên *</label>
                  <input
                    className={fFieldErrors.name ? 'input-invalid' : ''}
                    value={fName}
                    onChange={(e) => {
                      setFName(e.target.value);
                      setFFieldErrors((p) => ({ ...p, name: '' }));
                    }}
                  />
                  {fFieldErrors.name && <span className="field-error">{fFieldErrors.name}</span>}
                </div>
                <div className="field">
                  <label>Chức vụ / Công việc *</label>
                  <input
                    className={fFieldErrors.role ? 'input-invalid' : ''}
                    value={fRole}
                    onChange={(e) => {
                      setFRole(e.target.value);
                      setFFieldErrors((p) => ({ ...p, role: '' }));
                    }}
                    placeholder="Ví dụ: Thợ xây, Phụ hồ..."
                  />
                  {fFieldErrors.role && <span className="field-error">{fFieldErrors.role}</span>}
                </div>
                <div className="field">
                  <label>Số điện thoại *</label>
                  <input
                    type="tel"
                    className={fFieldErrors.phone ? 'input-invalid' : ''}
                    value={fPhone}
                    onChange={(e) => {
                      setFPhone(e.target.value);
                      setFFieldErrors((p) => ({ ...p, phone: '' }));
                    }}
                    placeholder="09xx..."
                  />
                  {fFieldErrors.phone && <span className="field-error">{fFieldErrors.phone}</span>}
                </div>
                {fError && <p className="form-error">{fError}</p>}
              </div>
              <div className="dialog-foot">
                <button type="button" className="btn" onClick={() => setModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn primary">
                  Lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal?.type === 'assign-workers' && activeProject && (
        <div className="modal-backdrop">
          <div className="modal-card">
            {(() => {
              const inProj = new Set(activeProject.workerIds ?? []);
              const available = workers.filter((w) => !inProj.has(w.id));
              return (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!fSelectedWorkers.size) {
                          setFError('Chọn ít nhất một nhân công để thêm.');
                          return;
                        }
                        const rates: Record<string, number> = {};
                        for (const id of fSelectedWorkers) {
                          const r = parseMoney(fAssignRates[id]);
                          if (r > 0) rates[id] = r;
                        }
                        askConfirm(
                          'Xác nhận thêm thợ?',
                          `Thêm ${fSelectedWorkers.size} nhân công vào dự án ${activeProject.name}?`,
                          async () => {
                            await api(`/projects/${activeProject.id}/workers`, {
                              method: 'POST',
                              body: JSON.stringify({ workerIds: [...fSelectedWorkers], rates }),
                            });
                            setModal(null);
                            await refreshBase(true);
                            await refreshSummary();
                            notify('Đã thêm thợ vào dự án.');
                          }
                        );
                      }}
                    >
                      <div className="dialog-head">
                        <h2>Thêm thợ vào dự án</h2>
                      </div>
                      <div className="dialog-body">
                        {available.length ? (
                          <div className="project-checks" style={{ maxHeight: '46dvh', display: 'grid', gap: 8 }}>
                            {available.map((w) => {
                              const checked = fSelectedWorkers.has(w.id);
                              return (
                                <div
                                  key={w.id}
                                  style={{
                                    display: 'grid',
                                    gap: 6,
                                    padding: '8px 10px',
                                    border: '1px solid var(--line)',
                                    borderRadius: 10,
                                    background: checked ? '#f4faf5' : '#fff',
                                  }}
                                >
                                  <label className="check-line" style={{ margin: 0 }}>
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={(e) => {
                                        const next = new Set(fSelectedWorkers);
                                        if (e.target.checked) next.add(w.id);
                                        else next.delete(w.id);
                                        setFSelectedWorkers(next);
                                      }}
                                    />
                                    <span className="avatar" style={{ width: 28, height: 28, fontSize: 10 }}>
                                      {w.avatarUrl ? <img src={w.avatarUrl} alt={w.name} /> : workerInitials(w.name)}
                                    </span>
                                    <span>
                                      <strong>{w.name}</strong> {w.role ? `· ${w.role}` : ''}
                                    </span>
                                  </label>
                                  {checked && (
                                    <div style={{ paddingLeft: 28 }}>
                                      <input
                                        inputMode="numeric"
                                        placeholder="Mức tiền công / ngày (đ), VD: 450.000"
                                        value={fAssignRates[w.id] ?? ''}
                                        onChange={(e) =>
                                          setFAssignRates((prev) => ({
                                            ...prev,
                                            [w.id]: formatMoneyText(e.target.value),
                                          }))
                                        }
                                        style={{ minHeight: 36, fontSize: 13 }}
                                      />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="empty">Tất cả nhân công hiện có đều đã tham gia dự án này.</div>
                        )}
                        {fError && <p className="form-error">{fError}</p>}
                      </div>
                  <div className="dialog-foot">
                    <button type="button" className="btn" onClick={() => setModal(null)}>
                      Đóng
                    </button>
                    {available.length > 0 && (
                      <button type="submit" className="btn primary">
                        Thêm vào dự án
                      </button>
                    )}
                  </div>
                </form>
              );
            })()}
          </div>
        </div>
      )}

      {modal?.type === 'entry' && activeProject && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const errs: Record<string, string> = {};
                const amount = parseMoney(fAmount);
                if (modal.entryType !== 'EXPENSE' && !fWorkerId) errs.worker = 'Không được bỏ trống';
                if (modal.entryType !== 'ADVANCE' && !fName.trim()) errs.title = 'Không được bỏ trống';
                if (modal.entryType !== 'ADVANCE' && !fCategoryId) errs.category = 'Không được bỏ trống';
                if (!amount) errs.amount = 'Không được bỏ trống';
                if (!fDate) errs.date = 'Không được bỏ trống';
                const paidAt = modal.entryType === 'OUTLAY' && fPaidState === 'paid' ? fPaidDate : '';
                if (modal.entryType === 'OUTLAY' && fPaidState === 'paid' && !fPaidDate) {
                  errs.paidDate = 'Không được bỏ trống';
                } else if (paidAt && fDate && paidAt < fDate) {
                  errs.paidDate = 'Ngày trả phải từ ngày chi hộ trở đi';
                }
                if (Object.keys(errs).length > 0) {
                  setFFieldErrors(errs);
                  setFError('');
                  return;
                }
                setFFieldErrors({});
                askConfirm('Xác nhận lưu giao dịch?', `Lưu khoản ${money(amount)} cho dự án ${activeProject.name}?`, async () => {
                  const payload = {
                    projectId: activeProject.id,
                    type: modal.entryType,
                    title: fName.trim(),
                    amount,
                    entryDate: fDate,
                    categoryId: modal.entryType === 'ADVANCE' ? null : fCategoryId || null,
                    workerId: modal.entryType === 'EXPENSE' ? null : fWorkerId || null,
                    paidAt,
                    receiptUrl: fReceiptUrl,
                    note: fNote.trim(),
                  };
                  if (modal.editing) {
                    await api(`/entries/${modal.editing.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify(payload),
                    });
                    notify('Đã cập nhật giao dịch.');
                  } else {
                    await api('/entries', { method: 'POST', body: JSON.stringify(payload) });
                    notify('Đã lưu giao dịch.');
                  }
                  setModal(null);
                  await refreshSummary();
                });
              }}
            >
              <div className="dialog-head">
                <h2>
                  {modal.entryType === 'EXPENSE'
                    ? 'Chi trực tiếp'
                    : modal.entryType === 'ADVANCE'
                      ? 'Thợ ứng tiền'
                      : 'Thợ chi hộ'}
                </h2>
              </div>
              <div className="dialog-body">
                {modal.entryType !== 'EXPENSE' && (
                  <div className="field">
                    <label>Chọn nhân công *</label>
                    <select
                      className={fFieldErrors.worker ? 'input-invalid' : ''}
                      value={fWorkerId}
                      onChange={(e) => {
                        setFWorkerId(e.target.value);
                        setFFieldErrors((p) => ({ ...p, worker: '' }));
                      }}
                    >
                      <option value=""> </option>
                      {projectWorkerList.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} {w.role ? `· ${w.role}` : ''}
                        </option>
                      ))}
                    </select>
                    {fFieldErrors.worker && <span className="field-error">{fFieldErrors.worker}</span>}
                  </div>
                )}
                {modal.entryType !== 'ADVANCE' && (
                  <>
                    <div className="field">
                      <label>Nội dung *</label>
                      <input
                        className={fFieldErrors.title ? 'input-invalid' : ''}
                        value={fName}
                        onChange={(e) => {
                          setFName(e.target.value);
                          setFFieldErrors((p) => ({ ...p, title: '' }));
                        }}
                      />
                      {fFieldErrors.title && <span className="field-error">{fFieldErrors.title}</span>}
                    </div>
                    <div className="field">
                      <label>Danh mục *</label>
                      <select
                        className={fFieldErrors.category ? 'input-invalid' : ''}
                        value={fCategoryId}
                        onChange={(e) => {
                          setFCategoryId(e.target.value);
                          setFFieldErrors((p) => ({ ...p, category: '' }));
                        }}
                      >
                        <option value=""> </option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      {fFieldErrors.category && <span className="field-error">{fFieldErrors.category}</span>}
                    </div>
                  </>
                )}
                <div className="field">
                  <label>Số tiền (₫) *</label>
                  <div className="money-wrap">
                    <input
                      className={`money-input ${fFieldErrors.amount ? 'input-invalid' : ''}`}
                      value={fAmount}
                      onChange={(e) => {
                        setFAmount(formatMoneyText(e.target.value));
                        setFFieldErrors((p) => ({ ...p, amount: '' }));
                      }}
                      placeholder="Ví dụ 500.000"
                    />
                    {fFieldErrors.amount && <span className="field-error">{fFieldErrors.amount}</span>}
                    {parseMoney(fAmount) > 0 && <div className="money-words">{moneyToWords(fAmount)}</div>}
                    <div className="money-chips">
                      {[100000, 500000, 1000000].map((step) => (
                        <button
                          key={step}
                          type="button"
                          className="money-chip"
                          onClick={() => {
                            setFAmount(formatMoneyText(parseMoney(fAmount) + step));
                            setFFieldErrors((p) => ({ ...p, amount: '' }));
                          }}
                        >
                          +{step === 1000000 ? '1 triệu' : `${step / 1000} nghìn`}
                        </button>
                      ))}
                      <button type="button" className="money-chip clear" onClick={() => setFAmount('')}>
                        Xóa số
                      </button>
                    </div>
                  </div>
                </div>
                <div className="field">
                  <label>Ngày ghi nhận *</label>
                  <DatePicker
                    className={fFieldErrors.date ? 'input-invalid' : ''}
                    value={fDate}
                    onChange={(val) => {
                      setFDate(val);
                      setFFieldErrors((p) => ({ ...p, date: '' }));
                    }}
                  />
                  {fFieldErrors.date && <span className="field-error">{fFieldErrors.date}</span>}
                </div>
                {modal.entryType !== 'ADVANCE' && (
                  <div className="field">
                    <label>Ảnh hóa đơn (tuỳ chọn)</label>
                    <label className="btn" style={{ justifyContent: 'flex-start', cursor: 'pointer' }}>
                      <Camera size={16} />
                      <span>{fReceiptUrl ? 'Đã chọn ảnh hóa đơn · Đổi ảnh' : 'Chọn ảnh hóa đơn'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const url = await uploadFile(file);
                            setFReceiptUrl(url);
                            notify('Đã tải ảnh hóa đơn.');
                          } catch (err) {
                            setFError(err instanceof Error ? err.message : 'Lỗi tải ảnh.');
                          }
                        }}
                      />
                    </label>
                  </div>
                )}
                {modal.entryType === 'OUTLAY' && (
                  <>
                    <div className="field">
                      <label>Trạng thái thanh toán</label>
                      <div className="status-toggle">
                        <button
                          type="button"
                          className="status-toggle-btn unpaid"
                          aria-pressed={fPaidState === 'unpaid'}
                          onClick={() => setFPaidState('unpaid')}
                        >
                          Chưa trả tiền
                        </button>
                        <button
                          type="button"
                          className="status-toggle-btn paid"
                          aria-pressed={fPaidState === 'paid'}
                          onClick={() => setFPaidState('paid')}
                        >
                          <Check size={15} /> Đã trả tiền
                        </button>
                      </div>
                    </div>
                    {fPaidState === 'paid' && (
                      <div className="field">
                        <label>Ngày trả tiền</label>
                        <DatePicker
                          value={fPaidDate}
                          onChange={setFPaidDate}
                        />
                      </div>
                    )}
                  </>
                )}
                <div className="field">
                  <label>Ghi chú (tuỳ chọn)</label>
                  <textarea rows={2} value={fNote} onChange={(e) => setFNote(e.target.value)} />
                </div>
                {fError && <p className="form-error">{fError}</p>}
              </div>
              <div className="dialog-foot">
                <button type="button" className="btn" onClick={() => setModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn primary">
                  Lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal?.type === 'quick-attendance' && activeProject && (
        <div className="modal-backdrop">
          <div className="modal-card wide">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (activeProject.startDate && fDate < activeProject.startDate) {
                  setFError(`Không thể chấm công trước ngày khởi công (${dateText(activeProject.startDate)}).`);
                  return;
                }
                const records = Object.entries(fQuickUnits)
                  .filter(([, v]) => v !== '')
                  .map(([workerId, units]) => ({ workerId, workDate: fDate, units: Number(units), note: '' }));
                if (!records.length) {
                  setFError('Chọn số công cho ít nhất một nhân công.');
                  return;
                }
                askConfirm(
                  'Xác nhận lưu chấm công?',
                  `Lưu chấm công ngày ${dateText(fDate)} cho ${records.length} nhân công?`,
                  async () => {
                    await api('/attendance/batch', {
                      method: 'POST',
                      body: JSON.stringify({ projectId: activeProject.id, records, replace: true }),
                    });
                    setModal(null);
                    setChosenDate(fDate);
                    await refreshSummary();
                    notify(`Đã lưu chấm công ngày ${dateText(fDate)}.`);
                  }
                );
              }}
            >
              <div className="dialog-head">
                <h2>Chấm công nhanh</h2>
              </div>
              <div className="dialog-body">
                <div className="quick-att-toolbar">
                  <div className="field">
                    <label>Ngày chấm công</label>
                    <DatePicker value={fDate} onChange={setFDate} required />
                  </div>
                  <div className="panel-actions">
                    <button
                      type="button"
                      className="btn compact"
                      onClick={() => {
                        const next: Record<string, number> = {};
                        projectWorkerList.forEach((w) => (next[w.id] = 1));
                        setFQuickUnits(next);
                      }}
                    >
                      Tất cả 1 công
                    </button>
                    <button type="button" className="btn compact" onClick={() => setFQuickUnits({})}>
                      Bỏ chọn hết
                    </button>
                  </div>
                </div>
                <div className="quick-att-list">
                  {projectWorkerList.map((w) => {
                    const val = fQuickUnits[w.id];
                    return (
                      <div key={w.id} className="quick-att-row">
                        <div className="worker-info">
                          <span className="avatar">
                            {w.avatarUrl ? <img src={w.avatarUrl} alt={w.name} /> : workerInitials(w.name)}
                          </span>
                          <div>
                            <strong>{w.name}</strong>
                            <small>{w.role || 'Nhân công'}</small>
                          </div>
                        </div>
                        <div className="unit-group">
                          {(
                            [
                              [1, '1 công', ''],
                              [0.5, 'Nửa công', 'half'],
                              [0, 'Nghỉ', 'off'],
                            ] as const
                          ).map(([u, label, cls]) => (
                            <button
                              key={u}
                              type="button"
                              className={`unit-btn ${cls}`}
                              aria-pressed={val === u}
                              onClick={() =>
                                setFQuickUnits((prev) => ({ ...prev, [w.id]: prev[w.id] === u ? '' : u }))
                              }
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {fError && <p className="form-error">{fError}</p>}
              </div>
              <div className="dialog-foot">
                <button type="button" className="btn" onClick={() => setModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn primary">
                  Lưu chấm công
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal?.type === 'multi-attendance' && activeProject && (
        <div className="modal-backdrop">
          <div className="modal-card wide">
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const errs: Record<string, string> = {};
                if (fMultiDates.size === 0) errs.dates = 'Không được bỏ trống';
                if (fMultiWorkers.size === 0) errs.workers = 'Không được bỏ trống';
                if (Object.keys(errs).length > 0) {
                  setFFieldErrors(errs);
                  return;
                }
                setFFieldErrors({});
                const dates = Array.from(fMultiDates).sort();
                if (activeProject.startDate && dates.some((d) => d < activeProject.startDate)) {
                  setFFieldErrors({
                    dates: `Không thể chấm công trước ngày khởi công (${dateText(activeProject.startDate)}).`,
                  });
                  return;
                }
                const workerIds = Array.from(fMultiWorkers);
                const records: { workerId: string; workDate: string; units: number; note: string }[] = [];
                for (const d of dates) {
                  for (const wId of workerIds) {
                    records.push({ workerId: wId, workDate: d, units: fMultiUnit, note: '' });
                  }
                }
                askConfirm(
                  'Xác nhận chấm công nhiều ngày?',
                  `Áp dụng ${fMultiUnit === 0 ? 'Nghỉ' : `${number(fMultiUnit)} công`} cho ${workerIds.length} nhân công trong ${dates.length} ngày (${records.length} bản ghi)?`,
                  async () => {
                    await api('/attendance/batch', {
                      method: 'POST',
                      body: JSON.stringify({ projectId: activeProject.id, records, replace: false }),
                    });
                    setModal(null);
                    setChosenDate(dates[dates.length - 1]);
                    setShownMonth(firstOfMonth(dates[dates.length - 1]));
                    await refreshSummary();
                    notify(`Đã lưu chấm công cho ${workerIds.length} người trong ${dates.length} ngày.`);
                  }
                );
              }}
            >
              <div className="dialog-head">
                <h2>Chấm công nhiều ngày</h2>
              </div>
              <div className="dialog-body">
                <div className="field">
                  <div className="settle-batch-top">
                    <label>1. Chọn các ngày chấm công * ({fMultiDates.size} ngày)</label>
                    <div className="month-controls">
                      <button
                        type="button"
                        className="btn icon-btn"
                        onClick={() => setFMultiMonth(monthOffset(fMultiMonth, -1))}
                      >
                        <ChevronLeft size={15} />
                      </button>
                      <span className="month-label">{monthText(fMultiMonth)}</span>
                      <button
                        type="button"
                        className="btn icon-btn"
                        onClick={() => setFMultiMonth(monthOffset(fMultiMonth, 1))}
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                  <div className="multi-day-grid">
                    {weekdays.map((d) => (
                      <span key={d} className="month-weekday">
                        {d}
                      </span>
                    ))}
                    {calendarDates(fMultiMonth).map((day) => {
                      const nextM = monthOffset(fMultiMonth, 1);
                      const outside = day < fMultiMonth || day >= nextM;
                      const selected = fMultiDates.has(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          className={`multi-day-cell ${outside ? 'outside' : ''}`}
                          aria-pressed={selected}
                          onClick={() => {
                            setFMultiDates((prev) => {
                              const next = new Set(prev);
                              if (next.has(day)) next.delete(day);
                              else next.add(day);
                              return next;
                            });
                            setFFieldErrors((p) => ({ ...p, dates: '' }));
                          }}
                        >
                          {Number(day.slice(8))}
                        </button>
                      );
                    })}
                  </div>
                  {fFieldErrors.dates && <span className="field-error">{fFieldErrors.dates}</span>}
                </div>

                <div className="field">
                  <label>2. Mức công áp dụng *</label>
                  <div className="unit-group">
                    {(
                      [
                        [1, 'Cả ngày (1 công)', ''],
                        [0.5, 'Nửa ngày (0.5 công)', 'half'],
                        [0, 'Nghỉ (0 công)', 'off'],
                      ] as const
                    ).map(([u, label, cls]) => (
                      <button
                        key={u}
                        type="button"
                        className={`unit-btn ${cls}`}
                        aria-pressed={fMultiUnit === u}
                        onClick={() => setFMultiUnit(u)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field">
                  <div className="settle-batch-top">
                    <label>3. Chọn nhân công * ({fMultiWorkers.size}/{projectWorkerList.length})</label>
                    <div className="panel-actions">
                      <button
                        type="button"
                        className="btn compact"
                        onClick={() => {
                          setFMultiWorkers(new Set(projectWorkerList.map((w) => w.id)));
                          setFFieldErrors((p) => ({ ...p, workers: '' }));
                        }}
                      >
                        Chọn tất cả
                      </button>
                      <button
                        type="button"
                        className="btn compact"
                        onClick={() => setFMultiWorkers(new Set())}
                      >
                        Bỏ chọn
                      </button>
                    </div>
                  </div>
                  <div className="quick-att-list">
                    {projectWorkerList.map((w) => {
                      const checked = fMultiWorkers.has(w.id);
                      return (
                        <label key={w.id} className="quick-att-row" style={{ cursor: 'pointer' }}>
                          <div className="worker-info">
                            <input
                              type="checkbox"
                              checked={checked}
                              style={{ width: 18, minHeight: 18, margin: 0, accentColor: 'var(--green)' }}
                              onChange={(e) => {
                                setFMultiWorkers((prev) => {
                                  const next = new Set(prev);
                                  if (e.target.checked) next.add(w.id);
                                  else next.delete(w.id);
                                  return next;
                                });
                                setFFieldErrors((p) => ({ ...p, workers: '' }));
                              }}
                            />
                            <span className="avatar">
                              {w.avatarUrl ? <img src={w.avatarUrl} alt={w.name} /> : workerInitials(w.name)}
                            </span>
                            <div>
                              <strong>{w.name}</strong>
                              <small>{w.role || 'Nhân công'}</small>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                  {fFieldErrors.workers && <span className="field-error">{fFieldErrors.workers}</span>}
                </div>
              </div>
              <div className="dialog-foot">
                <button type="button" className="btn" onClick={() => setModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn primary">
                  Lưu chấm công nhiều ngày
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal?.type === 'settlement' && activeProject && (
        <div className="modal-backdrop">
          <div className="modal-card wide">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setFError('');
                if (settleStep === 'rates') {
                  const missing = settleRows.find((r) => r.units > 0 && !(settleRates[r.worker.id] > 0));
                  if (missing) {
                    setFError(`Vui lòng nhập lương 1 công cho ${missing.worker.name}.`);
                    return;
                  }
                  setSettleStep('summary');
                  return;
                }
                askConfirm(
                  'Xác nhận lưu quyết toán?',
                  `Lưu bảng quyết toán cho dự án ${activeProject.name}?`,
                  async () => {
                    await api(`/projects/${activeProject.id}/settlement`, {
                      method: 'POST',
                      body: JSON.stringify({
                        rates: settleRows.map((r) => ({
                          workerId: r.worker.id,
                          dailyRate: settleRates[r.worker.id] ?? 0,
                        })),
                        markSettled: settleMark,
                      }),
                    });
                    setModal(null);
                    await refreshBase(true);
                    await refreshSummary();
                    notify('Đã lưu quyết toán dự án.');
                  }
                );
              }}
            >
              <div className="dialog-head">
                <h2>Quyết toán · {activeProject.name}</h2>
              </div>
              <div className="dialog-body">
                {settleStep === 'rates' ? (
                  <>
                    <div className="settle-batch-bar">
                      <div className="settle-batch-top">
                        <strong>Điền nhanh cho nhiều người</strong>
                        <button
                          type="button"
                          className="btn text-btn compact"
                          onClick={() =>
                            setSettleSelected(
                              settleSelected.size === settleRows.length
                                ? new Set()
                                : new Set(settleRows.map((r) => r.worker.id))
                            )
                          }
                        >
                          {settleSelected.size === settleRows.length ? 'Bỏ chọn hết' : 'Chọn tất cả'}
                        </button>
                      </div>
                      <div className="settle-batch-inputs">
                        <input
                          value={settleBatchRate}
                          onChange={(e) => setSettleBatchRate(formatMoneyText(e.target.value))}
                          placeholder="Nhập mức lương 1 công (VD: 400.000)"
                        />
                        <button
                          type="button"
                          className="btn primary compact"
                          onClick={() => {
                            const val = parseMoney(settleBatchRate);
                            if (!settleSelected.size || !val) {
                              setFError('Chọn nhân công và nhập mức lương lớn hơn 0.');
                              return;
                            }
                            setFError('');
                            setSettleRates((prev) => {
                              const next = { ...prev };
                              settleSelected.forEach((id) => (next[id] = val));
                              return next;
                            });
                          }}
                        >
                          Áp dụng ({settleSelected.size})
                        </button>
                      </div>
                    </div>
                    <div className="settle-list">
                      {settleRows.map((r) => (
                        <div key={r.worker.id} className="settle-input-row">
                          <label className="settle-pick">
                            <input
                              type="checkbox"
                              checked={settleSelected.has(r.worker.id)}
                              onChange={(e) => {
                                const next = new Set(settleSelected);
                                if (e.target.checked) next.add(r.worker.id);
                                else next.delete(r.worker.id);
                                setSettleSelected(next);
                              }}
                            />
                            <div className="worker-info">
                              <span className="avatar">{workerInitials(r.worker.name)}</span>
                              <div>
                                <strong>{r.worker.name}</strong>
                                <small>{r.worker.role || 'Nhân công'}</small>
                              </div>
                            </div>
                          </label>
                          <div className="settle-rate-field">
                            <label>{number(r.units)} công · Lương/công</label>
                            <input
                              value={formatMoneyText(settleRates[r.worker.id] ?? 0)}
                              onChange={(e) =>
                                setSettleRates((prev) => ({
                                  ...prev,
                                  [r.worker.id]: parseMoney(e.target.value),
                                }))
                              }
                              placeholder="Nhập lương"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  (() => {
                    let sumWage = 0;
                    let sumOutlay = 0;
                    let sumAdv = 0;
                    let sumNet = 0;
                    const calcRows = settleRows.map((r) => {
                      const rate = settleRates[r.worker.id] ?? 0;
                      const wage = Math.round(r.units * rate);
                      const net = wage + r.unpaidOutlays - r.advances;
                      sumWage += wage;
                      sumOutlay += r.unpaidOutlays;
                      sumAdv += r.advances;
                      sumNet += net;
                      return { ...r, rate, wage, net };
                    });
                    return (
                      <>
                        <div className="settle-step-bar">
                          <span className="worker-proj-section-title">1. Bảng lương từng nhân công</span>
                          <button
                            type="button"
                            className="btn compact"
                            onClick={() => setSettleStep('rates')}
                          >
                            ← Sửa lại đơn giá
                          </button>
                        </div>
                        <div className="settle-list">
                          {calcRows.map((r) => (
                            <div key={r.worker.id} className="settle-row">
                              <div className="settle-row-top">
                                <strong>{r.worker.name}</strong>
                                <span className="pill">
                                  {number(r.units)} công × {money(r.rate)}
                                </span>
                              </div>
                              <div className="settle-calc-grid">
                                <div>
                                  <span>Tiền công</span>
                                  <strong>{money(r.wage)}</strong>
                                </div>
                                <div>
                                  <span>+ Chi hộ chờ trả</span>
                                  <strong>{money(r.unpaidOutlays)}</strong>
                                </div>
                                <div>
                                  <span>− Tiền đã ứng</span>
                                  <strong>{money(r.advances)}</strong>
                                </div>
                                <div>
                                  <span>= Thực lãnh</span>
                                  <strong className={r.net < 0 ? 'settle-net-neg' : 'settle-net-pos'}>
                                    {r.net < 0 ? `Thu lại ${money(Math.abs(r.net))}` : money(r.net)}
                                  </strong>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="worker-proj-section-title">2. Tổng thống kê dự án</div>
                        <div className="settlement-summary">
                          <div className="settle-box">
                            <small>Tổng lương công</small>
                            <strong>{money(sumWage)}</strong>
                          </div>
                          <div className="settle-box">
                            <small>Cộng chi hộ (+)</small>
                            <strong>{money(sumOutlay)}</strong>
                          </div>
                          <div className="settle-box">
                            <small>Trừ ứng (−)</small>
                            <strong>{money(sumAdv)}</strong>
                          </div>
                          <div className="settle-box highlight">
                            <small>Thực trả đội thợ</small>
                            <strong>
                              {sumNet < 0 ? `Thu lại ${money(Math.abs(sumNet))}` : money(sumNet)}
                            </strong>
                          </div>
                        </div>
                        <label className="check-line">
                          <input
                            type="checkbox"
                            checked={settleMark}
                            onChange={(e) => setSettleMark(e.target.checked)}
                          />
                          Đánh dấu dự án đã chốt quyết toán
                        </label>
                      </>
                    );
                  })()
                )}
                {fError && <p className="form-error">{fError}</p>}
              </div>
              <div className="dialog-foot">
                <button type="button" className="btn" onClick={() => setModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn primary">
                  {settleStep === 'rates' ? 'Tính bảng lương →' : 'Lưu quyết toán'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal?.type === 'payroll' && activeProject && (
        <div className="modal-backdrop">
          <div className="modal-card wide">
            <div className="dialog-head">
              <h2>Bảng trả lương · {activeProject.name}</h2>
            </div>
            <div className="dialog-body">
              <div className="payroll-list">
                {settleRows.map((r) => (
                  <div key={r.worker.id} className={`payroll-row ${r.salaryPaid ? 'paid' : ''}`}>
                    <div>
                      <strong>{r.worker.name}</strong>
                      <div className="payroll-sub">
                        {number(r.units)} công × {money(r.dailyRate)}
                      </div>
                    </div>
                    <div className="payroll-right">
                      <span className={`payroll-amount ${r.net < 0 ? 'negative' : ''}`}>
                        {r.net < 0 ? `Thu lại ${money(Math.abs(r.net))}` : money(r.net)}
                      </span>
                      <button
                        type="button"
                        className={`btn compact ${r.salaryPaid ? 'primary' : ''}`}
                        onClick={() =>
                          askConfirm(
                            r.salaryPaid ? 'Chuyển về chưa trả lương?' : 'Xác nhận đã trả lương?',
                            `Cập nhật trạng thái trả lương cho ${r.worker.name}?`,
                            async () => {
                              await api(`/projects/${activeProject.id}/payroll/${r.worker.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ salaryPaid: !r.salaryPaid }),
                              });
                              await openPayroll();
                              notify('Đã cập nhật trạng thái trả lương.');
                            }
                          )
                        }
                      >
                        {r.salaryPaid ? 'Đã trả lương' : 'Đánh dấu đã trả'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="dialog-foot">
              <button type="button" className="btn" onClick={() => setModal(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {modal?.type === 'worker-detail' && workerDetail && (
        <div className="modal-backdrop">
          <div className="modal-card wide">
            <div className="dialog-head">
              <h2>Chi tiết công · {workerDetail.worker.name}</h2>
            </div>
            <div className="dialog-body">
              <div className="worker-detail-top">
                <div className="worker-info">
                  <span className="avatar">
                    {workerDetail.worker.avatarUrl ? (
                      <img src={workerDetail.worker.avatarUrl} alt={workerDetail.worker.name} />
                    ) : (
                      workerInitials(workerDetail.worker.name)
                    )}
                  </span>
                  <div>
                    <strong>{workerDetail.worker.name}</strong>
                    <small>
                      {[workerDetail.worker.role || 'Nhân công', workerDetail.worker.phone].filter(Boolean).join(' · ')}
                    </small>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn compact"
                  onClick={() => openWorkerModal(workerDetail.worker)}
                >
                  <Edit3 size={14} /> Sửa
                </button>
              </div>

              {(['active', 'settled'] as const).map((group) => {
                const list = workerDetail.projects.filter((p) => (group === 'settled' ? p.settled : !p.settled));
                return (
                  <div key={group} className="worker-proj-section">
                    <div className="worker-proj-section-title">
                      {group === 'active'
                        ? `Dự án đang theo (${list.length})`
                        : `Dự án đã quyết toán (${list.length})`}
                    </div>
                    {list.length ? (
                      list.map((p) => (
                        <div
                          key={p.id}
                          style={{
                            border: '1px solid var(--line)',
                            borderRadius: 11,
                            padding: '10px 12px',
                            marginBottom: 8,
                            background: wdProjectId === p.id ? '#f2f9f4' : '#fff',
                          }}
                        >
                          <div
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, cursor: 'pointer' }}
                            onClick={() => setWdProjectId(p.id)}
                          >
                            <div>
                              <strong>{p.name}</strong>
                              {p.settled && <small style={{ display: 'block', color: 'var(--muted)' }}>Quyết toán: {dateText(p.settledAt)}</small>}
                            </div>
                            <strong>{number(p.units)} công</strong>
                          </div>
                          {!p.settled && (
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 }}>
                              <input
                                inputMode="numeric"
                                placeholder="Tiền công / ngày (đ)"
                                value={wdRateEdits[p.id] ?? ''}
                                onChange={(e) =>
                                  setWdRateEdits((prev) => ({ ...prev, [p.id]: formatMoneyText(e.target.value) }))
                                }
                                style={{ minHeight: 36, fontSize: 13, flex: 1 }}
                              />
                              <button
                                type="button"
                                className="btn primary compact"
                                onClick={async () => {
                                  const rate = parseMoney(wdRateEdits[p.id]);
                                  try {
                                    await api(`/projects/${p.id}/workers/${workerDetail.worker.id}/rate`, {
                                      method: 'PATCH',
                                      body: JSON.stringify({ dailyRate: rate }),
                                    });
                                    notify(`Đã lưu mức công ${money(rate)}/ngày cho ${workerDetail.worker.name}.`);
                                    if (activeProjectId === p.id) await refreshSummary(p.id);
                                  } catch (err) {
                                    notify(err instanceof Error ? err.message : 'Lỗi cập nhật tiền công.');
                                  }
                                }}
                              >
                                Lưu giá
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="form-note">Không có dự án.</p>
                    )}
                  </div>
                );
              })}

              <div className="field">
                <label>Chọn dự án để xem lịch công</label>
                <select value={wdProjectId} onChange={(e) => setWdProjectId(e.target.value)}>
                  <option value="">-- Chọn dự án để xem --</option>
                  {workerDetail.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {wdProjectId ? (
                (() => {
                  const pShifts = workerDetail.shifts
                    .filter((s) => s.projectId === wdProjectId)
                    .sort((a, b) => a.workDate.localeCompare(b.workDate));
                  const months = [...new Set(pShifts.map((s) => firstOfMonth(s.workDate)))].sort();
                  const wdNext = monthOffset(wdMonth, 1);
                  const monthU = pShifts
                    .filter((s) => s.workDate >= wdMonth && s.workDate < wdNext)
                    .reduce((a, s) => a + s.units, 0);
                  return (
                    <>
                      <div className="wd-range-note">
                        {months.length
                          ? months.length === 1
                            ? `Có công trong ${monthText(months[0])}`
                            : `Có công từ ${monthText(months[0])} đến ${monthText(months[months.length - 1])} (${months.length} tháng)`
                          : 'Chưa có công trong dự án này.'}
                      </div>
                      <div className="worker-detail-head">
                        <strong>
                          {monthText(wdMonth)} · {number(monthU)} công
                        </strong>
                        <div className="month-controls">
                          <button
                            type="button"
                            className="btn icon-btn"
                            onClick={() => setWdMonth(monthOffset(wdMonth, -1))}
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <span className="month-label">{monthText(wdMonth)}</span>
                          <button
                            type="button"
                            className="btn icon-btn"
                            onClick={() => setWdMonth(monthOffset(wdMonth, 1))}
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      </div>
                      <div className="wd-mini-grid">
                        {weekdays.map((d) => (
                          <span key={d} className="month-weekday">
                            {d}
                          </span>
                        ))}
                        {calendarDates(wdMonth).map((day) => {
                          const ds = pShifts.filter((s) => s.workDate === day);
                          const u = ds.reduce((a, s) => a + s.units, 0);
                          const outside = day < wdMonth || day >= wdNext;
                          return (
                            <div
                              key={day}
                              className={`wd-mini-cell ${outside ? 'outside' : ''} ${
                                ds.length && !outside ? 'has-work' : ''
                              }`}
                            >
                              <span>{Number(day.slice(8))}</span>
                              {ds.length > 0 && (
                                <span className="day-load">{u ? `${number(u)} c` : 'Nghỉ'}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  );
                })()
              ) : (
                <div className="empty">Chưa chọn dự án. Hãy chọn một dự án ở trên để xem lịch công.</div>
              )}
            </div>
            <div className="dialog-foot">
              <button type="button" className="btn" onClick={() => setModal(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {modal?.type === 'receipt' && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="dialog-head">
              <h2>Ảnh hóa đơn · {modal.title}</h2>
            </div>
            <div className="dialog-body">
              <img className="receipt-full" src={modal.url} alt="Ảnh hóa đơn" />
            </div>
            <div className="dialog-foot">
              <button type="button" className="btn" onClick={() => setModal(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmCfg.open}
        title={confirmCfg.title}
        message={confirmCfg.message}
        confirmLabel={confirmCfg.confirmLabel}
        danger={confirmCfg.danger}
        onCancel={() => setConfirmCfg((prev) => ({ ...prev, open: false }))}
        onConfirm={confirmCfg.onConfirm}
      />
    </>
  );
};
