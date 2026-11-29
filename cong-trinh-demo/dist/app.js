
'use strict';

const paths = {
  brand: '<path d="M3 21h18M5 21V9l7-5v17m0-12 7 3v9M8 10v2m0 3v2m7-3v2"/>',
  overview: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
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
};
const icon = (name, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const $ = (selector) => document.querySelector(selector);
const vnNumber = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
const number = (value) => vnNumber.format(value);
const money = (value) => `${number(value)} ₫`;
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
const views = [
  ['overview', 'Tổng quan', 'overview'],
  ['projects', 'Dự án', 'folder'],
  ['workers', 'Nhân công', 'workers'],
  ['attendance', 'Chấm công', 'calendar'],
  ['finance', 'Chi phí', 'wallet'],
  ['admin', 'Admin', 'admin'],
];
const defaultCategories = ['Vật tư', 'Vận chuyển', 'Thiết bị', 'Nhân công', 'Khác']
  .map((name, index) => ({id:'category-' + index, name}));
const tabs = [['all', 'Tất cả'], ['expense', 'Khoản chi'], ['advance', 'Ứng tiền'], ['outlay', 'Chi hộ']];
const storageKey = 'cong-trinh-demo-v1';

function seed() {
  const projects = [
    { id: 'p1', name: 'Nhà phố An Phú', place: 'Hà Đông, Hà Nội', budget: 185000000, start: addDays(today, -32) },
    { id: 'p2', name: 'Cải tạo căn hộ Green Park', place: 'Nam Từ Liêm, Hà Nội', budget: 78000000, start: addDays(today, -19) },
    { id: 'p3', name: 'Kho vật tư Bắc Hà', place: 'Bắc Hà, Lào Cai', budget: 45000000, start: addDays(today, -4) },
  ];
  const workers = [
    { id:'w1', name:'Nguyễn Văn Hùng', role:'Thợ xây' },
    { id:'w2', name:'Trần Minh Đức', role:'Thợ điện' },
    { id:'w3', name:'Phạm Thị Hoa', role:'Phụ hồ' },
    { id:'w4', name:'Lê Quốc Tuấn', role:'Thợ mộc' },
    { id:'w5', name:'Bùi Văn Nam', role:'Thợ xây' },
    { id:'w6', name:'Đỗ Văn Hải', role:'Thợ sơn' },
  ];
  const entries = [
    ['p1', 'expense', 'Xi măng và cát xây',      18750000, -1, 'Vật tư'],
    ['p1', 'advance', '',                        3500000, -2, 'w1'],
    ['p1', 'expense', 'Vận chuyển vật tư',       2200000, -3, 'Vận chuyển'],
    ['p1', 'expense', 'Thép và phụ kiện',       29300000, -7, 'Vật tư'],
    ['p1', 'advance', '',                        4500000, -8, 'w3'],
    ['p1', 'advance', '',                        4200000, -9, 'w5'],
    ['p2', 'expense', 'Gạch ốp bếp',             6850000, -1, 'Vật tư'],
    ['p2', 'advance', '',                        2000000, -2, 'w2'],
  ].map(([project, type, title, amount, offset, detail], i) => ({
    id: 'e' + i, project, type, title, amount, date: addDays(today, offset),
    category: type === 'expense' ? detail : '', worker: type === 'advance' ? detail : '', note: '',
  }));
  entries.push(
    {id:'sample-outlay-1', project:'p1', type:'outlay', title:'Mua ống nước và khớp nối', amount:1275000, date:addDays(today, -1), category:'Vật tư', worker:'w2', note:'', paidAt:''},
    {id:'sample-outlay-2', project:'p1', type:'outlay', title:'Mua đồ bảo hộ', amount:850000, date:addDays(today, -4), category:'Khác', worker:'w3', note:'', paidAt:addDays(today, -2)},
  );
  const monday = addDays(today, -weekday(today));
  const shifts = [];
  const headcounts = [4, 5, 4, 6, 5, 3, 2];
  for (let day = -12; day <= weekday(today); day += 1) {
    const date = addDays(monday, day);
    const count = day >= 0 ? headcounts[day] : (day + 14) % 7;
    workers.slice(0, count).forEach((worker, i) => {
      const units = day === weekday(today) && i === 1 ? 0.5 : 1;
      shifts.push({ id: `s-${date}-${worker.id}`, project:'p1', worker: worker.id, date, units, note:'' });
    });
  }
  shifts.push({ id:'s-p2', project:'p2', worker:'w2', date:today, units:1, note:'Kiểm tra đường điện' });
  return { active:'p1', projects, workers, entries, shifts };
}

let state;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved?.projects.length && Array.isArray(saved.workers) && Array.isArray(saved.entries) && Array.isArray(saved.shifts)) state = saved;
} catch {
  // The demo remains usable when browser storage is unavailable.
}
state ??= seed();

function migrateCategories(data) {
  if (!Array.isArray(data.categories) || !data.categories.length) data.categories = defaultCategories.map((item) => ({...item}));
  const names = new Map(data.categories.map((item) => [item.name, item.id]));
  const ids = new Set(data.categories.map((item) => item.id));
  for (const entry of data.entries) {
    if (!entry.category || ids.has(entry.category)) continue;
    if (!names.has(entry.category)) {
      const id = makeId();
      data.categories.push({id, name:entry.category});
      names.set(entry.category, id);
      ids.add(id);
    }
    entry.category = names.get(entry.category);
  }
}

migrateCategories(state);

