import React, { useEffect, useState } from 'react';
import {
  Building2,
  Camera,
  Folder,
  LayoutGrid,
  LogOut,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  Edit3,
  Users,
  Calendar,
  KeyRound,
  Copy,
} from 'lucide-react';
import { api, uploadFile } from '../lib/api';
import { AuthUser, ContractorSummary, ExpenseCategory, Worker } from '../types';
import {
  dateText,
  formatMoneyText,
  moneyToWords,
  parseMoney,
  projectStatus,
  todayVN,
  workerInitials,
} from '../lib/format';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface AdminProjectItem {
  id: string;
  name: string;
  place: string;
  startDate: string;
  endDate: string;
  settled: boolean;
  settledAt: string;
  workerCount?: number;
}

interface AdminPortalProps {
  user: AuthUser;
  onLogout: () => void;
  notify: (msg: string) => void;
}

type AdminTab = 'overview' | 'contractors' | 'detail' | 'staff';

export const AdminPortal: React.FC<AdminPortalProps> = ({ user, onLogout, notify }) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<{
    stats: {
      totalContractors: number;
      activeContractors: number;
      totalProjects: number;
      settledProjects: number;
      totalWorkers: number;
      totalAdmins: number;
    };
    contractors: ContractorSummary[];
  } | null>(null);
  const [contractors, setContractors] = useState<ContractorSummary[]>([]);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [detailTab, setDetailTab] = useState<'categories' | 'projects' | 'workers'>('categories');
  const [detail, setDetail] = useState<{
    contractor: { id: string; username: string; name: string; phone: string; active: boolean };
    categories: ExpenseCategory[];
    projects: AdminProjectItem[];
    workers: Worker[];
  } | null>(null);
  const [staff, setStaff] = useState<{ id: string; username: string; name: string; phone: string }[]>([]);

  // Modal state
  const [modalMode, setModalMode] = useState<
    | null
    | 'new-contractor'
    | 'edit-contractor'
    | 'reset-contractor'
    | 'new-category'
    | 'new-project'
    | 'new-worker'
    | 'new-admin'
  >(null);
  const [editingContractor, setEditingContractor] = useState<ContractorSummary | null>(null);
  const [reissuedInfo, setReissuedInfo] = useState<{ name: string; username: string; password: string } | null>(null);
  const [formName, setFormName] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('1234');
  const [formPhone, setFormPhone] = useState('');
  const [formCategories, setFormCategories] = useState('Vật tư, Vận chuyển, Thiết bị, Nhân công, Khác');
  const [formPlace, setFormPlace] = useState('');
  const [formBudget, setFormBudget] = useState('');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formProjectId, setFormProjectId] = useState('');
  const [formAvatarUrl, setFormAvatarUrl] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [formError, setFormError] = useState('');

  // Confirm state
  const [confirmCfg, setConfirmCfg] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => Promise<void>;
  }>({ open: false, title: '', message: '', confirmLabel: 'Xác nhận', onConfirm: async () => {} });

  async function loadOverview() {
    const data = await api<NonNullable<typeof overview>>('/admin/overview');
    setOverview(data);
  }

  async function loadContractors(q = search) {
    const data = await api<ContractorSummary[]>(`/admin/contractors?q=${encodeURIComponent(q)}`);
    setContractors(data);
  }

  async function loadDetail(id: string) {
    const data = await api<NonNullable<typeof detail>>(`/admin/contractors/${id}/detail`);
    setDetail(data);
  }

  async function loadStaff() {
    const data = await api<typeof staff>('/admin/staff');
    setStaff(data);
  }

  useEffect(() => {
    document.body.classList.add('is-admin');
    return () => document.body.classList.remove('is-admin');
  }, []);

  useEffect(() => {
    if (tab === 'overview') loadOverview().catch((e) => notify(e.message));
    if (tab === 'contractors') loadContractors().catch((e) => notify(e.message));
    if (tab === 'detail' && selectedId) loadDetail(selectedId).catch((e) => notify(e.message));
    if (tab === 'staff') loadStaff().catch((e) => notify(e.message));
  }, [tab, selectedId]);

  function openNewContractor() {
    setEditingContractor(null);
    setFormName('');
    setFormUsername('');
    setFormPassword('1234');
    setFormPhone('');
    setFormCategories('Vật tư, Vận chuyển, Thiết bị, Nhân công, Khác');
    setFormError('');
    setModalMode('new-contractor');
  }

  function openEditContractor(c: ContractorSummary) {
    setEditingContractor(c);
    setFormName(c.name);
    setFormUsername(c.username);
    setFormPassword('');
    setFormPhone(c.phone);
    setFormError('');
    setModalMode('edit-contractor');
  }

  function generateRandomPassword(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let out = '';
    for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function openResetContractor(c: { id: string; username: string; name: string; phone: string; active: boolean }) {
    setEditingContractor({
      ...c,
      projectCount: 0,
      workerCount: 0,
      categoryCount: 0,
    });
    setFormName(c.name);
    setFormUsername(c.username);
    setFormPassword(generateRandomPassword());
    setFormError('');
    setModalMode('reset-contractor');
  }

  function askSave(title: string, message: string, fn: () => Promise<void>, danger = false, label = 'Đồng ý lưu') {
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

  function handleModalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (modalMode === 'new-contractor') {
      const cats = formCategories
        .split(/[,\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (!formName.trim() || !formUsername.trim() || !formPassword.trim() || !formPhone.trim() || !cats.length) {
        setFormError('Vui lòng nhập đầy đủ thông tin và ít nhất 1 danh mục chi.');
        return;
      }
      askSave('Xác nhận cấp tài khoản?', `Cấp tài khoản chủ thầu cho ${formName.trim()} với ${cats.length} danh mục chi riêng?`, async () => {
        await api('/admin/contractors', {
          method: 'POST',
          body: JSON.stringify({
            name: formName.trim(),
            username: formUsername.trim(),
            password: formPassword,
            phone: formPhone.trim(),
            categories: cats,
          }),
        });
        setModalMode(null);
        notify(`Đã cấp tài khoản cho ${formName.trim()}.`);
        if (tab === 'overview') await loadOverview();
        else await loadContractors();
      });
    } else if (modalMode === 'edit-contractor' && editingContractor) {
      askSave('Xác nhận cập nhật?', `Lưu thay đổi cho tài khoản ${formName.trim()}?`, async () => {
        await api(`/admin/contractors/${editingContractor.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: formName.trim(),
            username: formUsername.trim(),
            phone: formPhone.trim(),
            ...(formPassword ? { password: formPassword } : {}),
          }),
        });
        setModalMode(null);
        notify('Đã cập nhật tài khoản chủ thầu.');
        if (tab === 'overview') await loadOverview();
        if (tab === 'contractors') await loadContractors();
        if (tab === 'detail' && selectedId) await loadDetail(selectedId);
      });
    } else if (modalMode === 'reset-contractor' && editingContractor) {
      if (!formUsername.trim() || formPassword.length < 4) {
        setFormError('Nhập tên đăng nhập và mật khẩu mới (tối thiểu 4 ký tự).');
        return;
      }
      const nextUser = formUsername.trim();
      const nextPass = formPassword;
      const targetName = editingContractor.name;
      askSave(
        'Xác nhận cấp lại tài khoản?',
        `Cấp lại mật khẩu mới (và mở khóa nếu đang bị khóa) cho chủ thầu ${targetName}?`,
        async () => {
          await api(`/admin/contractors/${editingContractor.id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              username: nextUser,
              password: nextPass,
              active: true,
            }),
          });
          setModalMode(null);
          setReissuedInfo({ name: targetName, username: nextUser, password: nextPass });
          notify(`Đã cấp lại tài khoản cho ${targetName}.`);
          if (tab === 'overview') await loadOverview();
          if (tab === 'contractors') await loadContractors();
          if (tab === 'detail' && selectedId) await loadDetail(selectedId);
        }
      );
    } else if (modalMode === 'new-category' && selectedId) {
      if (!formName.trim()) {
        setFormError('Nhập tên danh mục.');
        return;
      }
      askSave('Xác nhận thêm danh mục?', `Thêm danh mục "${formName.trim()}" cho chủ thầu này?`, async () => {
        await api(`/admin/contractors/${selectedId}/categories`, {
          method: 'POST',
          body: JSON.stringify({ name: formName.trim() }),
        });
        setModalMode(null);
        notify('Đã thêm danh mục chi.');
        await loadDetail(selectedId);
      });
    } else if (modalMode === 'new-project' && selectedId) {
      if (!formName.trim()) {
        setFormError('Nhập tên dự án.');
        return;
      }
      askSave('Xác nhận tạo dự án hộ?', `Tạo dự án "${formName.trim()}" cho chủ thầu ${detail?.contractor.name ?? ''}?`, async () => {
        await api(`/admin/contractors/${selectedId}/projects`, {
          method: 'POST',
          body: JSON.stringify({
            name: formName.trim(),
            place: formPlace.trim(),
            budget: parseMoney(formBudget),
            startDate: formStartDate,
            endDate: formEndDate,
          }),
        });
        setModalMode(null);
        notify('Đã tạo dự án hộ chủ thầu.');
        await loadDetail(selectedId);
      });
    } else if (modalMode === 'new-worker' && selectedId) {
      if (!formName.trim()) {
        setFormError('Nhập họ và tên nhân công.');
        return;
      }
      askSave('Xác nhận tạo nhân công hộ?', `Tạo hồ sơ nhân công "${formName.trim()}" cho chủ thầu ${detail?.contractor.name ?? ''}?`, async () => {
        await api(`/admin/contractors/${selectedId}/workers`, {
          method: 'POST',
          body: JSON.stringify({
            name: formName.trim(),
            role: formRole.trim(),
            phone: formPhone.trim(),
            avatarUrl: formAvatarUrl,
            ...(formProjectId ? { projectId: formProjectId } : {}),
          }),
        });
        setModalMode(null);
        notify('Đã tạo hồ sơ nhân công hộ chủ thầu.');
        await loadDetail(selectedId);
      });
    } else if (modalMode === 'new-admin') {
      if (!formName.trim() || !formUsername.trim() || !formPassword.trim()) {
        setFormError('Nhập đủ họ tên, tên đăng nhập và mật khẩu.');
        return;
      }
      askSave('Xác nhận thêm Admin?', `Tạo tài khoản Quản trị viên cho ${formName.trim()}?`, async () => {
        await api('/admin/staff', {
          method: 'POST',
          body: JSON.stringify({
            name: formName.trim(),
            username: formUsername.trim(),
            password: formPassword,
            phone: formPhone.trim(),
          }),
        });
        setModalMode(null);
        notify('Đã thêm Quản trị viên.');
        await loadStaff();
      });
    }
  }

  function renderContractorRow(c: ContractorSummary) {
    return (
      <div key={c.id} className="contractor-card">
        <div className="contractor-main">
          <span className="avatar">{workerInitials(c.name)}</span>
          <div className="contractor-info">
            <strong>
              {c.name}{' '}
              <span className={`status-dot ${c.active ? 'active' : 'locked'}`}>
                {c.active ? 'Hoạt động' : 'Đã khóa'}
              </span>
            </strong>
            <small>
              TK: {c.username}
              {c.phone ? ` · ${c.phone}` : ''} · {c.projectCount} dự án · {c.workerCount} thợ ·{' '}
              {c.categoryCount} danh mục
            </small>
          </div>
        </div>
        <div className="contractor-actions">
          <button
            type="button"
            className="btn primary compact"
            onClick={() => {
              setSelectedId(c.id);
              setDetailTab('categories');
              setTab('detail');
            }}
          >
            Quản lý
          </button>
          <button type="button" className="btn compact" onClick={() => openEditContractor(c)}>
            <Edit3 size={14} /> Sửa
          </button>
          <button type="button" className="btn compact" onClick={() => openResetContractor(c)}>
            <KeyRound size={14} /> Cấp lại TK
          </button>
          <button
            type="button"
            className="btn compact"
            onClick={() =>
              askSave(
                c.active ? 'Khóa tài khoản?' : 'Mở khóa tài khoản?',
                c.active
                  ? `${c.name} sẽ không thể đăng nhập cho đến khi được mở khóa.`
                  : `Cho phép ${c.name} đăng nhập lại vào hệ thống?`,
                async () => {
                  await api(`/admin/contractors/${c.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ active: !c.active }),
                  });
                  notify(c.active ? `Đã khóa ${c.name}.` : `Đã mở khóa ${c.name}.`);
                  if (tab === 'overview') await loadOverview();
                  else await loadContractors();
                },
                c.active,
                c.active ? 'Khóa' : 'Mở khóa'
              )
            }
          >
            {c.active ? 'Khóa' : 'Mở'}
          </button>
        </div>
      </div>
    );
  }

  const navItems: [AdminTab, string, React.ReactNode][] = [
    ['overview', 'Tổng quan', <LayoutGrid size={18} />],
    ['contractors', 'Chủ thầu', <Users size={18} />],
    ['staff', 'Quản trị viên', <ShieldCheck size={18} />],
  ];

  return (
    <>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Building2 size={22} />
          </span>
          <div>
            <strong>Công Trình</strong>
            <small>Web Admin</small>
          </div>
        </div>
        <span className="side-label">WEB QUẢN TRỊ ADMIN</span>
        <nav className="side-nav">
          {navItems.map(([key, label, sym]) => (
            <button
              key={key}
              type="button"
              aria-current={tab === key || (key === 'contractors' && tab === 'detail') ? 'page' : undefined}
              onClick={() => setTab(key)}
            >
              {sym}
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="side-footer">
          <div className="side-user">
            <span className="avatar">
              <ShieldCheck size={18} />
            </span>
            <div>
              <strong>{user.name}</strong>
              <small>Quản trị hệ thống</small>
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
            <ShieldCheck size={16} />
            <span>Web Admin</span>
            <span className="divider">/</span>
            <strong>
              {tab === 'detail'
                ? 'Chi tiết chủ thầu'
                : navItems.find(([k]) => k === tab)?.[1] ?? ''}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="role-badge admin">Admin</span>
            <div className="today">
              <Calendar size={14} /> {dateText(todayVN())}
            </div>
            <button type="button" className="btn topbar-logout" onClick={onLogout}>
              <LogOut size={14} /> Thoát
            </button>
          </div>
        </header>

        <main>
          {tab === 'overview' && overview && (
            <>
              <div className="page-head">
                <div>
                  <h1>Tổng quan hệ thống</h1>
                </div>
                <button type="button" className="btn primary" onClick={openNewContractor}>
                  <Plus size={16} /> Cấp tài khoản chủ thầu
                </button>
              </div>
              <section className="grid metrics">
                <article className="metric">
                  <div className="metric-top">
                    <span className="metric-icon blue">
                      <Users size={17} />
                    </span>
                    Chủ thầu
                  </div>
                  <strong>{overview.stats.totalContractors}</strong>
                  <small>{overview.stats.activeContractors} đang hoạt động</small>
                </article>
                <article className="metric">
                  <div className="metric-top">
                    <span className="metric-icon mint">
                      <Folder size={17} />
                    </span>
                    Tổng dự án
                  </div>
                  <strong>{overview.stats.totalProjects}</strong>
                  <small>
                    {overview.stats.totalProjects - overview.stats.settledProjects} đang thi công ·{' '}
                    {overview.stats.settledProjects} quyết toán
                  </small>
                </article>
                <article className="metric">
                  <div className="metric-top">
                    <span className="metric-icon amber">
                      <Users size={17} />
                    </span>
                    Tổng nhân công
                  </div>
                  <strong>{overview.stats.totalWorkers} người</strong>
                  <small>Toàn bộ các chủ thầu</small>
                </article>
                <article className="metric">
                  <div className="metric-top">
                    <span className="metric-icon blue">
                      <ShieldCheck size={17} />
                    </span>
                    Quản trị viên
                  </div>
                  <strong>{overview.stats.totalAdmins}</strong>
                  <small>Đang quản trị hệ thống</small>
                </article>
              </section>
              <section className="panel">
                <div className="panel-head">
                  <div className="panel-title">
                    <span className="panel-icon">
                      <Users size={17} />
                    </span>
                    <div>
                      <h2>Danh sách chủ thầu</h2>
                      <p>{overview.contractors.length} chủ thầu độc lập</p>
                    </div>
                  </div>
                </div>
                {overview.contractors.map(renderContractorRow)}
              </section>
            </>
          )}

          {tab === 'contractors' && (
            <>
              <div className="page-head">
                <div>
                  <h1>Quản lý Chủ thầu</h1>
                </div>
                <button type="button" className="btn primary" onClick={openNewContractor}>
                  <Plus size={16} /> Cấp tài khoản chủ thầu
                </button>
              </div>
              <div style={{ marginBottom: 14 }}>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    loadContractors(e.target.value).catch(() => {});
                  }}
                  placeholder="Tìm chủ thầu theo tên, tên đăng nhập hoặc SĐT..."
                />
              </div>
              <section className="panel">
                {contractors.length ? (
                  contractors.map(renderContractorRow)
                ) : (
                  <div className="empty">Không tìm thấy chủ thầu phù hợp.</div>
                )}
              </section>
            </>
          )}

          {tab === 'detail' && detail && (
            <>
              <div className="back-bar">
                <button type="button" className="btn compact" onClick={() => setTab('contractors')}>
                  ← Danh sách chủ thầu
                </button>
              </div>
              <section className="admin-hero">
                <div>
                  <span className={`status-dot ${detail.contractor.active ? 'active' : 'locked'}`}>
                    {detail.contractor.active ? 'Đang hoạt động' : 'Đã khóa'}
                  </span>
                  <h2>{detail.contractor.name}</h2>
                  <small>
                    TK: {detail.contractor.username}
                    {detail.contractor.phone ? ` · SĐT: ${detail.contractor.phone}` : ''}
                  </small>
                  <div className="admin-stat-pills">
                    <span className="admin-stat-pill">{detail.projects.length} dự án</span>
                    <span className="admin-stat-pill">{detail.workers.length} nhân công</span>
                    <span className="admin-stat-pill">{detail.categories.length} danh mục chi riêng</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn compact"
                  onClick={() => openResetContractor(detail.contractor)}
                >
                  <KeyRound size={15} /> Cấp lại tài khoản
                </button>
              </section>
              <section className="panel">
                <div className="panel-head">
                  <div className="panel-title">
                    <span className="panel-icon">
                      <ShieldCheck size={17} />
                    </span>
                    <div>
                      <h2>Dữ liệu riêng của chủ thầu</h2>
                    </div>
                  </div>
                  {detailTab === 'categories' && (
                    <button
                      type="button"
                      className="btn primary compact"
                      onClick={() => {
                        setFormName('');
                        setFormError('');
                        setModalMode('new-category');
                      }}
                    >
                      <Plus size={15} /> Thêm danh mục
                    </button>
                  )}
                  {detailTab === 'projects' && (
                    <button
                      type="button"
                      className="btn primary compact"
                      onClick={() => {
                        setFormName('');
                        setFormPlace('');
                        setFormBudget('');
                        setFormStartDate(todayVN());
                        setFormEndDate('');
                        setFormError('');
                        setModalMode('new-project');
                      }}
                    >
                      <Plus size={15} /> Tạo dự án hộ
                    </button>
                  )}
                  {detailTab === 'workers' && (
                    <button
                      type="button"
                      className="btn primary compact"
                      onClick={() => {
                        setFormName('');
                        setFormRole('');
                        setFormPhone('');
                        setFormProjectId('');
                        setFormAvatarUrl('');
                        setFormError('');
                        setModalMode('new-worker');
                      }}
                    >
                      <Plus size={15} /> Tạo nhân công hộ
                    </button>
                  )}
                </div>
                <div
                  className="fin-filter-bar"
                  style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
                >
                  <button
                    type="button"
                    className="btn"
                    aria-pressed={detailTab === 'categories'}
                    onClick={() => setDetailTab('categories')}
                  >
                    Danh mục ({detail.categories.length})
                  </button>
                  <button
                    type="button"
                    className="btn"
                    aria-pressed={detailTab === 'projects'}
                    onClick={() => setDetailTab('projects')}
                  >
                    Dự án ({detail.projects.length})
                  </button>
                  <button
                    type="button"
                    className="btn"
                    aria-pressed={detailTab === 'workers'}
                    onClick={() => setDetailTab('workers')}
                  >
                    Nhân công ({detail.workers.length})
                  </button>
                </div>

                {detailTab === 'categories' &&
                  detail.categories.map((c) => (
                    <div key={c.id} className="daily-item">
                      <span className="metric-icon">
                        <Tag size={16} />
                      </span>
                      <div className="daily-item-body">
                        <div className="daily-line-top">
                          <span className="daily-name">{c.name}</span>
                        </div>
                        <div className="daily-line-bottom">
                          <span className="daily-role">{c.usageCount ?? 0} giao dịch sử dụng</span>
                          <div className="daily-actions">
                            <button
                              type="button"
                              className="btn text-btn compact danger-text"
                              onClick={() =>
                                askSave(
                                  'Xóa danh mục?',
                                  `Xóa danh mục "${c.name}" của chủ thầu này?`,
                                  async () => {
                                    await api(`/admin/categories/${c.id}`, { method: 'DELETE' });
                                    notify('Đã xóa danh mục.');
                                    await loadDetail(selectedId);
                                  },
                                  true,
                                  'Xác nhận xóa'
                                )
                              }
                            >
                              <Trash2 size={14} /> Xóa
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                {detailTab === 'projects' &&
                  (detail.projects.length ? (
                    detail.projects.map((p) => {
                      const st = projectStatus(p);
                      const timeRange = [
                        p.startDate ? dateText(p.startDate) : '',
                        p.endDate ? dateText(p.endDate) : '',
                      ]
                        .filter(Boolean)
                        .join(' → ');
                      return (
                        <div key={p.id} className="daily-item">
                          <span className="metric-icon">
                            <Folder size={16} />
                          </span>
                          <div className="daily-item-body">
                            <div className="daily-line-top">
                              <span className="daily-name">{p.name}</span>
                              <span className={`proj-status ${st.cls}`}>{st.label}</span>
                            </div>
                            <div className="daily-line-bottom">
                              <span className="daily-role">
                                {[
                                  p.place || 'Chưa cập nhật địa điểm',
                                  timeRange,
                                  `${p.workerCount ?? 0} nhân công`,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="empty">Chủ thầu chưa có dự án nào. Bấm "Tạo dự án hộ" để khởi tạo.</div>
                  ))}

                {detailTab === 'workers' &&
                  (detail.workers.length ? (
                    detail.workers.map((w) => (
                      <div key={w.id} className="daily-item">
                        <span className="avatar">
                          {w.avatarUrl ? <img src={w.avatarUrl} alt={w.name} /> : workerInitials(w.name)}
                        </span>
                        <div className="daily-item-body">
                          <div className="daily-line-top">
                            <span className="daily-name">{w.name}</span>
                          </div>
                          <div className="daily-line-bottom">
                            <span className="daily-role">
                              {[w.role || 'Nhân công', w.phone].filter(Boolean).join(' · ')}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="empty">Chủ thầu chưa có nhân công nào. Bấm "Tạo nhân công hộ" để thêm mới.</div>
                  ))}
              </section>
            </>
          )}

          {tab === 'staff' && (
            <>
              <div className="page-head">
                <div>
                  <h1>Quản trị viên</h1>
                </div>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => {
                    setFormName('');
                    setFormUsername('');
                    setFormPassword('1234');
                    setFormPhone('');
                    setFormError('');
                    setModalMode('new-admin');
                  }}
                >
                  <Plus size={16} /> Thêm Admin
                </button>
              </div>
              <section className="panel">
                {staff.map((a) => (
                  <div key={a.id} className="daily-item">
                    <span className="metric-icon">
                      <ShieldCheck size={16} />
                    </span>
                    <div className="daily-item-body">
                      <div className="daily-line-top">
                        <span className="daily-name">{a.name}</span>
                        <span className="role-badge admin">Admin</span>
                      </div>
                      <div className="daily-line-bottom">
                        <span className="daily-role">
                          {a.username}
                          {a.phone ? ` · ${a.phone}` : ''}
                        </span>
                        {a.id !== user.id && (
                          <div className="daily-actions">
                            <button
                              type="button"
                              className="btn text-btn compact danger-text"
                              onClick={() =>
                                askSave(
                                  'Xóa Quản trị viên?',
                                  `Xóa tài khoản Admin "${a.name}"?`,
                                  async () => {
                                    await api(`/admin/staff/${a.id}`, { method: 'DELETE' });
                                    notify('Đã xóa tài khoản Admin.');
                                    await loadStaff();
                                  },
                                  true,
                                  'Xác nhận xóa'
                                )
                              }
                            >
                              <Trash2 size={14} /> Xóa
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}
        </main>
      </div>

      <nav className="mobile-nav" style={{ '--nav-cols': 3 } as React.CSSProperties}>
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

      {modalMode && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <form onSubmit={handleModalSubmit}>
              <div className="dialog-head">
                <h2>
                  {modalMode === 'new-contractor'
                    ? 'Cấp tài khoản chủ thầu mới'
                    : modalMode === 'edit-contractor'
                      ? 'Sửa tài khoản chủ thầu'
                      : modalMode === 'reset-contractor'
                        ? `Cấp lại tài khoản · ${editingContractor?.name ?? ''}`
                        : modalMode === 'new-category'
                          ? 'Thêm danh mục chi'
                          : modalMode === 'new-project'
                            ? 'Tạo dự án hộ chủ thầu'
                            : modalMode === 'new-worker'
                              ? 'Tạo nhân công hộ chủ thầu'
                              : 'Thêm Quản trị viên'}
                </h2>
              </div>
              <div className="dialog-body">
                {modalMode !== 'reset-contractor' && (
                  <div className="field">
                    <label>
                      {modalMode === 'new-category'
                        ? 'Tên danh mục chi'
                        : modalMode === 'new-project'
                          ? 'Tên dự án / công trình *'
                          : modalMode === 'new-worker'
                            ? 'Họ và tên nhân công *'
                            : 'Họ và tên / Đơn vị'}
                    </label>
                    <input value={formName} onChange={(e) => setFormName(e.target.value)} required />
                  </div>
                )}

                {modalMode === 'reset-contractor' && (
                  <>
                    <div className="field">
                      <label>Tên đăng nhập *</label>
                      <input value={formUsername} onChange={(e) => setFormUsername(e.target.value)} required />
                    </div>
                    <div className="field">
                      <label>Mật khẩu mới *</label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          value={formPassword}
                          onChange={(e) => setFormPassword(e.target.value)}
                          required
                          style={{ flex: 1 }}
                        />
                        <button
                          type="button"
                          className="btn compact"
                          onClick={() => setFormPassword(generateRandomPassword())}
                        >
                          Tạo ngẫu nhiên
                        </button>
                      </div>
                      <small className="form-note">
                        Tài khoản sẽ tự động được mở khóa (nếu đang bị khóa) sau khi cấp lại.
                      </small>
                    </div>
                  </>
                )}

                {modalMode === 'new-project' && (
                  <>
                    <div className="field">
                      <label>Địa điểm thi công</label>
                      <input
                        value={formPlace}
                        onChange={(e) => setFormPlace(e.target.value)}
                        placeholder="Ví dụ: Bắc Hà, Lào Cai"
                      />
                    </div>
                    <div className="field">
                      <label>Ngân sách dự án (đ)</label>
                      <input
                        inputMode="numeric"
                        value={formBudget}
                        onChange={(e) => setFormBudget(formatMoneyText(e.target.value))}
                        placeholder="Ví dụ: 500.000.000"
                      />
                      {parseMoney(formBudget) > 0 && (
                        <small className="form-note">{moneyToWords(formBudget)}</small>
                      )}
                    </div>
                    <div className="form-grid">
                      <div className="field">
                        <label>Ngày bắt đầu</label>
                        <input
                          type="date"
                          value={formStartDate}
                          onChange={(e) => setFormStartDate(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label>Ngày kết thúc (dự kiến)</label>
                        <input
                          type="date"
                          value={formEndDate}
                          onChange={(e) => setFormEndDate(e.target.value)}
                        />
                      </div>
                    </div>
                  </>
                )}

                {modalMode === 'new-worker' && (
                  <>
                    <div className="field">
                      <label>Ảnh đại diện nhân công</label>
                      <div className="avatar-upload-row">
                        <span className="avatar-upload-preview">
                          {formAvatarUrl ? (
                            <img src={formAvatarUrl} alt="Ảnh nhân công" />
                          ) : (
                            workerInitials(formName || 'NV')
                          )}
                        </span>
                        <div className="avatar-upload-actions">
                          <label className="btn compact" style={{ cursor: uploadingAvatar ? 'wait' : 'pointer' }}>
                            <Camera size={15} />
                            <span>{uploadingAvatar ? 'Đang tải...' : formAvatarUrl ? 'Đổi ảnh' : 'Chọn ảnh'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingAvatar}
                              style={{ display: 'none' }}
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                setUploadingAvatar(true);
                                setFormError('');
                                try {
                                  const url = await uploadFile(file);
                                  setFormAvatarUrl(url);
                                } catch (err) {
                                  setFormError(err instanceof Error ? err.message : 'Tải ảnh thất bại.');
                                } finally {
                                  setUploadingAvatar(false);
                                  e.target.value = '';
                                }
                              }}
                            />
                          </label>
                          {formAvatarUrl && (
                            <button
                              type="button"
                              className="btn text-btn compact danger-text"
                              onClick={() => setFormAvatarUrl('')}
                            >
                              Bỏ ảnh
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="form-grid">
                      <div className="field">
                        <label>Vai trò / Nghề</label>
                        <input
                          value={formRole}
                          onChange={(e) => setFormRole(e.target.value)}
                          placeholder="Ví dụ: Thợ xây, Phụ hồ..."
                        />
                      </div>
                      <div className="field">
                        <label>Số điện thoại</label>
                        <input
                          type="tel"
                          value={formPhone}
                          onChange={(e) => setFormPhone(e.target.value)}
                          placeholder="09xx..."
                        />
                      </div>
                    </div>
                    {detail && detail.projects.length > 0 && (
                      <div className="field">
                        <label>Gắn vào dự án (không bắt buộc)</label>
                        <select value={formProjectId} onChange={(e) => setFormProjectId(e.target.value)}>
                          <option value="">-- Chưa gắn dự án --</option>
                          {detail.projects.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </>
                )}

                {(modalMode === 'new-contractor' || modalMode === 'edit-contractor' || modalMode === 'new-admin') && (
                  <>
                    <div className="form-grid">
                      <div className="field">
                        <label>Tên đăng nhập</label>
                        <input
                          value={formUsername}
                          onChange={(e) => setFormUsername(e.target.value)}
                          required
                        />
                      </div>
                      <div className="field">
                        <label>
                          Mật khẩu {modalMode === 'edit-contractor' ? '(để trống nếu giữ nguyên)' : ''}
                        </label>
                        <input
                          value={formPassword}
                          onChange={(e) => setFormPassword(e.target.value)}
                          required={modalMode !== 'edit-contractor'}
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label>Số điện thoại</label>
                      <input
                        type="tel"
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        required={modalMode === 'new-contractor'}
                      />
                    </div>
                  </>
                )}
                {modalMode === 'new-contractor' && (
                  <div className="field">
                    <label>Danh mục chi riêng (ngăn cách bằng dấu phẩy)</label>
                    <textarea
                      rows={2}
                      value={formCategories}
                      onChange={(e) => setFormCategories(e.target.value)}
                      required
                    />
                  </div>
                )}
                {formError && <p className="form-error">{formError}</p>}
              </div>
              <div className="dialog-foot">
                <button type="button" className="btn" onClick={() => setModalMode(null)}>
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

      {reissuedInfo && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="dialog-head">
              <h2>Thông tin tài khoản vừa cấp lại</h2>
            </div>
            <div className="dialog-body">
              <p className="form-note">
                Gửi thông tin bên dưới cho chủ thầu <strong>{reissuedInfo.name}</strong> để đăng nhập lại:
              </p>
              <div
                style={{
                  background: '#f4f8f4',
                  border: '1px solid var(--line)',
                  borderRadius: 10,
                  padding: 12,
                  display: 'grid',
                  gap: 6,
                  fontSize: 14,
                }}
              >
                <div>
                  Tên đăng nhập: <strong>{reissuedInfo.username}</strong>
                </div>
                <div>
                  Mật khẩu mới: <strong>{reissuedInfo.password}</strong>
                </div>
              </div>
            </div>
            <div className="dialog-foot">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const text = `Tài khoản Công Trình (${reissuedInfo.name})\nTên đăng nhập: ${reissuedInfo.username}\nMật khẩu mới: ${reissuedInfo.password}`;
                  navigator.clipboard?.writeText(text).then(() => notify('Đã sao chép thông tin tài khoản.'));
                }}
              >
                <Copy size={14} /> Sao chép
              </button>
              <button type="button" className="btn primary" onClick={() => setReissuedInfo(null)}>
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
