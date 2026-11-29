'use strict';

const paths = {
  brand: '<path d="M3 21h18M5 21V9l7-5v17m0-12 7 3v9M8 10v2m0 3v2m7-3v2"/>',
  overview: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  workers: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-2-12a4 4 0 0 1 0 8"/><circle cx="9" cy="7" r="4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8h16m2 4h-6a2 2 0 0 0 0 4h6m-5-2h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',
  chart: '<path d="M21 12A9 9 0 1 1 12 3v9zM15 3.5a7.5 7.5 0 0 1 5.5 5.5H15z"/>',
  bank: '<path d="M3 9 12 4l9 5M4 10h16M6 10v7m6-7v7m6-7v7M4 18h16M3 21h18"/>',
  receipt: '<path d="M5 3l2.5 2L10 3l2 2 2-2 2.5 2L19 3v18l-2.5-2-2.5 2-2-2-2 2-2.5-2L5 21zM9 9h6m-6 4h6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  advance: '<path d="M5 12h14m-5-5 5 5-5 5M3 6v12"/>',
  activity: '<path d="M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  edit: '<path d="m15 5 4 4M4 20l4-.8L20 7l-3.2-3.2L4.8 16z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v5m4-5v5"/>',
  bag: '<path d="M5 8h14l2 12H3L5 8zm4 1V6a3 3 0 0 1 6 0v3"/>',
  tag: '<path d="M20 12l-8 8-9-9V4h7zM7.5 8.5h.01"/>',
  admin: '<path d="M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/>',
  person: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  camera: '<path d="M4 7h3l2-2h6l2 2h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
};
const icon = (name, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const $ = (selector) => document.querySelector(selector);
const vnNumber = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
const number = (value) => vnNumber.format(value);
const money = (value) => `${number(value)}\u00A0₫`;
const toDate = (iso) => new Date(iso + 'T12:00:00Z');
const isoDate = (date) => date.toISOString().slice(0, 10);
const dateText = (iso) => iso.split('-').reverse().join('/');
const nowInVietnam = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
const today = nowInVietnam.format(new Date());
const addDays = (iso, days) => {
  const date = toDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return isoDate(date);
};
const weekday = (iso) => (toDate(iso).getUTCDay() + 6) % 7;
const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const firstOfMonth = (iso) => iso.slice(0, 7) + '-01';
const monthText = (iso) => `Tháng ${Number(iso.slice(5, 7))}/${iso.slice(0, 4)}`;
const total = (items, key) => items.reduce((sum, item) => sum + item[key], 0);
const latestDate = (a, b) => a > b ? a : b;

const adminViews = [
  ['admin-overview', 'Tổng quan', 'overview'],
  ['admin-contractors', 'Chủ thầu', 'workers'],
  ['admin-staff', 'Quản trị viên', 'admin'],
];
const userViews = [
  ['home', 'Trang chủ', 'home'],
  ['workers', 'Nhân công', 'workers'],
  ['attendance', 'Chấm công', 'calendar'],
  ['finance', 'Chi phí', 'wallet'],
];
const defaultCategoryNames = ['Vật tư', 'Vận chuyển', 'Thiết bị', 'Nhân công', 'Khác'];
const defaultUsers = [
  { id: 'u-admin', username: 'admin', password: '1234', name: 'Quản trị viên', phone: '0901 000 001', role: 'admin', active: true },
  { id: 'u-user1', username: 'user', password: '1234', name: 'Anh Minh · Thầu An Phú', phone: '0901 000 002', role: 'user', active: true },
  { id: 'u-user2', username: 'thau2', password: '1234', name: 'Chị Lan · Xây dựng Bắc Hà', phone: '0908 222 333', role: 'user', active: true },
];
const tabs = [['all', 'Tất cả'], ['expense', 'Trực tiếp'], ['advance', 'Ứng tiền'], ['outlay', 'Chi hộ']];
const storageKey = 'cong-trinh-demo-v2';
const sessionKey = 'cong-trinh-demo-session-v2';

function parseMoney(raw) {
  const digits = String(raw ?? '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

function formatMoneyText(value) {
  const num = parseMoney(value);
  return num ? num.toLocaleString('vi-VN') : '';
}

function readThreeDigits(num, full) {
  const digits = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const hundred = Math.floor(num / 100);
  const ten = Math.floor((num % 100) / 10);
  const unit = num % 10;
  const parts = [];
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

function moneyToWords(value) {
  const num = parseMoney(value);
  if (!num) return '';
  if (num > 999999999999) return 'Số tiền quá lớn';
  const scales = ['', ' nghìn', ' triệu', ' tỷ'];
  const groups = [];
  let n = num;
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }
  const parts = [];
  for (let i = groups.length - 1; i >= 0; i -= 1) {
    if (groups[i] === 0) continue;
    const text = readThreeDigits(groups[i], i < groups.length - 1);
    parts.push(text + scales[i]);
  }
  const sentence = parts.join(' ').trim() + ' đồng';
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

function seed() {
  const categories = [
    ...defaultCategoryNames.map((name, idx) => ({ id: `cat-u1-${idx}`, ownerId: 'u-user1', name })),
    ...['Vật tư thô', 'Thuê máy', 'Vận chuyển', 'Khác'].map((name, idx) => ({ id: `cat-u2-${idx}`, ownerId: 'u-user2', name })),
  ];
  const projects = [
    { id: 'p1', ownerId: 'u-user1', name: 'Nhà phố An Phú', place: 'Hà Đông, Hà Nội', budget: 185000000, start: addDays(today, -32), endDate: addDays(today, 20), workers: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'], rates: {}, paidSalaries: {}, settled: false, settledAt: '' },
    { id: 'p2', ownerId: 'u-user1', name: 'Cải tạo căn hộ Green Park', place: 'Nam Từ Liêm, Hà Nội', budget: 78000000, start: addDays(today, -19), endDate: addDays(today, -2), workers: ['w1', 'w2', 'w3'], rates: {}, paidSalaries: {}, settled: false, settledAt: '' },
    { id: 'p3', ownerId: 'u-user2', name: 'Kho vật tư Bắc Hà', place: 'Bắc Hà, Lào Cai', budget: 45000000, start: addDays(today, -4), endDate: addDays(today, 25), workers: ['w7', 'w8'], rates: {}, paidSalaries: {}, settled: false, settledAt: '' },
  ];
  const workers = [
    { id:'w1', ownerId:'u-user1', name:'Nguyễn Văn Hùng', role:'Thợ xây' },
    { id:'w2', ownerId:'u-user1', name:'Trần Minh Đức', role:'Thợ điện' },
    { id:'w3', ownerId:'u-user1', name:'Phạm Thị Hoa', role:'Phụ hồ' },
    { id:'w4', ownerId:'u-user1', name:'Lê Quốc Tuấn', role:'Thợ mộc' },
    { id:'w5', ownerId:'u-user1', name:'Bùi Văn Nam', role:'Thợ xây' },
    { id:'w6', ownerId:'u-user1', name:'Đỗ Văn Hải', role:'Thợ sơn' },
    { id:'w7', ownerId:'u-user2', name:'Vũ Văn Long', role:'Thợ sắt' },
    { id:'w8', ownerId:'u-user2', name:'Ngô Thị Mai', role:'Phụ hồ' },
  ];
  const entries = [
    ['p1', 'expense', 'Xi măng và cát xây',      18750000, -1, 'cat-u1-0', 'u-user1'],
    ['p1', 'advance', '',                        3500000, -2, 'w1', 'u-user1'],
    ['p1', 'expense', 'Vận chuyển vật tư',       2200000, -3, 'cat-u1-1', 'u-user1'],
    ['p1', 'expense', 'Thép và phụ kiện',       29300000, -7, 'cat-u1-0', 'u-user1'],
    ['p1', 'advance', '',                        4500000, -8, 'w3', 'u-user1'],
    ['p1', 'advance', '',                        4200000, -9, 'w5', 'u-user1'],
    ['p2', 'expense', 'Gạch ốp bếp',             6850000, -1, 'cat-u1-0', 'u-user1'],
    ['p2', 'advance', '',                        2000000, -2, 'w2', 'u-user1'],
    ['p3', 'expense', 'Thép hộp khung mái',      9500000, -2, 'cat-u2-0', 'u-user2'],
    ['p3', 'advance', '',                        1500000, -1, 'w7', 'u-user2'],
  ].map(([project, type, title, amount, offset, detail, createdBy], i) => ({
    id: 'e' + i, project, type, title, amount, date: addDays(today, offset),
    category: type === 'expense' ? detail : '', worker: type === 'advance' ? detail : '',
    note: '', createdBy, receipt: '',
  }));
  entries.push(
    {id:'sample-outlay-1', project:'p1', type:'outlay', title:'Mua ống nước và khớp nối', amount:1275000, date:addDays(today, -1), category:'cat-u1-0', worker:'w2', note:'', paidAt:'', createdBy:'u-user1', receipt:''},
    {id:'sample-outlay-2', project:'p1', type:'outlay', title:'Mua đồ bảo hộ', amount:850000, date:addDays(today, -4), category:'cat-u1-4', worker:'w3', note:'', paidAt:addDays(today, -2), createdBy:'u-user1', receipt:''},
    {id:'sample-outlay-3', project:'p3', type:'outlay', title:'Mua que hàn và đá cắt', amount:420000, date:addDays(today, -1), category:'cat-u2-0', worker:'w7', note:'', paidAt:'', createdBy:'u-user2', receipt:''},
  );
  const monday = addDays(today, -weekday(today));
  const shifts = [];
  const headcounts = [4, 5, 4, 6, 5, 3, 2];
  const u1Workers = workers.filter((w) => w.ownerId === 'u-user1');
  for (let day = -12; day <= weekday(today); day += 1) {
    const date = addDays(monday, day);
    const count = day >= 0 ? headcounts[day] : (day + 14) % 7;
    u1Workers.slice(0, count).forEach((worker, i) => {
      const units = day === weekday(today) && i === 1 ? 0.5 : 1;
      shifts.push({ id: `s-${date}-${worker.id}`, project:'p1', worker: worker.id, date, units, note:'', createdBy:'u-user1' });
    });
  }
  shifts.push({ id:'s-p2', project:'p2', worker:'w2', date:today, units:1, note:'Kiểm tra đường điện', createdBy:'u-user1' });
  shifts.push({ id:'s-p3-1', project:'p3', worker:'w7', date:today, units:1, note:'Dựng khung thép', createdBy:'u-user2' });
  shifts.push({ id:'s-p3-2', project:'p3', worker:'w8', date:today, units:1, note:'', createdBy:'u-user2' });
  return {
    active:'',
    projects,
    workers,
    categories,
    entries,
    shifts,
    users: defaultUsers.map((item) => ({...item})),
  };
}

let state;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved?.projects.length && Array.isArray(saved.workers) && Array.isArray(saved.entries) && Array.isArray(saved.shifts)) state = saved;
} catch {
  // The demo remains usable when browser storage is unavailable.
}
state ??= seed();

function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + '-' + Math.random().toString(36).slice(2);
}

function migrateData(data) {
  if (!Array.isArray(data.users) || !data.users.length) {
    data.users = defaultUsers.map((item) => ({...item}));
  }
  for (const u of data.users) {
    if (typeof u.active !== 'boolean') u.active = true;
  }
  const firstContractor = data.users.find((u) => u.role === 'user')?.id ?? 'u-user1';
  if (!Array.isArray(data.categories)) data.categories = [];
  for (const c of data.categories) {
    if (!c.ownerId) c.ownerId = firstContractor;
  }
  for (const w of data.workers) {
    if (!w.ownerId) w.ownerId = firstContractor;
  }
  for (const p of data.projects) {
    if (!p.ownerId) p.ownerId = firstContractor;
    if (!Array.isArray(p.workers)) p.workers = [];
    if (!p.rates || typeof p.rates !== 'object') p.rates = {};
    if (!p.paidSalaries || typeof p.paidSalaries !== 'object') p.paidSalaries = {};
    if (typeof p.settled !== 'boolean') p.settled = false;
    if (typeof p.settledAt !== 'string') p.settledAt = '';
    if (typeof p.endDate !== 'string') p.endDate = '';
  }
  // Ensure every contractor has at least 1 category
  for (const u of data.users.filter((x) => x.role === 'user')) {
    if (!data.categories.some((c) => c.ownerId === u.id)) {
      defaultCategoryNames.forEach((name) => {
        data.categories.push({ id: makeId(), ownerId: u.id, name });
      });
    }
  }
}

migrateData(state);

let sessionUserId = '';
try {
  sessionUserId = localStorage.getItem(sessionKey) || '';
} catch {
  sessionUserId = '';
}
if (sessionUserId && !state.users.some((u) => u.id === sessionUserId && u.active)) {
  sessionUserId = '';
}

const currentUser = () => state.users.find((u) => u.id === sessionUserId && u.active) ?? null;
const isAdmin = () => currentUser()?.role === 'admin';
const userById = (id) => state.users.find((u) => u.id === id);

let view = isAdmin() ? 'admin-overview' : 'home';
let ledgerTab = 'all';
let adminContractorTab = 'categories';
let selectedContractorId = '';
let contractorsSearch = '';
let workersSearch = '';
let workersProjectFilter = '';
let filterWorker = '';
let attendanceScope = 'current';
let chosenDate = today;
let shownMonth = firstOfMonth(today);
let noticeTimer;

const activeOwnerId = () => (isAdmin() ? selectedContractorId : (currentUser()?.id ?? ''));
const visibleProjects = (ownerId = activeOwnerId()) => ownerId ? state.projects.filter((item) => item.ownerId === ownerId) : [];
const visibleWorkers = (ownerId = activeOwnerId()) => ownerId ? state.workers.filter((item) => item.ownerId === ownerId) : [];
const visibleCategories = (ownerId = activeOwnerId()) => ownerId ? state.categories.filter((item) => item.ownerId === ownerId) : [];

const defaultActiveProject = () => {
  const ongoing = visibleProjects().filter((p) => !p.settled && p.start <= today);
  return ongoing.length === 1 ? ongoing[0].id : '';
};

const project = () => {
  if (!state.active) return null;
  return visibleProjects().find((item) => item.id === state.active) ?? null;
};
const projectById = (id) => state.projects.find((item) => item.id === id);
const isProjectSettled = (id) => Boolean(projectById(id)?.settled);
const workerById = (id) => state.workers.find((item) => item.id === id);
const categoryName = (id) => state.categories.find((item) => item.id === id)?.name ?? '';
const projectWorkers = (proj = project()) => {
  if (!proj) return visibleWorkers();
  if (!Array.isArray(proj.workers)) return visibleWorkers(proj.ownerId);
  const ids = new Set(proj.workers);
  return visibleWorkers(proj.ownerId).filter((w) => ids.has(w.id));
};
const canEditEntry = (item) => Boolean(currentUser()) && !isProjectSettled(item?.project);
const canDeleteEntry = (item) => Boolean(currentUser()) && !isProjectSettled(item?.project);
const canEditShift = (item) => Boolean(currentUser()) && !isProjectSettled(item?.project);
const canDeleteShift = (item) => Boolean(currentUser()) && !isProjectSettled(item?.project);

state.active = defaultActiveProject();

const modal = $('#dialog');
const confirmModal = $('#confirm-dialog');
const main = $('#main');
const authScreen = $('#auth-screen');

function askConfirm(title, message, confirmLabel = 'Xác nhận', danger = false) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      if (confirmModal.open) confirmModal.close();
      resolve(ok);
    };
    confirmModal.innerHTML = `<div class="dialog-head"><h2 id="confirm-title">${esc(title)}</h2></div>
      <div class="dialog-body"><p>${esc(message)}</p></div>
      <div class="dialog-foot">
        <button type="button" class="btn" id="confirm-no">Quay lại</button>
        <button type="button" class="btn ${danger ? 'danger' : 'primary'}" id="confirm-yes">${esc(confirmLabel)}</button>
      </div>`;
    confirmModal.querySelector('#confirm-no').addEventListener('click', () => finish(false));
    confirmModal.querySelector('#confirm-yes').addEventListener('click', () => finish(true));
    confirmModal.addEventListener('cancel', (e) => { e.preventDefault(); finish(false); }, { once: true });
    confirmModal.showModal();
    confirmModal.querySelector('#confirm-yes')?.focus();
  });
}

function persist(message = '', rejectQuota = false) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch (error) {
    if (rejectQuota && error?.name === 'QuotaExceededError') throw error;
    message = [message, 'Trình duyệt không lưu được dữ liệu sau khi tải lại.'].filter(Boolean).join(' ');
  }
  if (message) notify(message);
}

function saveSession(id) {
  sessionUserId = id;
  try {
    if (id) localStorage.setItem(sessionKey, id);
    else localStorage.removeItem(sessionKey);
  } catch {
    // Ignore storage failures in restricted mode
  }
}

function notify(message) {
  clearTimeout(noticeTimer);
  $('#notice').textContent = message;
  noticeTimer = setTimeout(() => { $('#notice').textContent = ''; }, 4200);
}