let view = 'overview';
let ledgerTab = 'all';
let adminTab = 'workers';
let filterWorker = '';
let chosenDate = today;
let shownMonth = firstOfMonth(today);
let noticeTimer;
const project = () => state.projects.find((item) => item.id === state.active) ?? state.projects[0];
const workerById = (id) => state.workers.find((item) => item.id === id);
const categoryName = (id) => state.categories.find((item) => item.id === id)?.name ?? '';
const modal = $('#dialog');
const main = $('#main');

function persist(message = '', rejectQuota = false) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch (error) {
    if (rejectQuota && error?.name === 'QuotaExceededError') throw error;
    message = [message, 'Trình duyệt không lưu được dữ liệu sau khi tải lại.'].filter(Boolean).join(' ');
  }
  if (message) notify(message);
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
  const budget = state.projects.find((item) => item.id === id).budget;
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

const projectOptions = () => state.projects.map((item) => [item.id, item.name]);
const workerOptions = () => state.workers.map((item) => [item.id, item.name]);
const attrId = (id) => `data-id="${esc(id)}"`;
const attrDate = (date) => `data-date="${esc(date)}"`;
const moneyInput = (id, value = '') => `<input id="${id}" name="${id}" type="number" min="1" max="999999999999" step="1" value="${esc(value)}" placeholder="Ví dụ 500000" required>`;
const dateInput = (date, min = '') => `<input id="date" name="date" type="date" value="${esc(date)}" ${min ? 'min="' + esc(min) + '"' : ''} required>`;
const inputText = (id, value = '', max = 90, attrs = '') => `<input id="${id}" name="${id}" maxlength="${max}" value="${esc(value)}" ${attrs}>`;
const notes = (value = '') => field('note', 'Ghi chú (tuỳ chọn)', `<textarea id="note" name="note" maxlength="180" rows="2">${esc(value)}</textarea>`);
const empty = (symbol, label) => `<div class="empty">${icon(symbol, 25)}<p>${label}</p></div>`;

function brand(mobile = false) {
  return `<div class="brand ${mobile ? 'mobile-brand' : ''}"><span class="brand-mark">${icon('brand', 23)}</span><div><strong>Công Trình</strong>${mobile ? '' : '<small>Quản lý dự án</small>'}</div></div>`;
}

function renderNav() {
  const nav = views.map(([key, label, symbol]) => `<button type="button" data-action="go" data-id="${key}" ${view === key ? 'aria-current="page"' : ''}>${icon(symbol, 19)}<span>${label}</span></button>`).join('');
  $('#sidebar').innerHTML = `${brand()}<span class="side-label">KHÔNG GIAN LÀM VIỆC</span><nav class="side-nav" aria-label="Điều hướng chính">${nav}</nav><div class="side-footer"><span class="avatar">${icon('person', 19)}</span><div><strong>Không gian demo</strong><small>Dữ liệu trên trình duyệt</small></div></div>`;
  $('#mobile-nav').innerHTML = nav;
  $('#topbar').innerHTML = `${brand(true)}<div class="breadcrumb">${icon('folder', 16)}<span>Quản lý dự án</span><span class="divider">/</span><strong>${views.find(([key]) => key === view)[1]}</strong></div><div class="today">${icon('calendar', 15)}<time datetime="${today}">${dateText(today)}</time></div>`;
}

function heading(title, subtitle, actions = '') {
  return `<div class="page-head"><div><h1>${title}</h1><p>${subtitle}</p></div>${actions}</div>`;
}

function projectBanner(compact = false) {
  const item = project();
  return `<section class="hero ${compact ? 'project-strip' : ''}" aria-label="Dự án đang xem">
    <div class="hero-main">
      <p class="hero-kicker">${icon('brand', 17)} Dự án đang xem</p>
      <h2>${esc(item.name)}</h2>
      ${compact ? '' : `<div class="hero-meta">
        ${item.place ? `<span>${icon('pin', 15)}${esc(item.place)}</span>` : ''}
        <span>${icon('calendar', 15)} Bắt đầu ${dateText(item.start)}</span>
      </div>`}
    </div>
    <div class="project-picker"><label for="active-project">Chọn dự án</label>${select('active-project', projectOptions(), item.id)}</div>
  </section>`;
}

function metric(title, value, caption, symbol, tone, negative = false) {
  return `<article class="metric"><div class="metric-top"><span class="metric-icon ${tone}">${icon(symbol, 17)}</span>${title}</div><strong class="${negative ? 'negative' : ''}">${value}</strong><small>${caption}</small></article>`;
}

function panelHead(title, symbol, action = '', subtitle = '') {
  return `<div class="panel-head"><div class="panel-title"><span class="panel-icon">${icon(symbol, 17)}</span><div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div></div>${action}</div>`;
}