function summarize(id) {
  const entries = state.entries.filter((item) => item.project === id);
  const shifts = state.shifts.filter((item) => item.project === id);
  const expenses = total(entries.filter((item) => item.type === 'expense'), 'amount');
  const advances = total(entries.filter((item) => item.type === 'advance'), 'amount');
  const outlays = entries.filter((item) => item.type === 'outlay');
  const reimbursed = total(outlays.filter((item) => item.paidAt), 'amount');
  const pending = total(outlays.filter((item) => !item.paidAt), 'amount');
  const spent = expenses + advances + reimbursed;
  const budget = state.projects.find((item) => item.id === id)?.budget ?? 0;
  const people = new Set(shifts.filter((item) => item.units > 0).map((item) => item.worker)).size;
  const balance = budget - spent;
  return {budget, expenses, advances, reimbursed, pending, spent, balance, available:balance - pending,
    shifts, units:total(shifts, 'units'), people, entries};
}

function button(label, action, opts = {}) {
  const { symbol, kind = '', aria, attrs = '' } = opts;
  return `<button type="button" class="btn ${kind}" data-action="${action}" ${aria ? 'aria-label="' + esc(aria) + '"' : ''} ${attrs}>${symbol ? icon(symbol, 16) : ''}${label}</button>`;
}

function field(id, label, input) {
  return `<div class="field"><label for="${id}">${label}</label>${input}</div>`;
}

function select(id, choices, current, attrs = '') {
  return `<select id="${id}" name="${id}" ${attrs}>${choices.map(([value, label]) => `<option value="${esc(value)}" ${value === current ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select>`;
}

const projectOptions = () => visibleProjects().map((item) => [item.id, item.name]);
const workerOptions = () => visibleWorkers().map((item) => [item.id, item.name]);
const attrId = (id) => `data-id="${esc(id)}"`;
const attrDate = (date) => `data-date="${esc(date)}"`;

function moneyInput(id, value = '', showChips = true) {
  const formatted = formatMoneyText(value);
  const words = moneyToWords(value);
  const chips = showChips ? `<div class="money-chips">
    <button type="button" class="money-chip" data-action="money-add" data-target="${id}" data-step="100000">+100 nghìn</button>
    <button type="button" class="money-chip" data-action="money-add" data-target="${id}" data-step="500000">+500 nghìn</button>
    <button type="button" class="money-chip" data-action="money-add" data-target="${id}" data-step="1000000">+1 triệu</button>
    <button type="button" class="money-chip clear" data-action="money-clear" data-target="${id}">Xóa số</button>
  </div>` : '';
  return `<div class="money-wrap">
    <input id="${id}" name="${id}" class="money-input" type="text" inputmode="numeric" autocomplete="off" data-money-input value="${esc(formatted)}" placeholder="Ví dụ 500.000" required>
    <div id="${id}-words" class="money-words" aria-live="polite">${esc(words)}</div>
    ${chips}
  </div>`;
}

const dateInput = (date, min = '') => `<input id="date" name="date" type="date" value="${esc(date)}" ${min ? 'min="' + esc(min) + '"' : ''} required>`;
const inputText = (id, value = '', max = 90, attrs = '') => `<input id="${id}" name="${id}" maxlength="${max}" value="${esc(value)}" ${attrs}>`;
const notes = (value = '') => field('note', 'Ghi chú (tuỳ chọn)', `<textarea id="note" name="note" maxlength="180" rows="2" placeholder="Nhập thêm ghi chú nếu cần...">${esc(value)}</textarea>`);
const empty = (symbol, label) => `<div class="empty">${icon(symbol, 25)}<p>${label}</p></div>`;

function brand(mobile = false) {
  return `<div class="brand ${mobile ? 'mobile-brand' : ''}"><span class="brand-mark">${icon('brand', 23)}</span><div><strong>Công Trình</strong>${mobile ? '' : '<small>Quản lý dự án</small>'}</div></div>`;
}

function renderAuth() {
  const activeUsers = state.users.filter((u) => u.active);
  const quickButtons = activeUsers.map((u) => `<button type="button" class="demo-account-btn" data-action="demo-login" ${attrId(u.id)}>
    <div>
      <strong>${esc(u.name)}</strong>
      <small>${esc(u.username)} / ${esc(u.password)}</small>
    </div>
    <span class="role-badge ${u.role}">${u.role === 'admin' ? 'Admin' : 'Người dùng'}</span>
  </button>`).join('');
  authScreen.innerHTML = `<section class="auth-card" aria-label="Đăng nhập hệ thống">
    <div class="auth-head">${brand()}</div>
    <form id="login-form" class="auth-form">
      ${field('login-username', 'Tên đăng nhập / SĐT', inputText('login-username', '', 60, 'required autocomplete="username" placeholder="admin hoặc user"'))}
      ${field('login-password', 'Mật khẩu', `<input id="login-password" name="login-password" type="password" required autocomplete="current-password" placeholder="Mặc định 1234">`)}
      <p id="login-error" class="form-error" role="alert" hidden></p>
      <button type="submit" class="btn primary">Đăng nhập</button>
    </form>
    <div class="auth-divider">Vào nhanh bản demo</div>
    <div class="demo-quick-grid">${quickButtons}</div>
  </section>`;
}

function loginAs(user) {
  if (!user || !user.active) return;
  saveSession(user.id);
  selectedContractorId = '';
  contractorsSearch = '';
  workersSearch = '';
  workersProjectFilter = '';
  filterWorker = '';
  ledgerTab = 'all';
  if (user.role === 'admin') {
    view = 'admin-overview';
    state.active = '';
  } else {
    state.active = defaultActiveProject();
    view = 'home';
    if (project()) chooseDay(latestDate(today, project().start));
  }
  render();
  notify(`Xin chào ${user.name} (${user.role === 'admin' ? 'Web Admin' : 'Chủ thầu'}).`);
}

function logout() {
  saveSession('');
  render();
  notify('Đã đăng xuất.');
}

function currentNavItems() {
  return isAdmin() ? adminViews : userViews;
}

function renderNav() {
  const user = currentUser();
  const navItems = currentNavItems();
  const nav = navItems.map(([key, label, symbol]) => `<button type="button" data-action="go" data-id="${key}" ${view === key ? 'aria-current="page"' : ''}>${icon(symbol, 19)}<span>${label}</span></button>`).join('');
  const roleLabel = isAdmin() ? 'Web Quản trị (Admin)' : 'Tài khoản Chủ thầu';
  $('#sidebar').innerHTML = `${brand()}
    <span class="side-label">${isAdmin() ? 'WEB QUẢN TRỊ ADMIN' : 'QUẢN LÝ CÔNG TRÌNH'}</span>
    <nav class="side-nav" aria-label="Điều hướng chính">${nav}</nav>
    <div class="side-footer">
      <div class="side-user">
        <span class="avatar">${icon(isAdmin() ? 'admin' : 'person', 19)}</span>
        <div><strong>${esc(user.name)}</strong><small>${roleLabel}</small></div>
      </div>
      ${button('Đăng xuất / Đổi tài khoản', 'logout', {symbol:'logout', kind:'side-logout'})}
    </div>`;
  const mobileNav = $('#mobile-nav');
  mobileNav.style.setProperty('--nav-cols', String(navItems.length));
  mobileNav.innerHTML = nav;
  const activeTabLabel = navItems.find(([key]) => key === view)?.[1] ?? (view === 'admin-contractor-detail' ? 'Chi tiết chủ thầu' : '');
  $('#topbar').innerHTML = `${brand(true)}
    <div class="breadcrumb">${icon(isAdmin() ? 'admin' : 'folder', 16)}<span>${isAdmin() ? 'Web Admin' : 'Chủ thầu'}</span><span class="divider">/</span><strong>${activeTabLabel}</strong></div>
    <div class="topbar-right">
      <span class="role-badge ${user.role}">${isAdmin() ? 'Admin' : 'Chủ thầu'}</span>
      <div class="today">${icon('calendar', 15)}<time datetime="${today}">${dateText(today)}</time></div>
      ${button('Thoát', 'logout', {symbol:'logout', kind:'topbar-logout'})}
    </div>`;
}

function heading(title, subtitle, actions = '') {
  return `<div class="page-head"><div><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</div>${actions}</div>`;
}

function projectStatus(item) {
  if (item.settled) return { label: 'Đã quyết toán', cls: 'settled' };
  if (item.endDate && today > item.endDate) return { label: 'Chậm tiến độ', cls: 'delayed' };
  return { label: 'Đúng tiến độ', cls: 'ontrack' };
}

function projectBanner() {
  const item = project();
  const options = [['', '-- Chọn dự án --'], ...visibleProjects().map((p) => {
    const st = projectStatus(p);
    return [p.id, `${p.name} (${st.label})`];
  })];
  if (!item) {
    return `<section class="hero" aria-label="Chọn dự án">
      <div class="hero-main">
        <p class="hero-kicker">${icon('brand', 17)} DỰ ÁN ĐANG CHỌN</p>
        <div class="hero-title-row"><h2>Chưa chọn dự án</h2></div>
        <div class="hero-meta-line"><span>Chọn một dự án bên dưới để xem chi tiết</span></div>
      </div>
      <div class="project-picker"><label for="active-project">Chọn dự án</label>${select('active-project', options, '')}</div>
    </section>`;
  }
  const status = projectStatus(item);
  const dateRange = item.endDate
    ? `${dateText(item.start)} – ${dateText(item.endDate)}`
    : `Bắt đầu ${dateText(item.start)}`;
  return `<section class="hero" aria-label="Dự án đang xem">
    <div class="hero-main">
      <p class="hero-kicker">${icon('brand', 17)} DỰ ÁN ĐANG CHỌN</p>
      <div class="hero-title-row">
        <h2>${esc(item.name)}</h2>
        <span class="proj-status ${status.cls}">${status.label}</span>
      </div>
      <div class="hero-meta-line">
        ${item.place ? `<span>${icon('pin', 14)}${esc(item.place)}</span>` : ''}
        <span>${icon('calendar', 14)}${dateRange}</span>
      </div>
    </div>
    <div class="project-picker"><label for="active-project">Đổi dự án</label>${select('active-project', options, item.id)}</div>
  </section>`;
}

function metric(title, value, caption, symbol, tone, negative = false) {
  return `<article class="metric"><div class="metric-top"><span class="metric-icon ${tone}">${icon(symbol, 17)}</span>${title}</div><strong class="${negative ? 'negative' : ''}">${value}</strong><small>${caption}</small></article>`;
}

function panelHead(title, symbol, action = '', subtitle = '') {
  return `<div class="panel-head"><div class="panel-title"><span class="panel-icon">${icon(symbol, 17)}</span><div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div></div>${action}</div>`;
}

function budgetPanel(stats) {
  const scale = Math.max(1, stats.budget, stats.spent);
  const expense = stats.expenses / scale * 100;
  const advance = (stats.expenses + stats.advances) / scale * 100;
  const paid = stats.spent / scale * 100;
  const used = stats.budget ? Math.round(stats.spent / stats.budget * 100) : 0;
  const gradient = `conic-gradient(#328061 0% ${expense}%, #e7b760 ${expense}% ${advance}%, #6384ad ${advance}% ${paid}%, #dce9dd ${paid}% 100%)`;
  const legend = [
    ['spend', 'Chi trực tiếp', stats.expenses],
    ['advance', 'Thợ ứng tiền', stats.advances],
    ['reimbursed', 'Chi hộ đã trả', stats.reimbursed],
    ['balance', 'Ngân sách còn lại', stats.balance],
  ].map(([tone, label, value]) => `<div class="legend-row"><span><i class="swatch ${tone}"></i>${label}</span><strong>${money(value)}</strong></div>`).join('');
  return `<section class="panel">
    ${panelHead('Phân bổ ngân sách', 'chart', button('Xem sổ chi', 'go', {kind:'text-btn', attrs:attrId('finance')}))}
    <div class="budget-body"><div class="donut" style="background:${gradient}"><div class="donut-core"><strong>${number(used)}%</strong><small>đã chi</small></div></div><div class="legend">${legend}</div></div>
    <div class="balance-strip"><span>Chi hộ chờ trả<strong>${money(stats.pending)}</strong></span><span>Dự kiến còn sau khi trả<strong class="${stats.available < 0 ? 'negative' : ''}">${money(stats.available)}</strong></span></div>
  </section>`;
}

function weekPanel(shifts) {
  const monday = addDays(today, -weekday(today));
  const days = weekdays.map((label, index) => {
    const date = addDays(monday, index);
    return { date, label, units: total(shifts.filter((item) => item.date === date), 'units') };
  });
  const max = Math.max(1, ...days.map((day) => day.units));
  const cells = days.map(({date, label, units}) => `<button type="button" data-action="open-day" ${attrDate(date)} class="${date === today ? 'current' : ''}" aria-label="${dateText(date)}, ${number(units)} công">
    <span class="week-name">${label}</span><span class="week-date">${Number(date.slice(8))}</span>
    <span class="week-bar" aria-hidden="true"><i style="height:${units ? 5 + (units / max) * 20 : 0}px"></i></span>
    <span class="week-count">${number(units)}</span>
  </button>`).join('');
  return `<section class="panel">
    ${panelHead('Chấm công tuần này', 'calendar', '', `${dateText(monday).slice(0, 5)} – ${dateText(addDays(monday, 6))}`)}
    <div class="week">${cells}</div>
    <div class="week-footer"><span><strong>${number(total(days, 'units'))} công</strong> trong tuần</span>${button('Xem lịch', 'go', {kind:'text-btn', attrs:attrId('attendance')})}</div>
  </section>`;
}

function entryLabel(item) {
  return item.type === 'advance' ? `Thợ ứng tiền · ${workerById(item.worker)?.name ?? 'Nhân công'}` : item.title;
}

function entryTable(entries, editable = false) {
  if (!entries.length) return empty('wallet', 'Chưa có giao dịch trong mục này.');
  const rows = entries.map((item) => {
    const advance = item.type === 'advance';
    const outlay = item.type === 'outlay';
    const label = outlay ? (item.paidAt ? 'Đã trả' : 'Chờ trả') : advance ? 'Ứng tiền' : 'Chi trực tiếp';
    const tone = item.paidAt ? 'blue' : outlay || advance ? 'amber' : '';
    const subParts = [
      dateText(item.date),
      outlay ? (workerById(item.worker)?.name ?? 'Nhân công') : '',
      categoryName(item.category),
      item.paidAt ? `Trả ${dateText(item.paidAt)}` : '',
      item.note,
    ].filter(Boolean).join(' · ');
    const receiptBtn = item.receipt
      ? `<button type="button" class="receipt-link" data-action="view-receipt" ${attrId(item.id)}>${icon('camera', 13)} Hóa đơn</button>`
      : '';
    const showReimburse = editable && outlay && !item.paidAt && !isProjectSettled(item.project);
    const showEdit = editable && canEditEntry(item);
    const showDelete = editable && canDeleteEntry(item);
    const actionsHtml = editable ? `<div class="ledger-row-actions">
      ${showReimburse ? button('Đã trả', 'reimburse', {symbol:'check', kind:'text-btn compact', attrs:attrId(item.id)}) : ''}
      ${showEdit ? button('Sửa', 'edit-entry', {symbol:'edit', kind:'text-btn compact', attrs:attrId(item.id)}) : ''}
      ${showDelete ? button('Xóa', 'delete-entry', {symbol:'trash', kind:'text-btn compact danger-text', attrs:attrId(item.id)}) : ''}
    </div>` : '';
    return `<div class="ledger-item">
      <span class="metric-icon ${outlay ? 'blue' : advance ? 'amber' : ''}">${icon(outlay ? 'bag' : advance ? 'advance' : 'receipt', 16)}</span>
      <div class="ledger-item-body">
        <div class="ledger-top">
          <span class="ledger-title">${esc(entryLabel(item))}</span>
          <span class="ledger-amount">${money(item.amount)}</span>
        </div>
        <div class="ledger-bottom">
          <div class="ledger-meta">
            <span class="pill ${tone}">${label}</span>
            <span>${esc(subParts)}</span>
            ${receiptBtn}
          </div>
          ${actionsHtml}
        </div>
      </div>
    </div>`;
  }).join('');
  return `<div class="ledger-list">${rows}</div>`;
}

function sortEntries(entries) {
  return entries.slice().reverse().sort((a, b) => b.date.localeCompare(a.date));
}

function noProjectNotice() {
  return `<section class="panel">${empty('folder', 'Tài khoản của bạn chưa được gán dự án nào. Vui lòng liên hệ Quản trị viên để được cấp quyền.')}</section>`;
}

function selectProjectPrompt() {
  if (!visibleProjects().length) return noProjectNotice();
  return `${projectBanner()}<section class="panel" style="margin-top:16px;">${empty('folder', 'Chọn một dự án ở khung phía trên để xem thông tin chi tiết.')}</section>`;
}

function settlementFooterCard(active) {
  if (active.settled) {
    const rows = settlementWorkersForProject(active);
    const paidCount = rows.filter((r) => Boolean(active.paidSalaries?.[r.person.id])).length;
    return `<div class="home-bottom-grid">
      <section class="home-action-card payroll-card" aria-label="Trả lương nhân công">
        <div>
          <h3>Trả lương nhân công</h3>
          <p>Xem bảng lương chi tiết theo số công sau quyết toán (đã trả <strong>${paidCount}/${rows.length}</strong> người).</p>
        </div>
        ${button('Xem bảng trả lương', 'open-payroll', {symbol:'wallet', kind:'primary'})}
      </section>
      <section class="home-action-card settlement-card" aria-label="Quyết toán dự án">
        <div>
          <h3>Đã quyết toán (${active.settledAt ? dateText(active.settledAt) : 'Đã chốt'})</h3>
          <p>Dự án đã chốt quyết toán. Bạn chỉ có thể xem dữ liệu hoặc chỉnh sửa lại đơn giá quyết toán.</p>
        </div>
        ${button('Xem / Sửa quyết toán', 'open-settlement', {symbol:'chart'})}
      </section>
    </div>`;
  }
  const count = projectWorkers(active).length;
  return `<div class="home-bottom-grid">
    <section class="home-action-card" aria-label="Nhân công trong dự án">
      <div>
        <h3>Nhân công trong dự án</h3>
        <p>Hiện có <strong>${count} nhân công</strong> được gắn vào dự án <strong>${esc(active.name)}</strong> để chấm công và ghi chi phí.</p>
      </div>
      ${button('Thêm thợ vào dự án', 'assign-project-workers', {symbol:'workers'})}
    </section>
    <section class="home-action-card settlement-card" aria-label="Quyết toán dự án">
      <div>
        <h3>Kết thúc & Quyết toán dự án</h3>
        <p>Nhập lương 1 công cho từng nhân công, hệ thống tự tính tổng lương và bù trừ chi hộ, tiền ứng.</p>
      </div>
      ${button('Quyết toán dự án', 'open-settlement', {symbol:'chart', kind:'primary'})}
    </section>
  </div>`;
}

function userHomePage() {
  const active = project();
  const topAction = button('Tạo dự án mới', 'new-project', {symbol:'plus', kind:'primary'});
  if (!active) return heading('Tổng quan công trình', '', topAction) + selectProjectPrompt();
  const stats = summarize(active.id);
  const pctLeft = stats.budget ? Math.round(stats.balance / stats.budget * 100) : 0;

  return `${heading('Tổng quan công trình', '', topAction)}
    ${projectBanner()}
    ${active.settled ? '' : `<section class="quick-bar" aria-label="Thao tác nhanh cho dự án">
      ${button('Chấm công hôm nay', 'quick-attendance', {symbol:'check', kind:'primary'})}
      ${button('Chi trực tiếp', 'new-expense', {symbol:'receipt'})}
      ${button('Thợ ứng tiền', 'new-advance', {symbol:'advance'})}
      ${button('Thợ chi hộ', 'new-outlay', {symbol:'bag'})}
    </section>`}
    <section class="grid metrics" aria-label="Tài chính dự án">
      ${metric('Ngân sách', money(stats.budget), 'Ngân sách dự kiến', 'bank', 'mint')}
      ${metric('Đã chi', money(stats.spent), `Gồm ${money(stats.advances)} ứng trước`, 'wallet', 'amber')}
      ${metric('Còn lại', money(stats.balance), stats.balance < 0 ? 'Đã vượt ngân sách' : `${pctLeft}% ngân sách ban đầu`, 'chart', 'mint', stats.balance < 0)}
      ${metric('Tổng ngày công', `${number(stats.units)} công`, `${stats.people} thợ có công · ${projectWorkers(active).length} thợ trong dự án`, 'clock', 'blue')}
    </section>
    <div class="grid intermediate">${budgetPanel(stats)}${weekPanel(stats.shifts)}</div>
    ${settlementFooterCard(active)}`;
}

function overviewPage() {
  const active = project();
  const topAction = button('Tạo dự án mới', 'new-project', {symbol:'plus', kind:'primary'});
  if (!active) return heading('Tổng quan dự án', '', topAction) + selectProjectPrompt();
  const stats = summarize(active.id);
  const pctLeft = stats.budget ? Math.round(stats.balance / stats.budget * 100) : 0;
  return `${heading('Tổng quan dự án', '', topAction)}
    ${projectBanner()}
    ${active.settled ? '' : `<section class="quick-bar" aria-label="Thao tác nhanh cho dự án">
      ${button('Chấm công hôm nay', 'quick-attendance', {symbol:'check', kind:'primary'})}
      ${button('Chi trực tiếp', 'new-expense', {symbol:'receipt'})}
      ${button('Thợ ứng tiền', 'new-advance', {symbol:'advance'})}
      ${button('Thợ chi hộ', 'new-outlay', {symbol:'bag'})}
    </section>`}
    <section class="grid metrics" aria-label="Chỉ số dự án">
      ${metric('Ngân sách', money(stats.budget), 'Ngân sách ban đầu', 'bank', 'mint')}
      ${metric('Đã chi', money(stats.spent), `Gồm ${money(stats.advances)} tiền ứng`, 'wallet', 'amber')}
      ${metric('Còn lại', money(stats.balance), stats.balance < 0 ? 'Đã vượt ngân sách' : `${pctLeft}% ngân sách ban đầu`, 'chart', 'mint', stats.balance < 0)}
      ${metric('Tổng ngày công', `${number(stats.units)} công`, `${stats.people} người có công`, 'clock', 'blue')}
    </section>
    <div class="grid intermediate">${budgetPanel(stats)}${weekPanel(stats.shifts)}</div>
    ${settlementFooterCard(active)}`;
}

function projectsPage() {
  const cards = visibleProjects().map((item) => {
    const stats = summarize(item.id);
    const percentage = stats.budget ? Math.round(stats.spent / stats.budget * 100) : 0;
    const active = item.id === project()?.id;
    return `<article class="project-card ${active ? 'active' : ''}">
      <div class="project-card-top"><span class="metric-icon">${icon('brand', 20)}</span>${active ? '<span class="pill">Đang xem</span>' : ''}</div>
      <div><h2>${esc(item.name)}</h2><p>${[item.place, 'Bắt đầu ' + dateText(item.start)].filter(Boolean).map(esc).join(' · ')}</p></div>
      <dl><div><dt>Ngân sách</dt><dd>${money(stats.budget)}</dd></div><div><dt>Còn lại</dt><dd class="${stats.balance < 0 ? 'negative' : ''}">${money(stats.balance)}</dd></div></dl>
      <div><div class="progress-label"><span>Đã chi ${money(stats.spent)}</span><strong>${number(percentage)}%</strong></div>
      <div class="progress ${percentage > 100 ? 'over' : ''}" aria-hidden="true"><span style="width:${Math.min(100, percentage)}%"></span></div></div>
      <div class="project-card-foot"><span class="muted">${number(stats.units)} công</span>${button('Xem tổng quan', 'select-project', {kind:active ? 'primary' : '', attrs:attrId(item.id)})}</div>
    </article>`;
  }).join('');
  return `${heading('Dự án', 'Chọn dự án để xem ngân sách, giao dịch và ngày công.', button('Tạo dự án', 'new-project', {symbol:'plus', kind:'primary'}))}
    <section class="grid projects" aria-label="Danh sách dự án">${cards}</section>`;
}

function workerAvatar(person) {
  if (validAvatar(person.photo)) return `<img class="avatar avatar-photo" src="${esc(person.photo)}" alt="" width="36" height="36">`;
  const initials = person.name.split(/\s+/).slice(-2).map((part) => part[0]).join('').toUpperCase();
  return `<span class="avatar tone-${Math.max(0, state.workers.indexOf(person)) % 4}" aria-hidden="true">${esc(initials)}</span>`;
}

function workerInfo(person) {
  if (!person) return '<span>Nhân công</span>';
  return `<div class="worker-info">${workerAvatar(person)}<div><strong>${esc(person.name)}</strong><small>${esc([person.role, person.phone].filter(Boolean).join(' · ') || 'Nhân công')}</small></div></div>`;
}

function workerShiftsAcrossProjects(workerId, projectIds = null) {
  const allowed = projectIds ?? new Set(visibleProjects().map((p) => p.id));
  return state.shifts.filter((item) => item.worker === workerId && allowed.has(item.project));
}

function projectNameById(id) {
  return state.projects.find((p) => p.id === id)?.name ?? 'Dự án';
}

function groupShiftsByProject(shifts) {
  const map = new Map();
  for (const s of shifts) {
    const cur = map.get(s.project) ?? { projectId: s.project, name: projectNameById(s.project), units: 0, days: 0 };
    cur.units += s.units;
    if (s.units > 0) cur.days += 1;
    map.set(s.project, cur);
  }
  return [...map.values()].sort((a, b) => b.units - a.units);
}

function workerBelongsToProject(workerId, projectId) {
  const proj = state.projects.find((p) => p.id === projectId);
  if (!proj) return false;
  if (Array.isArray(proj.workers) && proj.workers.includes(workerId)) return true;
  if (state.shifts.some((s) => s.project === projectId && s.worker === workerId)) return true;
  if (state.entries.some((e) => e.project === projectId && e.worker === workerId)) return true;
  return false;
}

function workersPage() {
  const query = workersSearch.trim().toLocaleLowerCase('vi');
  const filtered = visibleWorkers().filter((person) => {
    if (workersProjectFilter && !workerBelongsToProject(person.id, workersProjectFilter)) return false;
    if (query) {
      const hay = `${person.name} ${person.role ?? ''}`.toLocaleLowerCase('vi');
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const listHtml = filtered.length
    ? `<div class="worker-list-clean">${filtered.map((person) => `<button type="button" class="worker-item-btn" data-action="worker-detail" ${attrId(person.id)}>
        <div class="worker-info">
          ${workerAvatar(person)}
          <div>
            <strong>${esc(person.name)}</strong>
            <small>${esc(person.role || 'Nhân công')}</small>
          </div>
        </div>
        <span class="worker-item-chevron" aria-hidden="true">${icon('right', 18)}</span>
      </button>`).join('')}</div>`
    : `<section class="panel">${empty('workers', 'Không tìm thấy nhân công phù hợp.')}</section>`;

  return `${heading('Nhân công', '', button('Thêm nhân công', 'new-worker', {symbol:'plus', kind:'primary'}))}
    <div class="worker-filter-bar">
      <input id="workers-search" type="search" value="${esc(workersSearch)}" placeholder="Tìm nhân công theo tên..." aria-label="Tìm nhân công theo tên">
      ${select('workers-project-filter', [['', 'Tất cả dự án'], ...projectOptions()], workersProjectFilter, 'aria-label="Lọc theo dự án"')}
    </div>
    ${listHtml}`;
}

function financePage() {
  const active = project();
  if (!active) return heading('Chi phí', '') + selectProjectPrompt();
  const stats = summarize(active.id);
  const entries = sortEntries(stats.entries.filter((item) => ledgerTab === 'all' || item.type === ledgerTab));
  const filters = tabs.map(([key, name]) => button(name, 'finance-tab', {attrs:`${attrId(key)} aria-pressed="${key === ledgerTab}"`})).join('');
  const actionBar = active.settled
    ? `<section class="att-action-bar" aria-label="Thao tác sau quyết toán">
        ${button('Bảng trả lương', 'open-payroll', {symbol:'wallet', kind:'primary'})}
        ${button('Xem / Sửa quyết toán', 'open-settlement', {symbol:'chart'})}
      </section>`
    : `<section class="fin-action-bar" aria-label="Thao tác chi phí">
        ${button('Chi trực tiếp', 'new-expense', {symbol:'receipt', kind:'primary'})}
        ${button('Thợ ứng tiền', 'new-advance', {symbol:'advance'})}
        ${button('Thợ chi hộ', 'new-outlay', {symbol:'bag'})}
        ${button('Quyết toán', 'open-settlement', {symbol:'chart'})}
      </section>`;
  return `${heading('Chi phí', '')}
    ${projectBanner()}
    <section class="grid metrics" aria-label="Chi phí và ngân sách">
      ${metric('Tổng đã chi', money(stats.spent), 'Chi trực tiếp, tiền ứng và chi hộ đã trả', 'wallet', 'mint')}
      ${metric('Chi hộ chờ trả', money(stats.pending), `${money(stats.reimbursed)} đã trả`, 'bag', 'amber')}
      ${metric('Còn lại', money(stats.balance), stats.balance < 0 ? 'Đã vượt ngân sách' : 'Ngân sách trừ tổng đã chi', 'bank', 'blue', stats.balance < 0)}
      ${metric('Dự kiến còn lại', money(stats.available), 'Sau khi trả hết tiền chi hộ', 'chart', 'mint', stats.available < 0)}
    </section>
    ${actionBar}
    <section class="panel">
      ${panelHead('Sổ chi', 'activity', '', `${entries.length} khoản`)}
      <div class="fin-filter-bar" role="group" aria-label="Lọc loại giao dịch">${filters}</div>
      ${entryTable(entries, true)}
    </section>`;
}

function monthOffset(month, offset) {
  const date = toDate(month);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return isoDate(date);
}

function attendancePage() {
  const active = project();
  if (!active) return heading('Chấm công', '') + selectProjectPrompt();
  const records = state.shifts.filter((item) => item.project === active.id);
  const daily = records.filter((item) => item.date === chosenDate);
  const nextMonth = monthOffset(shownMonth, 1);
  const dates = calendarDates(shownMonth).map((day) => {
    const recordsForDay = records.filter((item) => item.date === day);
    const units = total(recordsForDay, 'units');
    const outside = day < shownMonth || day >= nextMonth;
    const badge = recordsForDay.length ? `<span class="day-load">${units ? number(units) + ' c' : 'Nghỉ'}</span>` : '';
    return `<button type="button" data-action="calendar-day" ${attrDate(day)} class="month-cell ${outside ? 'outside' : ''}" aria-pressed="${chosenDate === day}" ${day === today ? 'aria-current="date"' : ''} aria-label="${dateText(day)}, ${number(units)} công">
      <span class="day-number">${Number(day.slice(8))}</span>${badge}
    </button>`;
  }).join('');
  const rows = daily.map((item) => {
    const person = workerById(item.worker);
    const avatar = person ? workerAvatar(person) : `<span class="avatar">${icon('person', 18)}</span>`;
    const name = person?.name ?? 'Nhân công';
    const role = person?.role || 'Nhân công';
    return `<div class="daily-item">
      ${avatar}
      <div class="daily-item-body">
        <div class="daily-line-top">
          <span class="daily-name">${esc(name)}</span>
          <span class="pill ${item.units ? '' : 'neutral'}">${item.units ? number(item.units) + ' công' : 'Nghỉ'}</span>
        </div>
        <div class="daily-line-bottom">
          <span class="daily-role">${esc(role)}${item.note ? ' · ' + esc(item.note) : ''}</span>
          <div class="daily-actions">
            ${canEditShift(item) ? button('Sửa', 'edit-shift', {kind:'text-btn compact', symbol:'edit', attrs:attrId(item.id)}) : ''}
            ${canDeleteShift(item) ? button('Xóa', 'delete-shift', {kind:'text-btn compact danger-text', symbol:'trash', attrs:attrId(item.id)}) : ''}
          </div>
        </div>
      </div>
    </div>`;
  }).join('');
  const monthControls = `<div class="month-controls">
    ${button('', 'previous-month', {kind:'icon-btn', symbol:'left', aria:'Tháng trước'})}
    <span class="month-label">${monthText(shownMonth)}</span>
    ${button('', 'next-month', {kind:'icon-btn', symbol:'right', aria:'Tháng sau'})}
  </div>`;
  const monthUnits = total(records.filter((item) => item.date >= shownMonth && item.date < nextMonth), 'units');

  return `${heading('Chấm công', '')}
    ${projectBanner()}
    ${active.settled ? '' : `<section class="att-action-bar" aria-label="Thao tác chấm công" style="margin-top:16px;">
      ${button('Chấm công hôm nay', 'quick-attendance', {symbol:'check', kind:'primary'})}
      ${button('Chấm công nhiều ngày', 'new-batch', {symbol:'plus'})}
    </section>`}
    <div class="att-stack" style="${active.settled ? 'margin-top:16px;' : ''}">
      <section class="panel">
        ${panelHead('Lịch chấm công', 'calendar', monthControls, `${number(monthUnits)} công trong tháng`)}
        <div class="month-grid">${weekdays.map((day) => `<span class="month-weekday">${day}</span>`).join('')}${dates}</div>
      </section>
      <section class="panel" id="day-detail">
        ${panelHead(`Chi tiết ngày ${dateText(chosenDate)}`, 'clock', active.settled ? '' : button('Ghi thêm', 'new-shift', {symbol:'plus', kind:'compact'}))}
        ${rows || empty('clock', 'Chưa có công cho ngày này.')}
        <div class="daily-total"><span>Tổng ngày công</span><strong>${number(total(daily, 'units'))} công</strong></div>
      </section>
    </div>`;
}

const pages = {
  home: userHomePage,
  workers: workersPage,
  finance: financePage,
  attendance: attendancePage,
  'admin-overview': adminOverviewPage,
  'admin-contractors': adminContractorsPage,
  'admin-contractor-detail': adminContractorDetailPage,
  'admin-staff': adminStaffPage,
};

function render(focus) {
  const user = currentUser();
  if (!user) {
    document.body.classList.add('logged-out');
    document.body.classList.remove('is-admin');
    authScreen.hidden = false;
    renderAuth();
    return;
  }
  document.body.classList.remove('logged-out');
  document.body.classList.toggle('is-admin', isAdmin());
  authScreen.hidden = true;
  const allowedViews = currentNavItems().map(([key]) => key);
  if (isAdmin()) allowedViews.push('admin-contractor-detail');
  if (!allowedViews.includes(view)) view = allowedViews[0];
  if (view === 'admin-contractor-detail' && !state.users.some((u) => u.id === selectedContractorId && u.role === 'user')) {
    view = 'admin-contractors';
  }
  renderNav();
  main.innerHTML = pages[view]();
  if (focus) $(focus)?.focus({ preventScroll:true });
}

function navigate(target) {
  const allowed = currentNavItems().map(([key]) => key);
  if (isAdmin()) allowed.push('admin-contractor-detail');
  if (!allowed.includes(target)) return;
  view = target;
  render('#main');
  window.scrollTo(0, 0);
}

function chooseDay(date) {
  chosenDate = date;
  shownMonth = firstOfMonth(date);
}

let submitDialog;
let dialogOpts = {};
let submitting = false;
let returnFocus;

function openDialog(title, content, submit, opts = {}) {
  const {saveLabel = 'Lưu', danger = false, wide = false, hideSubmit = false, skipConfirm = false, confirmTitle = 'Xác nhận lưu?', confirmMessage = 'Bạn có chắc muốn lưu thay đổi này không?'} = opts;
  dialogOpts = { saveLabel, danger, wide, hideSubmit, skipConfirm, confirmTitle, confirmMessage };
  modal.classList.toggle('wide-dialog', wide);
  returnFocus = document.activeElement;
  submitDialog = submit;
  modal.innerHTML = `<form id="dialog-form">
    <div class="dialog-head"><h2 id="dialog-title">${title}</h2>${button('', 'close-dialog', {symbol:'close', kind:'icon-btn', aria:'Đóng'})}</div>
    <div class="dialog-body">${content}<p id="form-error" class="form-error" role="alert" hidden></p></div>
    <div class="dialog-foot">${button(hideSubmit ? 'Đóng' : 'Hủy', 'close-dialog')}${hideSubmit ? '' : `<button class="btn ${danger ? 'danger' : 'primary'}" type="submit">${saveLabel}</button>`}</div>
  </form>`;
  modal.showModal();
  modal.querySelector('input, select, textarea, button[type="submit"], button')?.focus();
}

modal.addEventListener('close', () => {
  if (returnFocus instanceof HTMLElement && returnFocus.isConnected) returnFocus.focus({ preventScroll:true });
  else if (currentUser()) main.focus({ preventScroll:true });
  returnFocus = null;
});

function createProject(existing, ownerId = activeOwnerId()) {
  const ownerWorkers = visibleWorkers(ownerId);
  const selectedWorkers = new Set(existing?.workers ?? []);
  const workerChecks = ownerWorkers.map((person) => `<label class="check-line">
    <input type="checkbox" name="proj-worker" value="${esc(person.id)}" ${selectedWorkers.has(person.id) ? 'checked' : ''}>
    ${workerInfo(person)}
  </label>`).join('');
  const content = field('name', 'Tên dự án', inputText('name', existing?.name, 80, 'required placeholder="Ví dụ Nhà phố An Phú"'))
    + field('place', 'Địa điểm', inputText('place', existing?.place, 100, 'required placeholder="Ví dụ Hà Đông, Hà Nội"'))
    + field('budget', 'Ngân sách dự kiến (₫)', moneyInput('budget', existing?.budget, false))
    + `<div class="form-grid">
        ${field('date', 'Ngày bắt đầu', dateInput(existing?.start ?? today))}
        ${field('end-date', 'Dự kiến kết thúc', `<input id="end-date" name="end-date" type="date" value="${esc(existing?.endDate ?? '')}" required>`)}
      </div>`
    + `<div class="field">
        <label>Nhân công tham gia</label>
        <div class="project-checks">${workerChecks || '<p class="form-note">Chủ thầu chưa có nhân công nào (có thể thêm sau).</p>'}</div>
      </div>`;
  openDialog(existing ? 'Sửa dự án' : 'Tạo dự án mới', content, (values) => {
    const budget = parseMoney(values.budget);
    if (!values.name) return 'Nhập tên dự án.';
    if (!values.place) return 'Nhập địa điểm dự án.';
    if (!budget || budget < 1) return 'Nhập ngân sách lớn hơn 0.';
    if (!values['end-date']) return 'Chọn ngày dự kiến kết thúc.';
    if (values['end-date'] < values.date) {
      return 'Ngày dự kiến kết thúc phải từ ngày bắt đầu trở đi.';
    }
    if (ownerWorkers.length && !values._projWorkers.length) return 'Chọn ít nhất một nhân công tham gia dự án.';
    if (existing && [...state.entries, ...state.shifts].some((item) => item.project === existing.id && item.date < values.date)) {
      return 'Ngày bắt đầu phải trước hoặc bằng ngày của bản ghi đầu tiên trong dự án.';
    }
    const item = {
      id:existing?.id ?? makeId(), ownerId: existing?.ownerId ?? ownerId,
      name:values.name, place:values.place, budget, start:values.date,
      endDate: values['end-date'],
      workers: values._projWorkers,
      rates: existing?.rates ?? {},
      paidSalaries: existing?.paidSalaries ?? {},
      settled: existing?.settled ?? false,
      settledAt: existing?.settledAt ?? '',
    };
    if (existing) {
      Object.assign(existing, item);
      if (state.active === item.id && chosenDate < item.start) chooseDay(item.start);
      return { message:'Đã cập nhật dự án.' };
    }
    state.projects.push(item);
    if (!isAdmin()) {
      state.active = item.id;
      chooseDay(latestDate(today, values.date));
      view = 'home';
      window.scrollTo(0, 0);
    }
    return { message: isAdmin() ? 'Đã tạo dự án cho chủ thầu.' : 'Đã tạo và chuyển sang dự án mới.' };
  }, {saveLabel:existing ? 'Lưu thay đổi' : 'Tạo dự án'});
}

function validAvatar(value) {
  return typeof value === 'string' && /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(value);
}

async function makeAvatar(file) {
  if (file.size > 12 * 1024 * 1024) throw new Error('Chọn ảnh có dung lượng tối đa 12 MB.');
  const url = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = url;
    await photo.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 144;
    const side = Math.min(photo.naturalWidth, photo.naturalHeight);
    if (!side) throw new Error('Tệp ảnh không có nội dung.');
    const context = canvas.getContext('2d');
    context.fillStyle = '#f0f5ef';
    context.fillRect(0, 0, 144, 144);
    context.drawImage(photo, (photo.naturalWidth - side) / 2, (photo.naturalHeight - side) / 2, side, side, 0, 0, 144, 144);
    const result = canvas.toDataURL('image/jpeg', 0.79);
    if (!validAvatar(result)) throw new Error('Trình duyệt không thể lưu ảnh JPEG.');
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function makeReceipt(file) {
  if (file.size > 12 * 1024 * 1024) throw new Error('Chọn ảnh có dung lượng tối đa 12 MB.');
  const url = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = url;
    await photo.decode();
    const maxSide = 720;
    const ratio = Math.min(1, maxSide / Math.max(photo.naturalWidth, photo.naturalHeight));
    const width = Math.max(1, Math.round(photo.naturalWidth * ratio));
    const height = Math.max(1, Math.round(photo.naturalHeight * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(photo, 0, 0, width, height);
    const result = canvas.toDataURL('image/jpeg', 0.72);
    if (!validAvatar(result)) throw new Error('Trình duyệt không thể nén ảnh hóa đơn.');
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function createWorker(existing, ownerId = activeOwnerId()) {
  const currentPhoto = validAvatar(existing?.photo);
  const content = field('name', 'Họ và tên', inputText('name', existing?.name, 80, 'required placeholder="Ví dụ Nguyễn Văn Hùng"'))
    + field('role', 'Công việc (tuỳ chọn)', inputText('role', existing?.role, 50, 'placeholder="Ví dụ Thợ xây"'))
    + field('phone', 'Số điện thoại (tuỳ chọn)', inputText('phone', existing?.phone, 22, 'type="tel"'))
    + `<div class="avatar-field">${existing ? workerAvatar(existing) : '<span class="avatar">' + icon('person', 19) + '</span>'}
      ${field('photo', 'Ảnh đại diện (tuỳ chọn)', '<input id="photo" name="photo" type="file" accept="image/*">')}
    </div>`
    + (currentPhoto ? '<label class="check-line"><input name="remove-photo" type="checkbox" value="yes"> Gỡ ảnh hiện tại</label>' : '');
  openDialog(existing ? 'Sửa nhân công' : 'Thêm nhân công', content, async (values) => {
    if (!values.name) return 'Nhập họ và tên nhân công.';
    let photo = currentPhoto && !values['remove-photo'] ? existing.photo : '';
    if (values.photo?.size) {
      if (values.photo.size > 12 * 1024 * 1024) return 'Chọn ảnh có dung lượng tối đa 12 MB.';
      try {
        photo = await makeAvatar(values.photo);
      } catch {
        return 'Ảnh này chưa mở được. Hãy chọn một tệp JPG, PNG hoặc WebP.';
      }
    }
    const item = { id:existing?.id ?? makeId(), ownerId: existing?.ownerId ?? ownerId, name:values.name, role:values.role, phone:values.phone, photo };
    if (existing) {
      Object.assign(existing, item);
    } else {
      state.workers.push(item);
      const active = project();
      if (!isAdmin() && active && Array.isArray(active.workers) && !active.workers.includes(item.id)) {
        active.workers.push(item.id);
      }
    }
    return { message:existing ? 'Đã cập nhật nhân công.' : 'Đã thêm nhân công.' };
  }, {saveLabel:existing ? 'Lưu thay đổi' : 'Thêm nhân công'});
}

function formProject() {
  return `<p class="form-note">Dự án <strong>${esc(project().name)}</strong></p>`;
}

function workerField(value = '') {
  const list = project() ? projectWorkers(project()) : visibleWorkers();
  const choices = list.map((person) => [person.id, [person.name, person.role].filter(Boolean).join(' · ')]);
  const person = workerById(value);
  return field('worker', 'Chọn nhân công', select('worker', [['', '-- Chọn người --'], ...choices], value, 'required'))
    + `<div id="worker-preview" class="worker-preview">${person ? workerInfo(person) : ''}</div>`;
}

function entryForm(type, existing) {
  const active = project();
  if (!active) return;
  if (existing && !canEditEntry(existing)) {
    notify('Bạn không có quyền sửa giao dịch này.');
    return;
  }
  const advance = type === 'advance';
  const outlay = type === 'outlay';
  if ((advance || outlay) && !state.workers.length) {
    notify('Chưa có danh sách nhân công để chọn.');
    return;
  }
  const defaultDate = latestDate(today, active.start);
  const ownerCats = visibleCategories(active.ownerId);
  const choices = ownerCats.map(({id, name}) => [id, name]);
  if (!advance && !choices.length) {
    notify('Tài khoản của bạn chưa có danh mục chi. Liên hệ Admin để được cấp danh mục.');
    return;
  }
  const titleField = field('title', outlay ? 'Thợ đã mua gì?' : 'Nội dung chi',
    inputText('title', existing?.title, 100, 'required placeholder="Ví dụ Mua 20 bao xi măng"'));
  const details = (advance || outlay ? workerField(existing?.worker) : '') +
    (advance ? '' : titleField + field('category', 'Danh mục', select('category', choices, existing?.category ?? choices[0][0], 'required')));
  const hasReceipt = validAvatar(existing?.receipt);
  const receiptField = advance ? '' : `<div class="receipt-box">
    ${field('receipt', 'Ảnh hóa đơn / phiếu thu (tuỳ chọn)', '<input id="receipt" name="receipt" type="file" accept="image/*">')}
    ${hasReceipt ? `<div class="receipt-preview-wrap">
      <img class="receipt-thumb" src="${esc(existing.receipt)}" alt="Ảnh hóa đơn">
      <label class="check-line"><input name="remove-receipt" type="checkbox" value="yes"> Xóa ảnh hóa đơn này</label>
    </div>` : ''}
  </div>`;
  const isPaidInit = Boolean(existing?.paidAt);
  const paidField = outlay
    ? `<div class="field">
        <label>Trạng thái thanh toán</label>
        <input id="outlay-paid-state" name="outlay-paid-state" type="hidden" value="${isPaidInit ? 'paid' : 'unpaid'}">
        <div class="status-toggle" role="group" aria-label="Trạng thái trả tiền chi hộ">
          <button type="button" class="status-toggle-btn unpaid" data-action="outlay-status" data-val="unpaid" aria-pressed="${!isPaidInit}">Chưa trả tiền</button>
          <button type="button" class="status-toggle-btn paid" data-action="outlay-status" data-val="paid" aria-pressed="${isPaidInit}">${icon('check', 16)} Đã trả tiền</button>
        </div>
      </div>
      <div id="outlay-paid-date-wrap" ${isPaidInit ? '' : 'hidden'}>
        ${field('paid-date', 'Ngày trả tiền', `<input id="paid-date" name="paid-date" type="date" value="${esc(existing?.paidAt || defaultDate)}">`)}
      </div>`
    : '';
  const content = formProject() + details
    + field('amount', 'Số tiền (₫)', moneyInput('amount', existing?.amount))
    + field('date', outlay ? 'Ngày chi hộ' : 'Ngày ghi nhận', dateInput(existing?.date ?? defaultDate, active.start))
    + receiptField + paidField + notes(existing?.note);
  const names = {
    advance:['Thợ ứng tiền', 'Sửa khoản ứng', 'Đã lưu tiền ứng.'],
    expense:['Ghi chi trực tiếp', 'Sửa khoản chi', 'Đã lưu khoản chi.'],
    outlay:['Ghi thợ chi hộ', 'Sửa khoản chi hộ', 'Đã lưu khoản chi hộ.'],
  }[type];
  openDialog(existing ? names[1] : names[0], content, async (values) => {
    const amount = parseMoney(values.amount);
    if (!amount || amount < 1) return 'Nhập số tiền lớn hơn 0.';
    if (!advance && !values.title) return 'Nhập nội dung giao dịch.';
    let paidAt = '';
    if (outlay && values['outlay-paid-state'] === 'paid') {
      paidAt = values['paid-date'] || values.date;
    }
    if (paidAt && paidAt < values.date) return 'Ngày trả tiền phải từ ngày chi hộ trở đi.';
    let receipt = hasReceipt && !values['remove-receipt'] ? existing.receipt : '';
    if (values.receipt?.size) {
      if (values.receipt.size > 12 * 1024 * 1024) return 'Chọn ảnh có dung lượng tối đa 12 MB.';
      try {
        receipt = await makeReceipt(values.receipt);
      } catch {
        return 'Không đọc được ảnh hóa đơn. Hãy thử chọn ảnh JPG, PNG hoặc WebP.';
      }
    }
    const item = {
      id:existing?.id ?? makeId(), project:active.id, type, date:values.date, amount,
      title:values.title ?? '', worker:values.worker ?? '', category:values.category ?? '',
      note:values.note, paidAt, receipt,
      createdBy: existing?.createdBy ?? currentUser().id,
    };
    if (existing) state.entries = state.entries.map((entry) => entry.id === item.id ? item : entry);
    else state.entries.push(item);
    if (view === 'finance' && ledgerTab !== 'all') ledgerTab = type;
    return { message:names[2] };
  });
}

function viewReceipt(id) {
  const item = state.entries.find((entry) => entry.id === id);
  if (!item || !validAvatar(item.receipt)) return;
  const content = `<p class="form-note"><strong>${esc(entryLabel(item))}</strong> · ${money(item.amount)} · Ngày ${dateText(item.date)}</p>
    <img class="receipt-full" src="${esc(item.receipt)}" alt="Ảnh hóa đơn">`;
  openDialog('Ảnh hóa đơn', content, () => ({message:''}), {hideSubmit:true});
}

function reimburse(id) {
  const entry = state.entries.find((item) => item.id === id && item.type === 'outlay' && !item.paidAt);
  if (!entry) return;
  const person = workerById(entry.worker);
  const content = formProject() + `<div class="reimburse-note">
    <strong>${esc(entry.title)}</strong><span>${esc(person?.name || 'Nhân công')} · ${money(entry.amount)}</span>
  </div>` + field('date', 'Ngày đã trả tiền', dateInput(latestDate(today, entry.date), entry.date))
  + '<p class="form-note">Xác nhận đã trả lại khoản chi hộ này. Khoản đã trả sẽ cộng vào Tổng đã chi và không cộng thêm khi quyết toán lương.</p>';
  openDialog('Xác nhận đã trả tiền chi hộ', content, (values) => {
    if (!values.date || values.date < entry.date) return 'Ngày trả tiền phải từ ngày chi hộ trở đi.';
    entry.paidAt = values.date;
    return { message:'Đã đánh dấu Đã trả cho khoản chi hộ.' };
  }, {saveLabel:'Xác nhận đã trả'});
}

function shiftForm(existing) {
  const active = project();
  if (!active) return;
  if (existing && !canEditShift(existing)) {
    notify('Bạn không có quyền sửa bản ghi chấm công này.');
    return;
  }
  if (!state.workers.length) {
    notify('Chưa có nhân công để chấm công.');
    return;
  }
  const direct = existing?.date ?? (view === 'attendance' ? chosenDate : today);
  const currentWorker = existing?.worker ?? (view === 'attendance' ? filterWorker : '');
  const content = formProject() + workerField(currentWorker)
    + `<div class="form-grid">${field('date', 'Ngày làm việc', dateInput(latestDate(direct, active.start), active.start))}
       ${field('units', 'Số công', select('units', workUnits, String(existing?.units ?? 1)))}</div>`
    + notes(existing?.note);
  openDialog(existing ? 'Sửa chấm công' : 'Chấm công từng người', content, (values) => {
    const match = state.shifts.find((item) =>
      item.id !== existing?.id && item.project === active.id && item.worker === values.worker && item.date === values.date);
    if (match) return 'Nhân công đã có bản ghi trong ngày này. Mở ngày đó trên lịch để sửa số công.';
    const row = {
      id:existing?.id ?? makeId(), project:active.id, worker:values.worker, date:values.date,
      units:Number(values.units), note:values.note,
      createdBy: existing?.createdBy ?? currentUser().id,
    };
    if (existing) state.shifts = state.shifts.map((item) => item.id === row.id ? row : item);
    else state.shifts.push(row);
    chooseDay(values.date);
    if (filterWorker && view === 'attendance') filterWorker = values.worker;
    return { message:'Đã lưu chấm công.' };
  });
}

let quickAttDraft = null;

function buildQuickAttRows() {
  const list = projectWorkers(quickAttDraft.active);
  return list.map((person) => {
    const val = quickAttDraft.values.get(person.id) ?? '';
    return `<div class="quick-att-row">
      ${workerInfo(person)}
      <div class="unit-group" role="group" aria-label="Số công của ${esc(person.name)}">
        <button type="button" class="unit-btn" data-action="quick-unit" data-worker="${esc(person.id)}" data-val="1" aria-pressed="${val === '1'}">1 công</button>
        <button type="button" class="unit-btn half" data-action="quick-unit" data-worker="${esc(person.id)}" data-val="0.5" aria-pressed="${val === '0.5'}">Nửa công</button>
        <button type="button" class="unit-btn off" data-action="quick-unit" data-worker="${esc(person.id)}" data-val="0" aria-pressed="${val === '0'}">Nghỉ</button>
      </div>
    </div>`;
  }).join('');
}

function renderQuickAttList() {
  const list = $('#quick-att-list');
  if (list) list.innerHTML = buildQuickAttRows();
  const totalPeople = projectWorkers(quickAttDraft.active).length;
  const chosenCount = [...quickAttDraft.values.values()].filter((v) => v !== '').length;
  const sum = [...quickAttDraft.values.values()].reduce((acc, v) => acc + (v === '' ? 0 : Number(v)), 0);
  const summary = $('#quick-att-summary');
  if (summary) summary.textContent = `Đã chọn ${chosenCount}/${totalPeople} người · Tổng ${number(sum)} công`;
}

function loadQuickAttDate(date) {
  quickAttDraft.date = date;
  quickAttDraft.values = new Map();
  const existing = state.shifts.filter((s) => s.project === quickAttDraft.active.id && s.date === date);
  for (const s of existing) quickAttDraft.values.set(s.worker, String(s.units));
  renderQuickAttList();
}

function quickAttendanceForm() {
  const active = project();
  if (!active) return;
  if (!projectWorkers(active).length) {
    notify('Dự án này chưa có nhân công. Hãy bấm "Thêm thợ vào dự án" trước.');
    return;
  }
  const targetDate = latestDate(today, active.start);
  quickAttDraft = { active, date: targetDate, values: new Map() };
  const existing = state.shifts.filter((s) => s.project === active.id && s.date === targetDate);
  for (const s of existing) quickAttDraft.values.set(s.worker, String(s.units));

  const content = formProject()
    + `<div class="quick-att-toolbar">
        ${field('quick-att-date', 'Ngày chấm công', `<input id="quick-att-date" name="date" type="date" value="${esc(targetDate)}" min="${esc(active.start)}" required>`)}
        <div class="panel-actions">
          ${button('Tất cả 1 công', 'quick-all-full', {kind:'compact'})}
          ${button('Bỏ chọn hết', 'quick-clear-all', {kind:'compact'})}
        </div>
      </div>`
    + `<div id="quick-att-list" class="quick-att-list">${buildQuickAttRows()}</div>`
    + '<p id="quick-att-summary" class="batch-summary" role="status"></p>';

  openDialog('Chấm công nhanh', content, (values) => {
    const date = values.date;
    if (!date || date < active.start) return 'Chọn ngày hợp lệ từ ngày bắt đầu dự án.';
    let added = 0;
    let updated = 0;
    for (const [workerId, val] of quickAttDraft.values) {
      if (val === '') continue;
      const units = Number(val);
      const found = state.shifts.find((s) => s.project === active.id && s.worker === workerId && s.date === date);
      if (found) {
        if (found.units !== units) {
          found.units = units;
          updated += 1;
        }
      } else {
        state.shifts.push({
          id: makeId(), project: active.id, worker: workerId, date, units, note: '',
          createdBy: currentUser().id,
        });
        added += 1;
      }
    }
    if (!added && !updated) return 'Hãy chọn số công cho ít nhất một nhân công (hoặc thay đổi so với trước).';
    chooseDay(date);
    return { message: `Đã lưu chấm công ngày ${dateText(date)} (${added} mới${updated ? `, cập nhật ${updated}` : ''}).` };
  }, {saveLabel:'Lưu chấm công', wide:true});
  renderQuickAttList();
}

let workerDetailState = null;

function renderWorkerDetailBody() {
  if (!workerDetailState) return '';
  const { workerId, month, projectId } = workerDetailState;
  const person = workerById(workerId);
  if (!person) return '';

  const workerProjects = visibleProjects().filter((p) => workerBelongsToProject(workerId, p.id));
  const buildProjRow = (p) => {
    const pShifts = state.shifts.filter((s) => s.project === p.id && s.worker === workerId);
    const pUnits = total(pShifts, 'units');
    const selected = projectId === p.id;
    return `<button type="button" class="worker-proj-row selectable ${p.settled ? 'settled' : ''} ${selected ? 'selected' : ''}" data-action="wd-pick-project" ${attrId(p.id)}>
      <div>
        <strong>${esc(p.name)}</strong>
        ${p.settled ? `<small>Quyết toán: ${p.settledAt ? dateText(p.settledAt) : 'Đã chốt'}</small>` : ''}
      </div>
      <div class="worker-proj-right">
        <strong>${number(pUnits)} công</strong>
      </div>
    </button>`;
  };

  const activeProjects = workerProjects.filter((p) => !p.settled);
  const settledProjects = workerProjects.filter((p) => p.settled);

  const projectsOverviewHtml = `
    <div class="worker-proj-section">
      <div class="worker-proj-section-title">Dự án đang theo (${activeProjects.length})</div>
      ${activeProjects.length ? activeProjects.map(buildProjRow).join('') : '<p class="form-note">Không có dự án đang theo.</p>'}
    </div>
    <div class="worker-proj-section">
      <div class="worker-proj-section-title">Dự án đã quyết toán (${settledProjects.length})</div>
      ${settledProjects.length ? settledProjects.map(buildProjRow).join('') : '<p class="form-note">Chưa có dự án nào đã quyết toán.</p>'}
    </div>`;

  let detailSection = '';
  if (!projectId) {
    detailSection = empty('calendar', 'Chưa chọn dự án. Hãy chọn một dự án ở trên để xem lịch công theo tháng.');
  } else {
    const projShifts = state.shifts
      .filter((s) => s.project === projectId && s.worker === workerId)
      .sort((a, b) => a.date.localeCompare(b.date));
    const monthsMap = new Map();
    for (const s of projShifts) {
      const m = firstOfMonth(s.date);
      monthsMap.set(m, (monthsMap.get(m) ?? 0) + s.units);
    }
    const workMonths = [...monthsMap.keys()].sort();
    const activeMonth = month || workMonths[workMonths.length - 1] || firstOfMonth(today);
    const nextMonth = monthOffset(activeMonth, 1);

    const rangeNote = workMonths.length
      ? (workMonths.length === 1
        ? `Có công trong <strong>${monthText(workMonths[0])}</strong> · Tổng dự án: <strong>${number(total(projShifts, 'units'))} công</strong>`
        : `Có công từ <strong>${monthText(workMonths[0])}</strong> đến <strong>${monthText(workMonths[workMonths.length - 1])}</strong> (${workMonths.length} tháng) · Tổng dự án: <strong>${number(total(projShifts, 'units'))} công</strong>`)
      : 'Nhân công này chưa có ngày công nào trong dự án đã chọn.';

    const monthShifts = projShifts.filter((s) => s.date >= activeMonth && s.date < nextMonth);
    const monthUnits = total(monthShifts, 'units');
    const cells = calendarDates(activeMonth).map((day) => {
      const dayShifts = projShifts.filter((s) => s.date === day);
      const u = total(dayShifts, 'units');
      const outside = day < activeMonth || day >= nextMonth;
      const badge = dayShifts.length ? `<span class="day-load">${u ? number(u) + ' c' : 'Nghỉ'}</span>` : '';
      return `<div class="wd-mini-cell ${outside ? 'outside' : ''} ${dayShifts.length && !outside ? 'has-work' : ''}">
        <span>${Number(day.slice(8))}</span>${badge}
      </div>`;
    }).join('');

    detailSection = `<div class="wd-range-note">${rangeNote}</div>
      <div class="worker-detail-head">
        <strong>${monthText(activeMonth)} · ${number(monthUnits)} công</strong>
        <div class="month-controls">
          ${button('', 'wd-prev', {kind:'icon-btn', symbol:'left', aria:'Tháng trước'})}
          <span class="month-label">${monthText(activeMonth)}</span>
          ${button('', 'wd-next', {kind:'icon-btn', symbol:'right', aria:'Tháng sau'})}
        </div>
      </div>
      <div class="wd-mini-grid">${weekdays.map((d) => `<span class="month-weekday">${d}</span>`).join('')}${cells}</div>`;
  }

  return `<div class="worker-detail-top">
      ${workerInfo(person)}
      ${button('Sửa', 'edit-worker', {symbol:'edit', kind:'compact', attrs:attrId(person.id)})}
    </div>
    ${projectsOverviewHtml}
    <div class="worker-proj-section-title" style="margin-top:4px;">Xem chi tiết theo dự án & tháng</div>
    ${field('wd-project', 'Chọn dự án', select('wd-project', [['', '-- Chọn dự án để xem --'], ...workerProjects.map((p) => [p.id, p.name])], projectId))}
    ${detailSection}`;
}

function updateWorkerDetailModal() {
  const container = $('#worker-detail-body');
  if (container) container.innerHTML = renderWorkerDetailBody();
}

function openWorkerDetail(workerId) {
  const person = workerById(workerId);
  if (!person) return;
  workerDetailState = {
    workerId,
    month: firstOfMonth(today),
    projectId: '',
  };
  openDialog(`Chi tiết công · ${esc(person.name)}`, `<div id="worker-detail-body" class="dialog-body" style="padding:0;">${renderWorkerDetailBody()}</div>`, () => ({message:''}), {wide:true, hideSubmit:true});
}

function assignProjectWorkersModal() {
  const active = project();
  if (!active) return;
  const current = new Set(Array.isArray(active.workers) ? active.workers : []);
  const available = visibleWorkers(active.ownerId).filter((person) => !current.has(person.id));
  if (!available.length) {
    openDialog('Thêm thợ vào dự án', `${formProject()}${empty('workers', 'Tất cả nhân công hiện có đều đã tham gia dự án này.')}`, () => ({message:''}), {hideSubmit:true});
    return;
  }
  const checks = available.map((person) => `<label class="check-line">
    <input type="checkbox" name="proj-worker" value="${esc(person.id)}">
    ${workerInfo(person)}
  </label>`).join('');
  const content = formProject()
    + `<div class="project-checks" style="max-height:42dvh;">${checks}</div>`;
  openDialog('Thêm thợ vào dự án', content, (values) => {
    if (!values._projWorkers.length) return 'Chọn ít nhất một nhân công để thêm vào dự án.';
    active.workers = [...new Set([...current, ...values._projWorkers])];
    return { message: `Đã thêm ${values._projWorkers.length} thợ vào dự án ${active.name}.` };
  }, {saveLabel:'Thêm vào dự án'});
}

let settlementDraft = null;

function settlementWorkersForProject(proj) {
  const stats = summarize(proj.id);
  const ids = new Set([
    ...(Array.isArray(proj.workers) ? proj.workers : []),
    ...stats.shifts.map((s) => s.worker),
    ...stats.entries.filter((e) => e.worker).map((e) => e.worker),
  ]);
  return visibleWorkers(proj.ownerId)
    .filter((w) => ids.has(w.id))
    .map((person) => {
      const units = total(stats.shifts.filter((s) => s.worker === person.id), 'units');
      const advances = total(stats.entries.filter((e) => e.worker === person.id && e.type === 'advance'), 'amount');
      const unpaidOutlays = total(stats.entries.filter((e) => e.worker === person.id && e.type === 'outlay' && !e.paidAt), 'amount');
      const paidOutlays = total(stats.entries.filter((e) => e.worker === person.id && e.type === 'outlay' && e.paidAt), 'amount');
      return { person, units, advances, unpaidOutlays, paidOutlays };
    })
    .filter((row) => row.units > 0 || row.advances > 0 || row.unpaidOutlays > 0 || row.paidOutlays > 0);
}

function renderSettlementStep() {
  if (!settlementDraft) return;
  const { proj, rows, rates, selected, step, markSettled } = settlementDraft;
  const body = $('#settlement-step-body');
  const submitBtn = modal.querySelector('button[type="submit"]');
  if (!body) return;

  if (!rows.length) {
    body.innerHTML = `${formProject()}${empty('workers', 'Dự án chưa có ngày công, tiền ứng hoặc chi hộ nào để quyết toán.')}`;
    if (submitBtn) submitBtn.hidden = true;
    return;
  }

  if (step === 'rates') {
    if (submitBtn) {
      submitBtn.hidden = false;
      submitBtn.textContent = 'Tính bảng lương →';
    }
    const allChecked = selected.size === rows.length;
    const workerInputs = rows.map((row) => {
      const rate = rates.get(row.person.id) ?? 0;
      const checked = selected.has(row.person.id);
      return `<div class="settle-input-row">
        <label class="settle-pick">
          <input type="checkbox" data-settle-pick="${esc(row.person.id)}" ${checked ? 'checked' : ''}>
          ${workerInfo(row.person)}
        </label>
        <div class="settle-rate-field">
          <label for="rate-${esc(row.person.id)}">${number(row.units)} công · Lương/công</label>
          <input id="rate-${esc(row.person.id)}" type="text" inputmode="numeric" data-settle-rate="${esc(row.person.id)}" value="${esc(formatMoneyText(rate))}" placeholder="Nhập lương 1 công">
        </div>
      </div>`;
    }).join('');

    body.innerHTML = `${formProject()}
      <div class="settle-batch-bar">
        <div class="settle-batch-top">
          <strong>Điền nhanh cho nhiều người</strong>
          ${button(allChecked ? 'Bỏ chọn hết' : 'Chọn tất cả', 'settle-toggle-all', {kind:'text-btn compact'})}
        </div>
        <div class="settle-batch-inputs">
          <input id="settle-batch-rate" type="text" inputmode="numeric" data-settle-batch-input placeholder="Nhập mức lương 1 công (VD: 400.000)">
          ${button(`Áp dụng (${selected.size})`, 'settle-apply-batch', {kind:'primary compact'})}
        </div>
      </div>
      <div class="settle-list">${workerInputs}</div>`;
    return;
  }

  // Step 2: Summary — per-worker breakdown FIRST, grand total AT THE BOTTOM
  if (submitBtn) {
    submitBtn.hidden = false;
    submitBtn.textContent = 'Lưu quyết toán';
  }
  let sumWage = 0;
  let sumUnpaidOutlay = 0;
  let sumAdvance = 0;
  let sumNet = 0;
  const workerSummaryRows = rows.map((row) => {
    const rate = rates.get(row.person.id) ?? 0;
    const wage = Math.round(row.units * rate);
    const net = wage + row.unpaidOutlays - row.advances;
    sumWage += wage;
    sumUnpaidOutlay += row.unpaidOutlays;
    sumAdvance += row.advances;
    sumNet += net;
    return `<div class="settle-row">
      <div class="settle-row-top">
        ${workerInfo(row.person)}
        <span class="pill">${number(row.units)} công × ${money(rate)}</span>
      </div>
      <div class="settle-calc-grid">
        <div><span>Tiền công</span><strong>${money(wage)}</strong></div>
        <div><span>+ Chi hộ chờ trả</span><strong>${money(row.unpaidOutlays)}</strong></div>
        <div><span>− Tiền đã ứng</span><strong>${money(row.advances)}</strong></div>
        <div><span>= Thực lãnh</span><strong class="${net < 0 ? 'settle-net-neg' : 'settle-net-pos'}">${net < 0 ? 'Thu lại ' + money(Math.abs(net)) : money(net)}</strong></div>
      </div>
    </div>`;
  }).join('');

  const stats = summarize(proj.id);
  const grandTotalCost = stats.expenses + stats.reimbursed + sumWage + sumUnpaidOutlay;
  const projectDiff = proj.budget - grandTotalCost;

  body.innerHTML = `<div class="settle-step-bar">
      ${formProject()}
      ${button('← Sửa lại đơn giá', 'settle-back-rates', {kind:'compact'})}
    </div>
    <div class="worker-proj-section-title">1. Bảng lương từng nhân công</div>
    <div class="settle-list">${workerSummaryRows}</div>
    <div class="worker-proj-section-title" style="margin-top:6px;">2. Tổng thống kê dự án</div>
    <div class="settlement-summary">
      <div class="settle-box"><small>Tổng lương công</small><strong>${money(sumWage)}</strong></div>
      <div class="settle-box"><small>Cộng chi hộ chưa trả (+)</small><strong>${money(sumUnpaidOutlay)}</strong></div>
      <div class="settle-box"><small>Trừ thợ đã ứng (−)</small><strong>${money(sumAdvance)}</strong></div>
      <div class="settle-box highlight"><small>Thực trả đội thợ</small><strong class="${sumNet < 0 ? 'negative' : ''}">${sumNet < 0 ? 'Thu lại ' + money(Math.abs(sumNet)) : money(sumNet)}</strong></div>
    </div>
    <div class="daily-total" style="border-radius:10px;border:1px solid var(--line);flex-wrap:wrap;">
      <span>Tổng chi phí dự án sau quyết toán: <strong>${money(grandTotalCost)}</strong></span>
      <strong class="${projectDiff < 0 ? 'negative' : 'settle-net-pos'}">${projectDiff < 0 ? 'Vượt ngân sách ' + money(Math.abs(projectDiff)) : 'Dư ngân sách ' + money(projectDiff)}</strong>
    </div>
    <label class="check-line"><input id="mark-settled-check" name="mark-settled" type="checkbox" value="yes" ${markSettled ? 'checked' : ''}> Đánh dấu dự án đã chốt quyết toán</label>`;
}

function openSettlementModal() {
  const active = project();
  if (!active) return;
  const rows = settlementWorkersForProject(active);
  const rates = new Map();
  let hasSavedRates = rows.length > 0;
  for (const row of rows) {
    const savedRate = Number(active.rates?.[row.person.id] ?? 0);
    rates.set(row.person.id, savedRate);
    if (row.units > 0 && !savedRate) hasSavedRates = false;
  }
  settlementDraft = {
    proj: active,
    rows,
    rates,
    selected: new Set(),
    step: active.settled && hasSavedRates ? 'summary' : 'rates',
    markSettled: active.settled,
  };

  openDialog(`Quyết toán · ${esc(active.name)}`, `<div id="settlement-step-body" class="dialog-body" style="padding:0;"></div>`, () => {
    if (settlementDraft.step === 'rates') {
      const missing = settlementDraft.rows.find((r) => r.units > 0 && !(settlementDraft.rates.get(r.person.id) > 0));
      if (missing) return `Vui lòng nhập lương 1 công cho ${missing.person.name}.`;
      settlementDraft.step = 'summary';
      $('#form-error').hidden = true;
      renderSettlementStep();
      return { stayOpen: true };
    }
    active.rates = active.rates ?? {};
    for (const [wid, val] of settlementDraft.rates) {
      active.rates[wid] = val;
    }
    const markSettled = Boolean($('#mark-settled-check')?.checked);
    active.settled = markSettled;
    active.settledAt = markSettled ? (active.settledAt || today) : '';
    return { message: markSettled ? `Đã lưu đơn giá và chốt quyết toán dự án ${active.name}.` : 'Đã lưu đơn giá lương công cho dự án.' };
  }, {saveLabel:'Tính bảng lương →', wide:true, confirmTitle:'Xác nhận lưu quyết toán?', confirmMessage:'Bạn có chắc muốn lưu bảng quyết toán này cho dự án không?'});
  renderSettlementStep();
}

function renderPayrollBody(proj) {
  const rows = settlementWorkersForProject(proj);
  if (!rows.length) return empty('workers', 'Dự án chưa có nhân công hoặc ngày công nào.');
  let totalNet = 0;
  let paidCount = 0;
  const listHtml = rows.map((row) => {
    const rate = Number(proj.rates?.[row.person.id] ?? 400000);
    const wage = Math.round(row.units * rate);
    const net = wage + row.unpaidOutlays - row.advances;
    totalNet += net;
    const isPaid = Boolean(proj.paidSalaries?.[row.person.id]);
    if (isPaid) paidCount += 1;
    const detailLine = [
      `${number(row.units)} công × ${money(rate)}`,
      row.unpaidOutlays ? `+ Chi hộ ${money(row.unpaidOutlays)}` : '',
      row.advances ? `− Ứng ${money(row.advances)}` : '',
    ].filter(Boolean).join(' · ');
    return `<div class="payroll-row ${isPaid ? 'paid' : ''}">
      <div style="min-width:0;flex:1;">
        ${workerInfo(row.person)}
        <div class="payroll-sub" style="margin-top:5px;">${esc(detailLine)}</div>
      </div>
      <div class="payroll-right">
        <span class="payroll-amount ${net < 0 ? 'negative' : ''}">${net < 0 ? 'Thu lại ' + money(Math.abs(net)) : money(net)}</span>
        ${button(isPaid ? 'Đã trả lương' : 'Đánh dấu đã trả', 'toggle-salary-paid', {
          symbol: isPaid ? 'check' : '',
          kind: isPaid ? 'compact primary' : 'compact',
          attrs: attrId(row.person.id),
        })}
      </div>
    </div>`;
  }).join('');

  return `${formProject()}
    <div class="daily-total" style="border-radius:10px;border:1px solid var(--line);">
      <span>Đã trả lương: <strong>${paidCount}/${rows.length} người</strong></span>
      <strong>Tổng: ${totalNet < 0 ? 'Thu lại ' + money(Math.abs(totalNet)) : money(totalNet)}</strong>
    </div>
    <div class="payroll-list">${listHtml}</div>`;
}

function openPayrollModal() {
  const active = project();
  if (!active || !active.settled) return;
  openDialog(`Bảng trả lương · ${esc(active.name)}`, `<div id="payroll-body" class="dialog-body" style="padding:0;">${renderPayrollBody(active)}</div>`, () => ({message:''}), {wide:true, hideSubmit:true});
}

function confirmDelete(kind, id) {
  const entry = kind === 'entries';
  const title = entry ? 'Xóa giao dịch?' : 'Xóa bản ghi chấm công?';
  const content = entry ? 'Ngân sách còn lại sẽ được tính lại theo các giao dịch còn trong sổ.' : 'Số công của dự án sẽ được tính lại.';
  openDialog(title, `<p>${content}</p>`, () => {
    state[kind] = state[kind].filter((item) => item.id !== id);
    return { message: entry ? 'Đã xóa giao dịch.' : 'Đã xóa bản ghi chấm công.' };
  }, { saveLabel:'Xác nhận xóa', danger:true, skipConfirm:true });
}

function formError(text) {
  const message = $('#form-error');
  message.textContent = text;
  message.hidden = false;
}

modal.addEventListener('cancel', (event) => {
  if (submitting) event.preventDefault();
});

modal.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitting) return;
  submitting = true;
  const submitButton = event.target.querySelector('button[type="submit"]');
  if (submitButton) submitButton.disabled = true;
  const formData = new FormData(event.target);
  const values = Object.fromEntries(Array.from(formData, ([key, value]) => [key, typeof value === 'string' ? value.trim() : value]));
  values._projectIds = formData.getAll('user-project');
  values._projWorkers = formData.getAll('proj-worker');
  const previous = {state:JSON.stringify(state), view, chosenDate, filterWorker, ledgerTab};
  try {
    const result = await submitDialog(values);
    if (typeof result === 'string') {
      formError(result);
      return;
    }
    if (result?.stayOpen) return;
    if (!dialogOpts.skipConfirm && !dialogOpts.hideSubmit) {
      const ok = await askConfirm(
        dialogOpts.confirmTitle || 'Xác nhận lưu?',
        dialogOpts.confirmMessage || 'Bạn có chắc muốn lưu thay đổi này không?',
        dialogOpts.danger ? 'Xác nhận' : 'Đồng ý lưu',
        dialogOpts.danger
      );
      if (!ok) {
        state = JSON.parse(previous.state);
        view = previous.view;
        filterWorker = previous.filterWorker;
        ledgerTab = previous.ledgerTab;
        chooseDay(previous.chosenDate);
        return;
      }
    }
    persist(result.message, true);
    modal.close();
    render();
  } catch (error) {
    state = JSON.parse(previous.state);
    view = previous.view;
    filterWorker = previous.filterWorker;
    ledgerTab = previous.ledgerTab;
    chooseDay(previous.chosenDate);
    modal.close();
    render();
    notify(error?.name === 'QuotaExceededError'
      ? 'Bộ nhớ trình duyệt đã đầy. Hãy gỡ bớt ảnh trước khi lưu lại.'
      : 'Chưa lưu được thay đổi. Vui lòng thử lại.');
  } finally {
    submitting = false;
    if (submitButton) submitButton.disabled = false;
  }
});

document.addEventListener('submit', (event) => {
  if (event.target.id !== 'login-form') return;
  event.preventDefault();
  const username = $('#login-username').value.trim().toLowerCase();
  const password = $('#login-password').value.trim();
  const found = state.users.find((u) => (u.username.toLowerCase() === username || (u.phone && u.phone.replace(/\s+/g, '') === username.replace(/\s+/g, ''))) && u.password === password);
  const err = $('#login-error');
  if (!found) {
    err.textContent = 'Sai tên đăng nhập hoặc mật khẩu. Thử "admin / 1234" hoặc "user / 1234".';
    err.hidden = false;
    return;
  }
  if (!found.active) {
    err.textContent = 'Tài khoản này đang bị tạm khóa. Liên hệ Quản trị viên.';
    err.hidden = false;
    return;
  }
  loginAs(found);
});

document.addEventListener('input', (event) => {
  const input = event.target;
  if (input.id === 'contractors-search') {
    contractorsSearch = input.value;
    const pos = input.selectionStart ?? contractorsSearch.length;
    render();
    const nextInput = $('#contractors-search');
    if (nextInput) {
      nextInput.focus({ preventScroll: true });
      nextInput.setSelectionRange(pos, pos);
    }
    return;
  }
  if (input.id === 'workers-search') {
    workersSearch = input.value;
    const pos = input.selectionStart ?? workersSearch.length;
    render();
    const nextInput = $('#workers-search');
    if (nextInput) {
      nextInput.focus({ preventScroll: true });
      nextInput.setSelectionRange(pos, pos);
    }
    return;
  }
  if (input.matches('[data-settle-batch-input]')) {
    input.value = formatMoneyText(input.value);
    return;
  }
  if (input.matches('[data-settle-rate]') && settlementDraft) {
    const wid = input.dataset.settleRate;
    const val = parseMoney(input.value);
    input.value = formatMoneyText(val);
    settlementDraft.rates.set(wid, val);
    return;
  }
  if (!input.matches('[data-money-input]')) return;
  const formatted = formatMoneyText(input.value);
  input.value = formatted;
  const wordsEl = $('#' + input.id + '-words');
  if (wordsEl) wordsEl.textContent = moneyToWords(formatted);
});

function changeProject(id, focus) {
  if (id && !visibleProjects().some((item) => item.id === id)) return;
  state.active = id;
  if (project()) chooseDay(latestDate(today, project().start));
  persist();
  if (focus) render(focus);
  else navigate(isAdmin() ? 'overview' : 'home');
}

document.addEventListener('change', (event) => {
  updateBatchSelection(event.target);
  if (event.target.matches('[data-settle-pick]') && settlementDraft) {
    const wid = event.target.dataset.settlePick;
    if (event.target.checked) settlementDraft.selected.add(wid);
    else settlementDraft.selected.delete(wid);
    const applyBtn = modal.querySelector('[data-action="settle-apply-batch"]');
    if (applyBtn) applyBtn.textContent = `Áp dụng (${settlementDraft.selected.size})`;
    const toggleBtn = modal.querySelector('[data-action="settle-toggle-all"]');
    if (toggleBtn) toggleBtn.textContent = settlementDraft.selected.size === settlementDraft.rows.length ? 'Bỏ chọn hết' : 'Chọn tất cả';
    return;
  }
  if (event.target.id === 'mark-settled-check' && settlementDraft) {
    settlementDraft.markSettled = event.target.checked;
    return;
  }
  const { id, value } = event.target;
  if (id === 'worker') {
    const person = workerById(value);
    $('#worker-preview').innerHTML = person ? workerInfo(person) : '';
  }
  if (id === 'active-project') changeProject(value, '#active-project');
  if (id === 'workers-project-filter') {
    workersProjectFilter = value;
    render('#workers-project-filter');
  }
  if (id === 'filter-worker') {
    filterWorker = value;
    render('#filter-worker');
  }
  if (id === 'quick-att-date' && quickAttDraft) {
    loadQuickAttDate(value);
  }
  if (id === 'wd-project' && workerDetailState) {
    workerDetailState.projectId = value;
    if (value) {
      const projShifts = state.shifts.filter((s) => s.project === value && s.worker === workerDetailState.workerId).sort((a, b) => a.date.localeCompare(b.date));
      workerDetailState.month = projShifts.length ? firstOfMonth(projShifts[projShifts.length - 1].date) : firstOfMonth(today);
    }
    updateWorkerDetailModal();
  }
  if (id === 'user-role') {
    const box = $('#user-projects-box');
    if (box) box.hidden = value === 'admin';
  }
});

function clickedDay(date) {
  chooseDay(date);
  render(`[data-action="calendar-day"][data-date="${date}"]`);
  if (window.matchMedia('(max-width: 650px)').matches) $('#day-detail')?.scrollIntoView({ block:'nearest' });
}

function changeMonth(offset, action) {
  chooseDay(monthOffset(shownMonth, offset));
  render(`[data-action="${action}"]`);
}

const actions = {
  'demo-login': ({id}) => loginAs(state.users.find((u) => u.id === id)),
  logout: () => logout(),
  go: ({id}) => navigate(id),
  'new-project': () => createProject(),
  'new-worker': () => createWorker(),
  'edit-worker': ({id}) => {
    const item = workerById(id);
    if (item) createWorker(item);
  },
  'assign-project-workers': () => assignProjectWorkersModal(),
  'open-settlement': () => openSettlementModal(),
  'settle-toggle-all': () => {
    if (!settlementDraft) return;
    const selectAll = settlementDraft.selected.size < settlementDraft.rows.length;
    settlementDraft.selected = new Set(selectAll ? settlementDraft.rows.map((r) => r.person.id) : []);
    renderSettlementStep();
  },
  'settle-apply-batch': () => {
    if (!settlementDraft) return;
    const rate = parseMoney($('#settle-batch-rate')?.value);
    if (!settlementDraft.selected.size) {
      formError('Chọn ít nhất một nhân công để áp dụng mức lương.');
      return;
    }
    if (!rate || rate < 1) {
      formError('Nhập mức lương 1 công lớn hơn 0 trước khi áp dụng.');
      return;
    }
    $('#form-error').hidden = true;
    for (const wid of settlementDraft.selected) {
      settlementDraft.rates.set(wid, rate);
    }
    renderSettlementStep();
    notify(`Đã áp dụng ${money(rate)}/công cho ${settlementDraft.selected.size} nhân công.`);
  },
  'settle-back-rates': () => {
    if (!settlementDraft) return;
    settlementDraft.step = 'rates';
    $('#form-error').hidden = true;
    renderSettlementStep();
  },
  'open-payroll': () => openPayrollModal(),
  'toggle-salary-paid': async ({id}) => {
    const active = project();
    if (!active || !active.settled) return;
    active.paidSalaries = active.paidSalaries ?? {};
    const nextPaid = !active.paidSalaries[id];
    const person = workerById(id);
    const ok = await askConfirm(
      nextPaid ? 'Xác nhận đã trả lương?' : 'Chuyển về chưa trả lương?',
      nextPaid
        ? `Xác nhận đã thanh toán đầy đủ lương cho ${person?.name ?? 'nhân công này'}?`
        : `Chuyển trạng thái của ${person?.name ?? 'nhân công này'} về chưa trả lương?`,
      nextPaid ? 'Đã trả lương' : 'Xác nhận'
    );
    if (!ok) return;
    active.paidSalaries[id] = nextPaid;
    persist();
    const body = $('#payroll-body');
    if (body) body.innerHTML = renderPayrollBody(active);
    render();
  },
  'new-user': () => userForm(),
  'select-project': ({id}) => changeProject(id),
  'worker-calendar': ({id}) => {
    filterWorker = id;
    attendanceScope = 'all';
    chooseDay(latestDate(today, project().start));
    navigate('attendance');
  },
  'workers-scope': ({id}) => {
    workersScope = id;
    render(`[data-action="workers-scope"][data-id="${id}"]`);
  },
  'attendance-scope': ({id}) => {
    attendanceScope = id;
    render(`[data-action="attendance-scope"][data-id="${id}"]`);
  },
  'worker-detail': ({id}) => openWorkerDetail(id),
  'wd-pick-project': ({id}) => {
    if (!workerDetailState) return;
    workerDetailState.projectId = id;
    const projShifts = state.shifts.filter((s) => s.project === id && s.worker === workerDetailState.workerId).sort((a, b) => a.date.localeCompare(b.date));
    workerDetailState.month = projShifts.length ? firstOfMonth(projShifts[projShifts.length - 1].date) : firstOfMonth(today);
    updateWorkerDetailModal();
  },
  'wd-pick-month': ({id}) => {
    if (!workerDetailState) return;
    workerDetailState.month = id;
    updateWorkerDetailModal();
  },
  'wd-prev': () => {
    if (!workerDetailState) return;
    workerDetailState.month = monthOffset(workerDetailState.month, -1);
    updateWorkerDetailModal();
  },
  'wd-next': () => {
    if (!workerDetailState) return;
    workerDetailState.month = monthOffset(workerDetailState.month, 1);
    updateWorkerDetailModal();
  },
  'new-expense': () => entryForm('expense'),
  'new-advance': () => entryForm('advance'),
  'new-outlay': () => entryForm('outlay'),
  'outlay-status': ({val}) => {
    const hidden = $('#outlay-paid-state');
    const dateWrap = $('#outlay-paid-date-wrap');
    if (hidden) hidden.value = val;
    if (dateWrap) dateWrap.hidden = val !== 'paid';
    modal.querySelectorAll('[data-action="outlay-status"]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.val === val));
    });
  },
  'view-receipt': ({id}) => viewReceipt(id),
  reimburse: ({id}) => reimburse(id),
  'new-contractor': () => contractorForm(),
  'edit-contractor': ({id}) => {
    const u = userById(id);
    if (u) contractorForm(u);
  },
  'open-contractor': ({id}) => {
    selectedContractorId = id;
    adminContractorTab = 'categories';
    navigate('admin-contractor-detail');
  },
  'back-contractors': () => {
    selectedContractorId = '';
    navigate('admin-contractors');
  },
  'contractor-tab': ({id}) => {
    adminContractorTab = id;
    render(`[data-action="contractor-tab"][data-id="${id}"]`);
  },
  'toggle-contractor-active': async ({id}) => {
    if (!isAdmin()) return;
    const u = userById(id);
    if (!u || u.role !== 'user') return;
    const next = !u.active;
    const ok = await askConfirm(
      next ? 'Mở khóa tài khoản chủ thầu?' : 'Khóa tài khoản chủ thầu?',
      next ? `Cho phép ${u.name} đăng nhập lại vào hệ thống?` : `${u.name} sẽ không thể đăng nhập cho đến khi được mở khóa.`,
      next ? 'Mở khóa' : 'Khóa tài khoản',
      !next
    );
    if (!ok) return;
    u.active = next;
    persist(next ? `Đã mở khóa tài khoản ${u.name}.` : `Đã khóa tài khoản ${u.name}.`);
    render();
  },
  'new-admin': () => adminStaffForm(),
  'edit-admin': ({id}) => {
    const u = userById(id);
    if (u) adminStaffForm(u);
  },
  'new-category': () => categoryForm(null, selectedContractorId),
  'admin-edit': ({kind,id}) => adminEdit(kind, id),
  'admin-delete': ({kind,id}) => adminDelete(kind, id),
  'quick-attendance': () => quickAttendanceForm(),
  'quick-unit': ({worker, val}) => {
    if (!quickAttDraft) return;
    if (quickAttDraft.values.get(worker) === val) quickAttDraft.values.delete(worker);
    else quickAttDraft.values.set(worker, val);
    renderQuickAttList();
  },
  'quick-all-full': () => {
    if (!quickAttDraft) return;
    projectWorkers(quickAttDraft.active).forEach((w) => quickAttDraft.values.set(w.id, '1'));
    renderQuickAttList();
  },
  'quick-clear-all': () => {
    if (!quickAttDraft) return;
    quickAttDraft.values.clear();
    renderQuickAttList();
  },
  'money-add': ({target, step}) => {
    const input = $('#' + target);
    if (!input) return;
    const next = parseMoney(input.value) + Number(step);
    input.value = formatMoneyText(next);
    const wordsEl = $('#' + target + '-words');
    if (wordsEl) wordsEl.textContent = moneyToWords(next);
    input.focus();
  },
  'money-clear': ({target}) => {
    const input = $('#' + target);
    if (!input) return;
    input.value = '';
    const wordsEl = $('#' + target + '-words');
    if (wordsEl) wordsEl.textContent = '';
    input.focus();
  },
  'new-batch': () => batchForm(),
  'batch-day': ({date}) => pickBatchDay(date),
  'batch-prev': () => moveBatchMonth(-1, 'batch-prev'),
  'batch-next': () => moveBatchMonth(1, 'batch-next'),
  'batch-people': () => toggleBatchWorkers(),
  'edit-entry': ({id}) => {
    const item = state.entries.find((entry) => entry.id === id);
    if (item) entryForm(item.type, item);
  },
  'delete-entry': ({id}) => confirmDelete('entries', id),
  'finance-tab': ({id}) => {
    ledgerTab = id;
    render(`[data-action="finance-tab"][data-id="${id}"]`);
  },
  'open-day': ({date}) => {
    filterWorker = '';
    chooseDay(date);
    navigate('attendance');
  },
  'calendar-day': ({date}) => clickedDay(date),
  'previous-month': () => changeMonth(-1, 'previous-month'),
  'next-month': () => changeMonth(1, 'next-month'),
  'new-shift': () => shiftForm(),
  'edit-shift': ({id}) => {
    const item = state.shifts.find((shift) => shift.id === id);
    if (item) shiftForm(item);
  },
  'delete-shift': ({id}) => confirmDelete('shifts', id),
  'close-dialog': () => { if (!submitting) modal.close(); },
};

document.addEventListener('click', (event) => {
  const control = event.target.closest('[data-action]');
  if (control) actions[control.dataset.action]?.(control.dataset);
});

const workUnits = [['1', '1 công · Cả ngày'], ['0.5', '0,5 công · Nửa ngày'], ['0', '0 công · Nghỉ']];
let batchDraft;

function calendarDates(month) {
  const start = addDays(month, -weekday(month));
  const last = addDays(monthOffset(month, 1), -1);
  const cells = Number(last.slice(8)) + weekday(month) + 6 - weekday(last);
  return Array.from({length:cells}, (_, index) => addDays(start, index));
}

function batchDateView() {
  const {month, active, dates} = batchDraft;
  const days = calendarDates(month).map((day) => {
    const outside = firstOfMonth(day) !== month;
    const pressed = dates.has(day);
    const unavailable = day < active.start;
    return `<button type="button" class="batch-cell ${outside ? 'outside' : ''}" data-action="batch-day"
      ${attrDate(day)} aria-label="${dateText(day)}" aria-pressed="${pressed}" ${unavailable ? 'disabled' : ''}>${Number(day.slice(8))}</button>`;
  }).join('');
  return `<div class="month-controls">
    ${button('', 'batch-prev', {kind:'icon-btn', symbol:'left', aria:'Tháng trước'})}
    <span class="month-label">${monthText(month)}</span>
    ${button('', 'batch-next', {kind:'icon-btn', symbol:'right', aria:'Tháng sau'})}
  </div>
  <div class="batch-calendar-grid">${weekdays.map((day) => `<span>${day}</span>`).join('')}${days}</div>`;
}

function batchOverrides() {
  const dates = [...batchDraft.dates.keys()].sort();
  if (!dates.length) return '';
  return `<details class="batch-overrides" ${batchDraft.showOverrides ? 'open' : ''}>
    <summary>Đặt số công riêng cho từng ngày</summary>
    <div class="override-list">${dates.map((day) => {
      const id = 'override-' + day;
      return `<div class="override-row"><label for="${id}">${dateText(day)}</label>
        ${select(id, [['', 'Theo mức chung'], ...workUnits], batchDraft.dates.get(day), `data-override="${day}"`)}
      </div>`;
    }).join('')}</div>
  </details>`;
}

function batchConflicts() {
  const {active, dates, people} = batchDraft;
  return state.shifts.filter((item) => item.project === active.id && people.has(item.worker) && dates.has(item.date));
}

function renderBatchSummary() {
  const {people, dates, replace} = batchDraft;
  const conflicts = batchConflicts().length;
  const records = people.size * dates.size;
  $('#batch-summary').textContent = `${people.size} người × ${dates.size} ngày · ${number(records - conflicts)} bản ghi mới${conflicts ? ` · ${number(conflicts)} bản ghi sẽ ${replace ? 'cập nhật' : 'giữ nguyên'}` : ''}`;
}

function renderBatchCalendar(focus) {
  batchDraft.showOverrides = $('#batch-overrides details')?.open ?? batchDraft.showOverrides;
  $('#batch-calendar').innerHTML = batchDateView();
  $('#batch-overrides').innerHTML = batchOverrides();
  renderBatchSummary();
  if (focus) $(focus)?.focus({preventScroll:true});
}

function pickBatchDay(day) {
  const {dates, active} = batchDraft;
  if (day < active.start) return;
  if (dates.has(day)) dates.delete(day);
  else dates.set(day, '');
  renderBatchCalendar(`[data-action="batch-day"][data-date="${day}"]`);
}

function moveBatchMonth(offset, action) {
  batchDraft.month = monthOffset(batchDraft.month, offset);
  renderBatchCalendar(`[data-action="${action}"]`);
}

function toggleBatchWorkers() {
  const list = projectWorkers(batchDraft.active);
  const selectAll = batchDraft.people.size < list.length;
  batchDraft.people = new Set(selectAll ? list.map((person) => person.id) : []);
  modal.querySelectorAll('[data-batch-worker]').forEach((input) => { input.checked = selectAll; });
  $('#batch-select-all').textContent = selectAll ? 'Bỏ chọn tất cả' : 'Chọn tất cả';
  renderBatchSummary();
}

function updateBatchSelection(control) {
  if (!modal.open || !batchDraft) return;
  const person = control.dataset?.batchWorker;
  if (person) {
    if (control.checked) batchDraft.people.add(person);
    else batchDraft.people.delete(person);
    $('#batch-select-all').textContent = batchDraft.people.size === projectWorkers(batchDraft.active).length ? 'Bỏ chọn tất cả' : 'Chọn tất cả';
    renderBatchSummary();
  }
  if (control.dataset?.override) batchDraft.dates.set(control.dataset.override, control.value);
  if (control.id === 'batch-replace') {
    batchDraft.replace = control.checked;
    renderBatchSummary();
  }
}

function saveBatch(values) {
  const {active, people, dates, replace} = batchDraft;
  if (!people.size) return 'Chọn ít nhất một nhân công.';
  if (!dates.size) return 'Chọn ít nhất một ngày trên lịch.';
  const index = new Map(batchConflicts().map((record) => [record.worker + '|' + record.date, record]));
  const writes = [];
  let updated = 0;
  for (const [date, override] of dates) {
    const units = Number(override || values['batch-units']);
    for (const worker of people) {
      const existing = index.get(worker + '|' + date);
      if (existing) {
        if (replace && canEditShift(existing)) {
          existing.units = units;
          if (values.note) existing.note = values.note;
          updated += 1;
        }
      } else {
        writes.push({id:makeId(), project:active.id, worker, date, units, note:values.note, createdBy: currentUser().id});
      }
    }
  }
  if (!writes.length && !updated) return 'Các bản ghi được chọn đã có công. Chọn cập nhật bản ghi đã có hoặc chọn ngày khác.';
  state.shifts = state.shifts.concat(writes);
  const skipped = index.size - updated;
  filterWorker = '';
  chooseDay([...dates.keys()].sort()[0]);
  view = 'attendance';
  return {message:`Đã ghi ${number(writes.length)} bản ghi mới${updated ? `, cập nhật ${number(updated)}` : ''}${skipped ? `, giữ nguyên ${number(skipped)}` : ''}.`};
}

function batchForm() {
  const active = project();
  if (!active) return;
  if (!projectWorkers(active).length) {
    notify('Dự án này chưa có nhân công. Hãy bấm "Thêm thợ vào dự án" trước.');
    return;
  }
  const start = latestDate(chosenDate, active.start);
  batchDraft = {
    active, month:firstOfMonth(start), people:new Set(), dates:new Map(), replace:false, showOverrides:false,
  };
  const checklist = projectWorkers(active).map((person) => `<label class="batch-person">
    <input type="checkbox" data-batch-worker="${esc(person.id)}">${workerInfo(person)}
  </label>`).join('');
  const content = formProject()
    + `<div class="batch-layout">
      <fieldset class="batch-box">
        <legend>Nhân công</legend>
        ${button('Chọn tất cả', 'batch-people', {kind:'text-btn', attrs:'id="batch-select-all"'})}
        <div class="batch-people">${checklist}</div>
      </fieldset>
      <fieldset class="batch-box">
        <legend>Ngày làm việc</legend>
        <div id="batch-calendar">${batchDateView()}</div>
      </fieldset>
    </div>`
    + field('batch-units', 'Số công mỗi ngày', select('batch-units', workUnits, '1'))
    + '<div id="batch-overrides"></div>'
    + '<label class="check-line"><input id="batch-replace" type="checkbox"> Cập nhật bản ghi đã có</label>'
    + notes()
    + '<p id="batch-summary" class="batch-summary" role="status"></p>';
  openDialog('Chấm công nhiều ngày', content, saveBatch, {saveLabel:'Lưu chấm công', wide:true});
  renderBatchSummary();
}

function contractorStats(contractorId) {
  const projects = visibleProjects(contractorId);
  const workers = visibleWorkers(contractorId);
  const categories = visibleCategories(contractorId);
  const projIds = new Set(projects.map((p) => p.id));
  const spent = projects.reduce((sum, p) => sum + summarize(p.id).spent, 0);
  const settledCount = projects.filter((p) => p.settled).length;
  return { projects, workers, categories, projIds, spent, settledCount };
}

function contractorListRow(u) {
  const st = contractorStats(u.id);
  return `<div class="contractor-card">
    <div class="contractor-main">
      <span class="avatar">${icon('person', 19)}</span>
      <div class="contractor-info">
        <strong>${esc(u.name)} <span class="status-dot ${u.active ? 'active' : 'locked'}">${u.active ? 'Hoạt động' : 'Đã khóa'}</span></strong>
        <small>TK: ${esc(u.username)}${u.phone ? ' · ' + esc(u.phone) : ''} · ${st.projects.length} dự án · ${st.workers.length} thợ · ${st.categories.length} danh mục</small>
      </div>
    </div>
    <div class="contractor-actions">
      ${button('Quản lý', 'open-contractor', {kind:'primary compact', attrs:attrId(u.id)})}
      ${button('Sửa', 'edit-contractor', {symbol:'edit', kind:'compact', attrs:attrId(u.id)})}
      ${button(u.active ? 'Khóa' : 'Mở', 'toggle-contractor-active', {kind:'compact', attrs:attrId(u.id)})}
    </div>
  </div>`;
}

function adminOverviewPage() {
  if (!isAdmin()) return '';
  const contractors = state.users.filter((u) => u.role === 'user');
  const activeContractors = contractors.filter((u) => u.active).length;
  const totalProjects = state.projects.length;
  const settledProjects = state.projects.filter((p) => p.settled).length;
  const totalWorkers = state.workers.length;
  const totalSpent = state.projects.reduce((sum, p) => sum + summarize(p.id).spent, 0);

  const rows = contractors.map(contractorListRow).join('');
  return `${heading('Tổng quan hệ thống', '', button('Cấp tài khoản chủ thầu', 'new-contractor', {symbol:'plus', kind:'primary'}))}
    <section class="grid metrics" aria-label="Thống kê toàn hệ thống">
      ${metric('Chủ thầu', `${contractors.length}`, `${activeContractors} đang hoạt động`, 'workers', 'blue')}
      ${metric('Tổng dự án', `${totalProjects}`, `${totalProjects - settledProjects} đang thi công · ${settledProjects} quyết toán`, 'folder', 'mint')}
      ${metric('Tổng nhân công', `${totalWorkers} người`, 'Thuộc tất cả các chủ thầu', 'person', 'amber')}
      ${metric('Tổng đã chi', money(totalSpent), 'Cộng dồn toàn hệ thống', 'wallet', 'mint')}
    </section>
    <section class="panel">
      ${panelHead('Danh sách chủ thầu', 'workers', button('Xem tất cả', 'go', {kind:'text-btn', attrs:attrId('admin-contractors')}), `${contractors.length} chủ thầu độc lập`)}
      ${rows || empty('workers', 'Chưa có chủ thầu nào. Bấm "Cấp tài khoản chủ thầu" để tạo mới.')}
    </section>`;
}

function adminContractorsPage() {
  if (!isAdmin()) return '';
  const query = contractorsSearch.trim().toLocaleLowerCase('vi');
  const contractors = state.users.filter((u) => {
    if (u.role !== 'user') return false;
    if (!query) return true;
    const hay = `${u.name} ${u.username} ${u.phone ?? ''}`.toLocaleLowerCase('vi');
    return hay.includes(query);
  });
  const rows = contractors.map(contractorListRow).join('');
  return `${heading('Quản lý Chủ thầu', '', button('Cấp tài khoản chủ thầu', 'new-contractor', {symbol:'plus', kind:'primary'}))}
    <div style="margin-bottom:14px;">
      <input id="contractors-search" type="search" value="${esc(contractorsSearch)}" placeholder="Tìm chủ thầu theo tên, tên đăng nhập hoặc SĐT..." aria-label="Tìm chủ thầu">
    </div>
    <section class="panel">
      ${panelHead('Danh sách tài khoản chủ thầu', 'workers', '', `${contractors.length} tài khoản`)}
      ${rows || empty('workers', 'Không tìm thấy chủ thầu phù hợp.')}
    </section>`;
}

function adminContractorDetailPage() {
  if (!isAdmin()) return '';
  const contractor = userById(selectedContractorId);
  if (!contractor || contractor.role !== 'user') return adminContractorsPage();
  const st = contractorStats(contractor.id);

  const tabsHtml = [
    ['categories', `Danh mục (${st.categories.length})`],
    ['projects', `Dự án (${st.projects.length})`],
    ['workers', `Nhân công (${st.workers.length})`],
  ].map(([id, label]) => button(label, 'contractor-tab', {
    attrs: `${attrId(id)} aria-pressed="${adminContractorTab === id}"`,
  })).join('');

  let panelAction = '';
  let listRows = '';
  if (adminContractorTab === 'categories') {
    panelAction = button('Thêm danh mục', 'new-category', {symbol:'plus', kind:'primary compact'});
    listRows = st.categories.map((c) => {
      const used = state.entries.filter((e) => e.category === c.id).length;
      return `<div class="daily-item">
        <span class="metric-icon">${icon('tag', 17)}</span>
        <div class="daily-item-body">
          <div class="daily-line-top"><span class="daily-name">${esc(c.name)}</span></div>
          <div class="daily-line-bottom">
            <span class="daily-role">${used} giao dịch sử dụng</span>
            <div class="daily-actions">
              ${button('Sửa', 'admin-edit', {kind:'text-btn compact', symbol:'edit', attrs:`${attrId(c.id)} data-kind="categories"`})}
              ${button('Xóa', 'admin-delete', {kind:'text-btn compact danger-text', symbol:'trash', attrs:`${attrId(c.id)} data-kind="categories"`})}
            </div>
          </div>
        </div>
      </div>`;
    }).join('') || empty('tag', 'Chủ thầu chưa có danh mục chi nào.');
  } else if (adminContractorTab === 'projects') {
    panelAction = button('Tạo dự án hộ', 'new-project', {symbol:'plus', kind:'primary compact'});
    listRows = st.projects.map((p) => {
      const pSt = projectStatus(p);
      const sum = summarize(p.id);
      return `<div class="daily-item">
        <span class="metric-icon">${icon('folder', 17)}</span>
        <div class="daily-item-body">
          <div class="daily-line-top">
            <span class="daily-name">${esc(p.name)}</span>
            <span class="proj-status ${pSt.cls}">${pSt.label}</span>
          </div>
          <div class="daily-line-bottom">
            <span class="daily-role">${esc(p.place || '')} · Ngân sách ${money(p.budget)} · Đã chi ${money(sum.spent)}</span>
            <div class="daily-actions">
              ${button('Sửa', 'admin-edit', {kind:'text-btn compact', symbol:'edit', attrs:`${attrId(p.id)} data-kind="projects"`})}
              ${button('Xóa', 'admin-delete', {kind:'text-btn compact danger-text', symbol:'trash', attrs:`${attrId(p.id)} data-kind="projects"`})}
            </div>
          </div>
        </div>
      </div>`;
    }).join('') || empty('folder', 'Chủ thầu chưa tạo dự án nào.');
  } else {
    panelAction = button('Thêm thợ hộ', 'new-worker', {symbol:'plus', kind:'primary compact'});
    listRows = st.workers.map((w) => `<div class="daily-item">
      ${workerAvatar(w)}
      <div class="daily-item-body">
        <div class="daily-line-top"><span class="daily-name">${esc(w.name)}</span></div>
        <div class="daily-line-bottom">
          <span class="daily-role">${esc([w.role, w.phone].filter(Boolean).join(' · ') || 'Nhân công')}</span>
          <div class="daily-actions">
            ${button('Sửa', 'admin-edit', {kind:'text-btn compact', symbol:'edit', attrs:`${attrId(w.id)} data-kind="workers"`})}
            ${button('Xóa', 'admin-delete', {kind:'text-btn compact danger-text', symbol:'trash', attrs:`${attrId(w.id)} data-kind="workers"`})}
          </div>
        </div>
      </div>
    </div>`).join('') || empty('workers', 'Chủ thầu chưa có nhân công nào.');
  }

  return `<div class="back-bar">
      ${button('← Danh sách chủ thầu', 'back-contractors', {kind:'compact'})}
      <div class="panel-actions">
        ${button('Sửa tài khoản', 'edit-contractor', {symbol:'edit', kind:'compact', attrs:attrId(contractor.id)})}
        ${button(contractor.active ? 'Khóa tài khoản' : 'Mở khóa', 'toggle-contractor-active', {kind:'compact', attrs:attrId(contractor.id)})}
      </div>
    </div>
    <section class="admin-hero">
      <div>
        <span class="status-dot ${contractor.active ? 'active' : 'locked'}">${contractor.active ? 'Đang hoạt động' : 'Đã khóa'}</span>
        <h2>${esc(contractor.name)}</h2>
        <small>Tài khoản: ${esc(contractor.username)} · Mật khẩu: ${esc(contractor.password)}${contractor.phone ? ' · SĐT: ' + esc(contractor.phone) : ''}</small>
        <div class="admin-stat-pills">
          <span class="admin-stat-pill">${st.projects.length} dự án</span>
          <span class="admin-stat-pill">${st.workers.length} nhân công</span>
          <span class="admin-stat-pill">${st.categories.length} danh mục chi riêng</span>
          <span class="admin-stat-pill">Đã chi ${money(st.spent)}</span>
        </div>
      </div>
    </section>
    <section class="panel">
      ${panelHead('Dữ liệu riêng của chủ thầu', 'admin', panelAction)}
      <div class="fin-filter-bar" style="grid-template-columns:repeat(3,minmax(0,1fr));" role="group">${tabsHtml}</div>
      ${listRows}
    </section>`;
}

function adminStaffPage() {
  if (!isAdmin()) return '';
  const admins = state.users.filter((u) => u.role === 'admin');
  const rows = admins.map((u) => `<div class="daily-item">
    <span class="metric-icon">${icon('admin', 17)}</span>
    <div class="daily-item-body">
      <div class="daily-line-top">
        <span class="daily-name">${esc(u.name)}</span>
        <span class="role-badge admin">Admin</span>
      </div>
      <div class="daily-line-bottom">
        <span class="daily-role">${esc(u.username)}${u.phone ? ' · ' + esc(u.phone) : ''}</span>
        <div class="daily-actions">
          ${button('Sửa', 'edit-admin', {kind:'text-btn compact', symbol:'edit', attrs:attrId(u.id)})}
          ${u.id !== currentUser().id ? button('Xóa', 'admin-delete', {kind:'text-btn compact danger-text', symbol:'trash', attrs:`${attrId(u.id)} data-kind="users"`}) : ''}
        </div>
      </div>
    </div>
  </div>`).join('');
  return `${heading('Quản trị viên', '', button('Thêm Admin', 'new-admin', {symbol:'plus', kind:'primary'}))}
    <section class="panel">
      ${panelHead('Danh sách tài khoản Admin', 'admin', '', `${admins.length} tài khoản`)}
      ${rows}
    </section>`;
}

function contractorForm(existing) {
  if (!isAdmin()) return;
  const catInputHtml = existing ? '' : field(
    'init-categories',
    'Danh mục chi tiêu riêng (ngăn cách bằng dấu phẩy)',
    `<textarea id="init-categories" name="init-categories" rows="2" required>${esc(defaultCategoryNames.join(', '))}</textarea>`
  );
  const content = field('name', 'Tên chủ thầu / Đơn vị', inputText('name', existing?.name, 80, 'required placeholder="Ví dụ Anh Tuấn · Xây dựng Minh Phát"'))
    + `<div class="form-grid">
        ${field('username', 'Tên đăng nhập', inputText('username', existing?.username, 40, 'required placeholder="Ví dụ thau3"'))}
        ${field('password', 'Mật khẩu', inputText('password', existing?.password ?? '1234', 40, 'required placeholder="1234"'))}
      </div>`
    + field('phone', 'Số điện thoại', inputText('phone', existing?.phone, 22, 'type="tel" required placeholder="0901..."'))
    + catInputHtml;

  openDialog(existing ? 'Sửa tài khoản chủ thầu' : 'Cấp tài khoản chủ thầu mới', content, (values) => {
    if (!values.name) return 'Nhập tên chủ thầu.';
    if (!values.username) return 'Nhập tên đăng nhập.';
    if (!values.password) return 'Nhập mật khẩu.';
    if (!values.phone) return 'Nhập số điện thoại.';
    const uname = values.username.toLowerCase();
    if (state.users.some((u) => u.id !== existing?.id && u.username.toLowerCase() === uname)) {
      return 'Tên đăng nhập này đã tồn tại.';
    }
    if (existing) {
      Object.assign(existing, { name: values.name, username: values.username, password: values.password, phone: values.phone });
      return { message: 'Đã cập nhật tài khoản chủ thầu.' };
    }
    const rawCats = (values['init-categories'] || '')
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const uniqueCats = [...new Set(rawCats)];
    if (!uniqueCats.length) return 'Nhập ít nhất một danh mục chi tiêu cho chủ thầu.';
    const newId = makeId();
    state.users.push({
      id: newId,
      name: values.name,
      username: values.username,
      password: values.password,
      phone: values.phone,
      role: 'user',
      active: true,
    });
    uniqueCats.forEach((catName) => {
      state.categories.push({ id: makeId(), ownerId: newId, name: catName });
    });
    return { message: `Đã cấp tài khoản cho ${values.name} cùng ${uniqueCats.length} danh mục chi riêng.` };
  }, { saveLabel: existing ? 'Lưu thay đổi' : 'Cấp tài khoản' });
}

function adminStaffForm(existing) {
  if (!isAdmin()) return;
  const content = field('name', 'Họ và tên', inputText('name', existing?.name, 80, 'required placeholder="Ví dụ Nguyễn Admin"'))
    + `<div class="form-grid">
        ${field('username', 'Tên đăng nhập', inputText('username', existing?.username, 40, 'required'))}
        ${field('password', 'Mật khẩu', inputText('password', existing?.password ?? '1234', 40, 'required'))}
      </div>`
    + field('phone', 'Số điện thoại (tuỳ chọn)', inputText('phone', existing?.phone, 22, 'type="tel"'));
  openDialog(existing ? 'Sửa tài khoản Admin' : 'Thêm Quản trị viên', content, (values) => {
    if (!values.name || !values.username || !values.password) return 'Nhập đủ họ tên, tên đăng nhập và mật khẩu.';
    const uname = values.username.toLowerCase();
    if (state.users.some((u) => u.id !== existing?.id && u.username.toLowerCase() === uname)) {
      return 'Tên đăng nhập này đã tồn tại.';
    }
    if (existing) {
      Object.assign(existing, { name: values.name, username: values.username, password: values.password, phone: values.phone ?? '' });
      return { message: 'Đã cập nhật tài khoản Admin.' };
    }
    state.users.push({ id: makeId(), name: values.name, username: values.username, password: values.password, phone: values.phone ?? '', role: 'admin', active: true });
    return { message: 'Đã thêm Quản trị viên mới.' };
  }, { saveLabel: existing ? 'Lưu thay đổi' : 'Thêm Admin' });
}

function categoryForm(existing, ownerId = selectedContractorId) {
  if (!isAdmin()) return;
  const targetOwner = existing?.ownerId ?? ownerId;
  if (!targetOwner) return;
  const content = field('name', 'Tên danh mục chi', inputText('name', existing?.name, 55, 'required placeholder="Ví dụ Dụng cụ bảo hộ"'));
  openDialog(existing ? 'Sửa danh mục' : 'Thêm danh mục chi', content, (values) => {
    if (!values.name) return 'Nhập tên danh mục.';
    const normalized = (value) => value.trim().normalize('NFC').toLocaleLowerCase('vi');
    if (visibleCategories(targetOwner).some((item) => item.id !== existing?.id && normalized(item.name) === normalized(values.name))) {
      return 'Chủ thầu này đã có danh mục mang tên này.';
    }
    if (existing) existing.name = values.name;
    else state.categories.push({ id: makeId(), ownerId: targetOwner, name: values.name });
    return { message: existing ? 'Đã cập nhật danh mục.' : 'Đã thêm danh mục cho chủ thầu.' };
  }, { saveLabel: existing ? 'Lưu thay đổi' : 'Thêm danh mục' });
}

function adminEdit(kind, id) {
  if (!isAdmin()) return;
  const item = state[kind].find((record) => record.id === id);
  if (!item) return;
  if (kind === 'workers') createWorker(item, item.ownerId);
  else if (kind === 'categories') categoryForm(item, item.ownerId);
  else if (kind === 'projects') createProject(item, item.ownerId);
}

function deletionBlock(kind, id) {
  if (kind === 'users') {
    if (id === currentUser().id) return 'Không thể xóa tài khoản đang đăng nhập.';
    const target = state.users.find((u) => u.id === id);
    if (target?.role === 'admin' && state.users.filter((u) => u.role === 'admin' && u.active).length <= 1) {
      return 'Cần giữ ít nhất một tài khoản Admin.';
    }
    return '';
  }
  if (kind === 'categories') {
    const cat = state.categories.find((c) => c.id === id);
    if (cat && visibleCategories(cat.ownerId).length <= 1) return 'Mỗi chủ thầu cần giữ ít nhất một danh mục chi.';
    if (state.entries.some((entry) => entry.category === id)) return 'Danh mục đang được dùng trong sổ chi.';
    return '';
  }
  const fieldName = kind === 'projects' ? 'project' : 'worker';
  if ([...state.entries, ...state.shifts].some((item) => item[fieldName] === id)) {
    return 'Mục này đang có giao dịch hoặc bản ghi chấm công.';
  }
  return '';
}

function adminDelete(kind, id) {
  if (!isAdmin()) return;
  const item = state[kind].find((record) => record.id === id);
  if (!item) return;
  const blocked = deletionBlock(kind, id);
  if (blocked) {
    notify(blocked);
    return;
  }
  openDialog('Xóa mục này?', `<p><strong>${esc(item.name)}</strong> sẽ bị xóa khỏi danh sách.</p>`, () => {
    state[kind] = state[kind].filter((record) => record.id !== id);
    if (kind === 'workers') {
      state.projects.forEach((p) => { if (Array.isArray(p.workers)) p.workers = p.workers.filter((wid) => wid !== id); });
    }
    return { message: 'Đã xóa khỏi danh sách.' };
  }, { saveLabel: 'Xác nhận xóa', danger: true, skipConfirm: true });
}

render();