function budgetPanel(stats) {
  const scale = Math.max(stats.budget, stats.spent);
  const expense = stats.expenses / scale * 100;
  const advance = (stats.expenses + stats.advances) / scale * 100;
  const paid = stats.spent / scale * 100;
  const used = Math.round(stats.spent / stats.budget * 100);
  const gradient = `conic-gradient(#328061 0% ${expense}%, #e7b760 ${expense}% ${advance}%, #6384ad ${advance}% ${paid}%, #dce9dd ${paid}% 100%)`;
  const legend = [
    ['spend', 'Chi phí trực tiếp', stats.expenses],
    ['advance', 'Ứng nhân công', stats.advances],
    ['reimbursed', 'Đã hoàn chi hộ', stats.reimbursed],
    ['balance', 'Ngân sách còn lại', stats.balance],
  ].map(([tone, label, value]) => `<div class="legend-row"><span><i class="swatch ${tone}"></i>${label}</span><strong>${money(value)}</strong></div>`).join('');
  return `<section class="panel">
    ${panelHead('Phân bổ ngân sách', 'chart', button('Ứng tiền', 'new-advance', {symbol:'plus'}))}
    <div class="budget-body"><div class="donut" style="background:${gradient}"><div class="donut-core"><strong>${number(used)}%</strong><small>đã chi</small></div></div><div class="legend">${legend}</div></div>
    <div class="balance-strip"><span>Chi hộ chờ hoàn<strong>${money(stats.pending)}</strong></span><span>Dự kiến còn sau khi hoàn<strong class="${stats.available < 0 ? 'negative' : ''}">${money(stats.available)}</strong></span></div>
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
    ${panelHead('Chấm công tuần này', 'calendar', button('Chấm công', 'new-shift', {symbol:'plus'}), `${dateText(monday).slice(0, 5)} – ${dateText(addDays(monday, 6))}`)}
    <div class="week">${cells}</div>
    <div class="week-footer"><span><strong>${number(total(days, 'units'))} công</strong> trong tuần</span>${button('Xem lịch', 'go', {kind:'text-btn', attrs:attrId('attendance')})}</div>
  </section>`;
}

function entryLabel(item) {
  return item.type === 'advance' ? `Ứng tiền · ${workerById(item.worker)?.name ?? 'Nhân công'}` : item.title;
}

function entryTable(entries, editable = false) {
  if (!entries.length) return empty('wallet', 'Dự án chưa có giao dịch trong mục này.');
  const rows = entries.map((item) => {
    const advance = item.type === 'advance';
    const outlay = item.type === 'outlay';
    const label = outlay ? (item.paidAt ? 'Đã hoàn' : 'Chờ hoàn') : advance ? 'Ứng tiền' : 'Khoản chi';
    const tone = item.paidAt ? 'blue' : outlay || advance ? 'amber' : '';
    const detail = [outlay ? `Chi hộ · ${workerById(item.worker)?.name ?? 'Nhân công'}` : '', categoryName(item.category), item.note].filter(Boolean).join(' · ');
    const action = editable ? `<td class="numeric ledger-actions">
      ${outlay && !item.paidAt ? button('Hoàn tiền', 'reimburse', {kind:'text-btn', aria:`Hoàn tiền cho khoản ${entryLabel(item)}`, attrs:attrId(item.id)}) : ''}
      ${button('', 'edit-entry', {symbol:'edit', kind:'icon-btn text-btn', aria:`Sửa ${entryLabel(item)}`, attrs:attrId(item.id)})}
      ${button('', 'delete-entry', {symbol:'trash', kind:'icon-btn text-btn', aria:`Xóa ${entryLabel(item)}`, attrs:attrId(item.id)})}</td>` : '';
    return `<tr><td><div class="entry-title"><span class="metric-icon ${outlay ? 'blue' : advance ? 'amber' : ''}">${icon(outlay ? 'bag' : advance ? 'advance' : 'receipt', 16)}</span><div><strong>${esc(entryLabel(item))}</strong>${detail ? `<small>${esc(detail)}</small>` : ''}</div></div></td>
      <td class="muted">${dateText(item.date)}${item.paidAt ? `<small class="reimbursed-date">Hoàn ${dateText(item.paidAt)}</small>` : ''}</td>
      <td><span class="pill ${tone}">${label}</span></td>
      <td class="numeric"><strong>${money(item.amount)}</strong></td>${action}</tr>`;
  }).join('');
  return `<table class="table ledger"><thead><tr><th>Nội dung</th><th>Ngày</th><th>Trạng thái</th><th class="numeric">Số tiền</th>${editable ? '<th class="numeric">Thao tác</th>' : ''}</tr></thead><tbody>${rows}</tbody></table>`;
}

function sortEntries(entries) {
  return entries.slice().reverse().sort((a, b) => b.date.localeCompare(a.date));
}

function overviewPage() {
  const stats = summarize(project().id);
  const pctLeft = Math.round(stats.balance / stats.budget * 100);
  return `${heading('Tổng quan dự án', 'Theo dõi ngân sách, chi phí và ngày công.', button('Tạo dự án', 'new-project', {symbol:'plus', kind:'primary'}))}
    ${projectBanner()}
    <section class="grid metrics" aria-label="Chỉ số dự án">
      ${metric('Ngân sách', money(stats.budget), 'Ngân sách ban đầu', 'bank', 'mint')}
      ${metric('Đã chi', money(stats.spent), `Gồm ${money(stats.advances)} tiền ứng`, 'wallet', 'amber')}
      ${metric('Còn lại', money(stats.balance), stats.balance < 0 ? 'Đã vượt ngân sách' : `${pctLeft}% ngân sách ban đầu`, 'chart', 'mint', stats.balance < 0)}
      ${metric('Tổng ngày công', `${number(stats.units)} công`, `${stats.people} người có công`, 'clock', 'blue')}
    </section>
    <div class="grid intermediate">${budgetPanel(stats)}${weekPanel(stats.shifts)}</div>
    <section class="panel">
      ${panelHead('Giao dịch gần đây', 'activity', `<div class="panel-actions">
        ${button('Ghi chi hộ', 'new-outlay', {symbol:'plus'})}
        ${button('Ghi khoản chi', 'new-expense', {symbol:'plus', kind:'primary'})}
      </div>`)}
      ${entryTable(sortEntries(stats.entries).slice(0, 3))}
      <div class="table-footer">${button('Xem tất cả giao dịch', 'go', {kind:'text-btn', attrs:attrId('finance')})}</div>
    </section>`;
}


function projectsPage() {
  const cards = state.projects.map((item) => {
    const stats = summarize(item.id);
    const percentage = Math.round(stats.spent / stats.budget * 100);
    const active = item.id === project().id;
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
  return `<span class="avatar tone-${state.workers.indexOf(person) % 4}" aria-hidden="true">${esc(initials)}</span>`;
}

function workerInfo(person) {
  if (!person) return '<span>Nhân công</span>';
  return `<div class="worker-info">${workerAvatar(person)}<div><strong>${esc(person.name)}</strong><small>${esc([person.role, person.phone].filter(Boolean).join(' · ') || 'Nhân công')}</small></div></div>`;
}

function workersPage() {
  const stats = summarize(project().id);
  const rows = state.workers.map((person) => {
    const units = total(stats.shifts.filter((item) => item.worker === person.id), 'units');
    const advances = total(stats.entries.filter((item) => item.worker === person.id && item.type === 'advance'), 'amount');
    const pending = total(stats.entries.filter((item) => item.worker === person.id && item.type === 'outlay' && !item.paidAt), 'amount');
    return `<tr><td>${workerInfo(person)}</td>
      <td class="numeric">${number(units)} công</td><td class="numeric worker-pay"><small>Đã ứng ${money(advances)}</small><small>Chi hộ chờ hoàn ${money(pending)}</small></td>
      <td class="numeric">${button('Xem lịch', 'worker-calendar', {kind:'text-btn', attrs:attrId(person.id), aria:`Xem lịch của ${person.name}`})}</td></tr>`;
  }).join('');
  return `${heading('Nhân công', 'Xem số công, tiền ứng và chi hộ của từng người theo dự án.', button('Thêm nhân công', 'new-worker', {symbol:'plus', kind:'primary'}))}
    ${projectBanner(true)}
    <section class="panel">
      ${panelHead('Danh sách nhân công', 'workers', '', `${state.workers.length} người`)}
      <table class="table workers"><thead><tr><th>Họ và tên</th><th class="numeric">Ngày công</th><th class="numeric">Tiền nhân công</th><th class="numeric">Chấm công</th></tr></thead><tbody>${rows}</tbody></table>
    </section>`;
}

function financePage() {
  const stats = summarize(project().id);
  const entries = sortEntries(stats.entries.filter((item) => ledgerTab === 'all' || item.type === ledgerTab));
  const filters = tabs.map(([key, name]) => button(name, 'finance-tab', {attrs:`${attrId(key)} aria-pressed="${key === ledgerTab}"`})).join('');
  return `${heading('Chi phí dự án', 'Theo dõi khoản chi trực tiếp, tiền ứng và khoản nhân công mua hộ.')}
    ${projectBanner(true)}
    <section class="grid metrics" aria-label="Chi phí và ngân sách">
      ${metric('Tổng đã chi', money(stats.spent), 'Chi phí, tiền ứng và tiền đã hoàn', 'wallet', 'mint')}
      ${metric('Chi hộ chờ hoàn', money(stats.pending), `${money(stats.reimbursed)} đã hoàn`, 'bag', 'amber')}
      ${metric('Còn lại', money(stats.balance), stats.balance < 0 ? 'Đã vượt ngân sách' : 'Ngân sách trừ tổng đã chi', 'bank', 'blue', stats.balance < 0)}
      ${metric('Dự kiến còn lại', money(stats.available), 'Sau khi hoàn hết tiền chi hộ', 'chart', 'mint', stats.available < 0)}
    </section>
    <section class="panel">
      ${panelHead('Sổ chi', 'activity')}
      <div class="controls finance-controls">
        <div class="tabs" aria-label="Loại giao dịch">${filters}</div>
        <div class="panel-actions">
          ${button('Ứng tiền', 'new-advance', {symbol:'plus'})}
          ${button('Ghi chi hộ', 'new-outlay', {symbol:'plus'})}
          ${button('Ghi khoản chi', 'new-expense', {symbol:'plus', kind:'primary'})}
        </div>
      </div>
      ${entryTable(entries, true)}
    </section>`;
}

function monthOffset(month, offset) {
  const date = toDate(month);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return isoDate(date);
}

function attendancePage() {
  const stats = summarize(project().id);
  const records = filterWorker ? stats.shifts.filter((item) => item.worker === filterWorker) : stats.shifts;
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
  const rows = daily.map((item) => `<div class="daily-row">
    ${workerInfo(workerById(item.worker))}
    <span class="pill ${item.units ? '' : 'neutral'}">${item.units ? number(item.units) + ' công' : 'Nghỉ'}</span>
    ${button('', 'edit-shift', {kind:'icon-btn text-btn', symbol:'edit', aria:`Sửa công của ${workerById(item.worker)?.name ?? 'nhân công'}`, attrs:attrId(item.id)})}
    ${button('', 'delete-shift', {kind:'icon-btn text-btn', symbol:'trash', aria:`Xóa công của ${workerById(item.worker)?.name ?? 'nhân công'}`, attrs:attrId(item.id)})}
  </div>${item.note ? `<p class="shift-note">${esc(item.note)}</p>` : ''}`).join('');
  const monthControls = `<div class="month-controls">
    ${button('', 'previous-month', {kind:'icon-btn', symbol:'left', aria:'Tháng trước'})}
    <span class="month-label">${monthText(shownMonth)}</span>
    ${button('', 'next-month', {kind:'icon-btn', symbol:'right', aria:'Tháng sau'})}
  </div>`;
  const monthUnits = total(records.filter((item) => item.date >= shownMonth && item.date < nextMonth), 'units');
  const actions = `<div class="panel-actions">
    ${button('Chấm từng người', 'new-shift', {symbol:'plus'})}
    ${button('Chấm công hàng loạt', 'new-batch', {symbol:'plus', kind:'primary'})}
  </div>`;
  return `${heading('Chấm công', 'Chọn một ngày để xem lịch, hoặc chấm nhiều người trong nhiều ngày.', actions)}
    ${projectBanner(true)}
    <div class="grid calendar-layout">
      <section class="panel">
        ${panelHead('Lịch chấm công', 'calendar', monthControls, `${number(monthUnits)} công trong tháng`)}
        <div class="calendar-tools">${field('filter-worker', 'Xem theo nhân công', select('filter-worker', [['', 'Tất cả nhân công'], ...workerOptions()], filterWorker))}</div>
        <div class="month-grid">${weekdays.map((day) => `<span class="month-weekday">${day}</span>`).join('')}${dates}</div>
      </section>
      <section class="panel" id="day-detail">
        ${panelHead(`Ngày ${dateText(chosenDate)}`, 'clock', button('Ghi công', 'new-shift', {symbol:'plus'}))}
        ${rows || empty('clock', 'Chưa có công cho ngày này.')}
        <div class="daily-total"><span>Tổng ngày công</span><strong>${number(total(daily, 'units'))} công</strong></div>
      </section>
    </div>`;
}

const pages = { overview:overviewPage, projects:projectsPage, workers:workersPage, finance:financePage, attendance:attendancePage, admin:adminPage };

function render(focus) {
  renderNav();
  main.innerHTML = pages[view]();
  if (focus) $(focus)?.focus({ preventScroll:true });
}

function navigate(target) {
  view = target;
  render('#main');
  window.scrollTo(0, 0);
}

function chooseDay(date) {
  chosenDate = date;
  shownMonth = firstOfMonth(date);
}


let submitDialog;
let submitting = false;
let returnFocus;

function openDialog(title, content, submit, opts = {}) {
  const {saveLabel = 'Lưu', danger = false, wide = false} = opts;
  modal.classList.toggle('wide-dialog', wide);
  returnFocus = document.activeElement;
  submitDialog = submit;
  modal.innerHTML = `<form id="dialog-form">
    <div class="dialog-head"><h2 id="dialog-title">${title}</h2>${button('', 'close-dialog', {symbol:'close', kind:'icon-btn', aria:'Đóng'})}</div>
    <div class="dialog-body">${content}<p id="form-error" class="form-error" role="alert" hidden></p></div>
    <div class="dialog-foot">${button('Hủy', 'close-dialog')}<button class="btn ${danger ? 'danger' : 'primary'}" type="submit">${saveLabel}</button></div>
  </form>`;
  modal.showModal();
  modal.querySelector('input, select, textarea, button[type="submit"]')?.focus();
}

modal.addEventListener('close', () => {
  if (returnFocus instanceof HTMLElement && returnFocus.isConnected) returnFocus.focus({ preventScroll:true });
  else main.focus({ preventScroll:true });
  returnFocus = null;
});

function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + '-' + Math.random().toString(36).slice(2);
}

function createProject(existing) {
  const content = field('name', 'Tên dự án', inputText('name', existing?.name, 80, 'required placeholder="Ví dụ Nhà phố An Phú"'))
    + field('place', 'Địa điểm (tuỳ chọn)', inputText('place', existing?.place, 100, 'placeholder="Ví dụ Hà Đông, Hà Nội"'))
    + `<div class="form-grid">${field('budget', 'Ngân sách (₫)', moneyInput('budget', existing?.budget))}${field('date', 'Ngày bắt đầu', dateInput(existing?.start ?? today))}</div>`;
  openDialog(existing ? 'Sửa dự án' : 'Tạo dự án', content, (values) => {
    if (!values.name) return 'Nhập tên dự án.';
    if (existing && [...state.entries, ...state.shifts].some((item) => item.project === existing.id && item.date < values.date)) {
      return 'Ngày bắt đầu phải trước hoặc bằng ngày của bản ghi đầu tiên trong dự án.';
    }
    const item = { id:existing?.id ?? makeId(), name:values.name, place:values.place, budget:Number(values.budget), start:values.date };
    if (existing) {
      Object.assign(existing, item);
      if (state.active === item.id && chosenDate < item.start) chooseDay(item.start);
      return { message:'Đã cập nhật dự án.' };
    }
    state.projects.push(item);
    if (view !== 'admin') {
      state.active = item.id;
      chooseDay(latestDate(today, values.date));
      view = 'overview';
      window.scrollTo(0, 0);
    }
    return { message:view === 'admin' ? 'Đã tạo dự án.' : 'Đã tạo và chọn dự án.' };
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

function createWorker(existing) {
  const currentPhoto = validAvatar(existing?.photo);
  const content = field('name', 'Họ và tên', inputText('name', existing?.name, 80, 'required placeholder="Ví dụ Nguyễn Văn Hùng"'))
    + field('role', 'Công việc (tuỳ chọn)', inputText('role', existing?.role, 50, 'placeholder="Ví dụ Thợ xây"'))
    + field('phone', 'Số điện thoại (tuỳ chọn)', inputText('phone', existing?.phone, 22, 'type="tel"'))
    + `<div class="avatar-field">${existing ? workerAvatar(existing) : '<span class="avatar">' + icon('person', 19) + '</span>'}
      ${field('photo', 'Ảnh đại diện (tuỳ chọn)', '<input id="photo" name="photo" type="file" accept="image/*">')}
    </div>`
    + (currentPhoto ? '<label class="check-line"><input name="remove-photo" type="checkbox" value="yes"> Gỡ ảnh hiện tại</label>' : '')
    + '<p class="form-note">Chọn ảnh từ điện thoại hoặc máy tính. Ảnh sẽ được cắt vuông khi lưu.</p>';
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
    const item = { id:existing?.id ?? makeId(), name:values.name, role:values.role, phone:values.phone, photo };
    if (existing) Object.assign(existing, item);
    else state.workers.push(item);
    return { message:existing ? 'Đã cập nhật nhân công.' : 'Đã thêm nhân công.' };
  }, {saveLabel:existing ? 'Lưu thay đổi' : 'Thêm nhân công'});
}

function formProject() {
  return `<p class="form-note">Dự án <strong>${esc(project().name)}</strong></p>`;
}

function workerField(value = '') {
  const choices = state.workers.map((person) => [person.id, [person.name, person.role].filter(Boolean).join(' · ')]);
  const person = workerById(value);
  return field('worker', 'Nhân công', select('worker', [['', 'Chọn nhân công'], ...choices], value, 'required'))
    + `<div id="worker-preview" class="worker-preview">${person ? workerInfo(person) : ''}</div>`;
}

function entryForm(type, existing) {
  const advance = type === 'advance';
  const outlay = type === 'outlay';
  if ((advance || outlay) && !state.workers.length) {
    notify('Thêm nhân công trước khi ghi giao dịch này.');
    return;
  }
  const active = project();
  const defaultDate = latestDate(today, active.start);
  const choices = state.categories.map(({id, name}) => [id, name]);
  const titleField = field('title', outlay ? 'Nội dung mua hộ' : 'Nội dung khoản chi',
    inputText('title', existing?.title, 100, 'required placeholder="Ví dụ Mua xi măng"'));
  const details = (advance || outlay ? workerField(existing?.worker) : '') +
    (advance ? '' : titleField + field('category', 'Danh mục', select('category', choices, existing?.category ?? choices[0][0], 'required')));
  const paidField = existing?.paidAt
    ? field('paid-date', 'Ngày đã hoàn tiền', `<input id="paid-date" name="paid-date" type="date" value="${esc(existing.paidAt)}" required>`)
      + '<label class="check-line"><input name="reset-reimbursement" type="checkbox" value="yes"> Chuyển về trạng thái chờ hoàn</label>'
    : '';
  const hint = outlay ? '<p class="form-note">Khoản mua hộ sẽ tính vào tiền đã chi sau khi bạn xác nhận hoàn tiền.</p>'
    : advance ? '<p class="form-note">Tiền ứng được tính vào tổng đã chi của dự án.</p>' : '';
  const content = formProject() + details
    + `<div class="form-grid">${field('amount', 'Số tiền (₫)', moneyInput('amount', existing?.amount))}${field('date', outlay ? 'Ngày mua hộ' : 'Ngày ghi nhận', dateInput(existing?.date ?? defaultDate, active.start))}</div>`
    + paidField + notes(existing?.note) + hint;
  const names = {
    advance:['Ứng tiền nhân công', 'Sửa khoản ứng', 'Đã lưu tiền ứng.'],
    expense:['Ghi khoản chi', 'Sửa khoản chi', 'Đã lưu khoản chi.'],
    outlay:['Ghi chi hộ', 'Sửa khoản chi hộ', 'Đã lưu khoản chi hộ.'],
  }[type];
  openDialog(existing ? names[1] : names[0], content, (values) => {
    if (!advance && !values.title) return 'Nhập nội dung giao dịch.';
    const paidAt = existing?.paidAt && !values['reset-reimbursement'] ? values['paid-date'] : '';
    if (paidAt && paidAt < values.date) return 'Ngày hoàn tiền phải từ ngày mua hộ trở đi.';
    const item = {
      id:existing?.id ?? makeId(), project:active.id, type, date:values.date, amount:Number(values.amount),
      title:values.title ?? '', worker:values.worker ?? '', category:values.category ?? '', note:values.note, paidAt,
    };
    if (existing) state.entries = state.entries.map((entry) => entry.id === item.id ? item : entry);
    else state.entries.push(item);
    if (view === 'finance' && ledgerTab !== 'all') ledgerTab = type;
    return { message:names[2] };
  });
}

function reimburse(id) {
  const entry = state.entries.find((item) => item.id === id && item.type === 'outlay' && !item.paidAt);
  if (!entry) return;
  const person = workerById(entry.worker);
  const content = formProject() + `<div class="reimburse-note">
    <strong>${esc(entry.title)}</strong><span>${esc(person?.name || 'Nhân công')} · ${money(entry.amount)}</span>
  </div>` + field('date', 'Ngày hoàn tiền', dateInput(latestDate(today, entry.date), entry.date))
  + '<p class="form-note">Xác nhận sau khi đã trả tiền cho nhân công. Khoản này sẽ được cộng vào tổng đã chi.</p>';
  openDialog('Xác nhận hoàn tiền', content, (values) => {
    if (!values.date || values.date < entry.date) return 'Ngày hoàn tiền phải từ ngày mua hộ trở đi.';
    entry.paidAt = values.date;
    return { message:'Đã ghi nhận hoàn tiền chi hộ.' };
  }, {saveLabel:'Xác nhận đã hoàn'});
}

function shiftForm(existing) {
  if (!state.workers.length) {
    notify('Thêm nhân công trước khi chấm công.');
    return;
  }
  const active = project();
  const direct = existing?.date ?? (view === 'attendance' ? chosenDate : today);
  const currentWorker = existing?.worker ?? (view === 'attendance' ? filterWorker : '');
  const content = formProject() + workerField(currentWorker)
    + `<div class="form-grid">${field('date', 'Ngày làm việc', dateInput(latestDate(direct, active.start), active.start))}
       ${field('units', 'Số công', select('units', workUnits, String(existing?.units ?? 1)))}</div>`
    + notes(existing?.note);
  openDialog(existing ? 'Sửa chấm công' : 'Chấm công', content, (values) => {
    const match = state.shifts.find((item) =>
      item.id !== existing?.id && item.project === active.id && item.worker === values.worker && item.date === values.date);
    if (match) return 'Nhân công đã có bản ghi trong ngày này. Mở ngày đó trên lịch để sửa số công.';
    const row = { id:existing?.id ?? makeId(), project:active.id, worker:values.worker, date:values.date, units:Number(values.units), note:values.note };
    if (existing) state.shifts = state.shifts.map((item) => item.id === row.id ? row : item);
    else state.shifts.push(row);
    chooseDay(values.date);
    if (filterWorker && view === 'attendance') filterWorker = values.worker;
    return { message:'Đã lưu chấm công.' };
  });
}

function confirmDelete(kind, id) {
  const entry = kind === 'entries';
  const title = entry ? 'Xóa giao dịch?' : 'Xóa bản ghi chấm công?';
  const content = entry ? 'Ngân sách còn lại sẽ được tính lại theo các giao dịch còn trong sổ.' : 'Số công của dự án sẽ được tính lại.';
  openDialog(title, `<p>${content}</p>`, () => {
    state[kind] = state[kind].filter((item) => item.id !== id);
    return { message: entry ? 'Đã xóa giao dịch.' : 'Đã xóa bản ghi chấm công.' };
  }, { saveLabel:'Xóa', danger:true });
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
  const values = Object.fromEntries(Array.from(new FormData(event.target), ([key, value]) => [key, typeof value === 'string' ? value.trim() : value]));
  const previous = {state:JSON.stringify(state), view, chosenDate, filterWorker, ledgerTab};
  try {
    const result = await submitDialog(values);
    if (typeof result === 'string') {
      formError(result);
      return;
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

function changeProject(id, focus) {
  if (!state.projects.some((item) => item.id === id)) return;
  state.active = id;
  chooseDay(latestDate(today, project().start));
  persist();
  if (focus) render(focus);
  else navigate('overview');
}

document.addEventListener('change', (event) => {
  updateBatchSelection(event.target);
  const { id, value } = event.target;
  if (id === 'worker') {
    const person = workerById(value);
    $('#worker-preview').innerHTML = person ? workerInfo(person) : '';
  }
  if (id === 'active-project') changeProject(value, '#active-project');
  if (id === 'filter-worker') {
    filterWorker = value;
    render('#filter-worker');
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
  go: ({id}) => navigate(id),
  'new-project': () => createProject(),
  'new-worker': () => createWorker(),
  'select-project': ({id}) => changeProject(id),
  'worker-calendar': ({id}) => {
    filterWorker = id;
    chooseDay(latestDate(today, project().start));
    navigate('attendance');
  },
  'new-expense': () => entryForm('expense'),
  'new-advance': () => entryForm('advance'),
  'new-outlay': () => entryForm('outlay'),
  reimburse: ({id}) => reimburse(id),
  'new-category': () => categoryForm(),
  'admin-tab': ({id}) => {
    adminTab = id;
    render(`[data-action="admin-tab"][data-id="${id}"]`);
  },
  'admin-edit': ({kind,id}) => adminEdit(kind, id),
  'admin-delete': ({kind,id}) => adminDelete(kind, id),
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
  const selectAll = batchDraft.people.size < state.workers.length;
  batchDraft.people = new Set(selectAll ? state.workers.map((person) => person.id) : []);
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
    $('#batch-select-all').textContent = batchDraft.people.size === state.workers.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả';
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
        if (replace) {
          existing.units = units;
          if (values.note) existing.note = values.note;
          updated += 1;
        }
      } else {
        writes.push({id:makeId(), project:active.id, worker, date, units, note:values.note});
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
  if (!state.workers.length) {
    notify('Thêm nhân công trước khi chấm công hàng loạt.');
    return;
  }
  const start = latestDate(chosenDate, project().start);
  batchDraft = {
    active:project(), month:firstOfMonth(start), people:new Set(), dates:new Map(), replace:false, showOverrides:false,
  };
  const checklist = state.workers.map((person) => `<label class="batch-person">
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
  openDialog('Chấm công hàng loạt', content, saveBatch, {saveLabel:'Lưu chấm công', wide:true});
  renderBatchSummary();
}

const adminTabs = [
  ['workers', 'Nhân công', 'workers'],
  ['categories', 'Danh mục chi', 'tag'],
  ['projects', 'Dự án', 'folder'],
];

function adminRow(title, info, kind, id, visual) {
  return `<div class="admin-row">
    <div class="admin-record">${visual || ''}<div><strong>${esc(title)}</strong><small>${esc(info)}</small></div></div>
    <div class="panel-actions">
      ${button('', 'admin-edit', {kind:'icon-btn text-btn', symbol:'edit', aria:`Sửa ${title}`, attrs:`${attrId(id)} data-kind="${kind}"`})}
      ${button('', 'admin-delete', {kind:'icon-btn text-btn', symbol:'trash', aria:`Xóa ${title}`, attrs:`${attrId(id)} data-kind="${kind}"`})}
    </div>
  </div>`;
}

function adminPage() {
  const config = {
    workers: {title:'Nhân công', symbol:'workers', label:'Thêm nhân công', action:'new-worker'},
    categories: {title:'Danh mục chi', symbol:'tag', label:'Tạo danh mục', action:'new-category'},
    projects: {title:'Dự án', symbol:'folder', label:'Tạo dự án', action:'new-project'},
  }[adminTab];
  const nav = adminTabs.map(([id, label, symbol]) => button(label, 'admin-tab', {
    symbol, attrs:`${attrId(id)} aria-pressed="${id === adminTab}"`,
  })).join('');
  const list = state[adminTab];
  const rows = list.map((item) => {
    const info = {
      workers: () => [item.role, item.phone].filter(Boolean).join(' · ') || 'Nhân công',
      categories: () => `${state.entries.filter((entry) => entry.category === item.id).length} giao dịch sử dụng`,
      projects: () => [item.place, money(item.budget)].filter(Boolean).join(' · '),
    }[adminTab]();
    const visual = adminTab === 'workers'
      ? workerAvatar(item)
      : `<span class="metric-icon">${icon(config.symbol)}</span>`;
    return adminRow(item.name, info, adminTab, item.id, visual);
  }).join('');
  return `${heading('Quản trị', 'Quản lý danh sách nhân công, danh mục chi và các dự án.')}
    <div class="grid admin-layout">
      <section class="panel">
        <div class="controls admin-tabs"><div class="tabs" aria-label="Mục quản trị">${nav}</div></div>
        ${panelHead(config.title, config.symbol, button(config.label, config.action, {symbol:'plus', kind:'primary'}), `${list.length} mục`)}
        ${rows || empty(config.symbol, 'Chưa có dữ liệu trong mục này.')}
      </section>
      <section class="panel admin-shortcuts">
        ${panelHead('Hoạt động dự án', 'activity')}
        <p>Chọn dự án để xem, sửa hoặc xóa giao dịch và bản ghi chấm công.</p>
        <div class="admin-shortcut-actions">
          ${button('Mở sổ chi', 'go', {symbol:'wallet', attrs:attrId('finance')})}
          ${button('Mở lịch chấm công', 'go', {symbol:'calendar', attrs:attrId('attendance')})}
        </div>
      </section>
    </div>`;
}

function categoryForm(existing) {
  const content = field('name', 'Tên danh mục', inputText('name', existing?.name, 55, 'required placeholder="Ví dụ Dụng cụ bảo hộ"'));
  openDialog(existing ? 'Sửa danh mục' : 'Tạo danh mục', content, (values) => {
    if (!values.name) return 'Nhập tên danh mục.';
    const normalized = (value) => value.trim().normalize('NFC').toLocaleLowerCase('vi');
    if (state.categories.some((item) => item.id !== existing?.id && normalized(item.name) === normalized(values.name))) {
      return 'Đã có danh mục mang tên này.';
    }
    if (existing) existing.name = values.name;
    else state.categories.push({id:makeId(), name:values.name});
    return {message:existing ? 'Đã cập nhật danh mục.' : 'Đã tạo danh mục.'};
  }, {saveLabel:existing ? 'Lưu thay đổi' : 'Tạo danh mục'});
}

function adminEdit(kind, id) {
  const item = state[kind].find((record) => record.id === id);
  if (!item) return;
  const forms = {workers:createWorker, categories:categoryForm, projects:createProject};
  forms[kind](item);
}

function deletionBlock(kind, id) {
  if (kind === 'projects' && state.projects.length === 1) return 'Cần giữ ít nhất một dự án.';
  if (kind === 'categories' && state.categories.length === 1) return 'Cần giữ ít nhất một danh mục.';
  if (kind === 'categories' && state.entries.some((entry) => entry.category === id)) return 'Danh mục đang được dùng trong sổ chi.';
  const field = kind === 'projects' ? 'project' : 'worker';
  if (kind !== 'categories' && [...state.entries, ...state.shifts].some((item) => item[field] === id)) {
    return 'Mục này đang có giao dịch hoặc bản ghi chấm công.';
  }
  return '';
}

function adminDelete(kind, id) {
  const item = state[kind].find((record) => record.id === id);
  if (!item) return;
  const blocked = deletionBlock(kind, id);
  if (blocked) {
    notify(blocked);
    return;
  }
  openDialog('Xóa mục này?', `<p><strong>${esc(item.name)}</strong> sẽ bị xóa khỏi danh sách.</p>`, () => {
    state[kind] = state[kind].filter((record) => record.id !== id);
    if (kind === 'projects' && state.active === id) {
      state.active = state.projects[0].id;
      chooseDay(latestDate(today, project().start));
    }
    if (kind === 'workers' && filterWorker === id) filterWorker = '';
    return {message:'Đã xóa khỏi danh sách.'};
  }, {saveLabel:'Xóa', danger:true});
}

render();

