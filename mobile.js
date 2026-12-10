'use strict';

/* =========================================================================
 * HaruPlanner 모바일 (홈 화면에 추가해서 쓰는 웹 앱 · PWA)
 *  - 데스크톱과 같은 Supabase 계정·테이블을 쓰고, cloud.js 로 실시간 동기화해요.
 *  - 데이터 형식(할 일·목록·디데이·설정)은 데스크톱 app.js 와 똑같아야 해요.
 *  - ?demo 를 붙이면 로그인 없이 예시 데이터로 화면만 볼 수 있어요 (저장 안 됨).
 * ========================================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = escHtml;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const DEMO = new URLSearchParams(location.search).has('demo');
const APP_VERSION = (window.api && window.api.version) || '';
const APP_BUILD = (window.api && window.api.build) || ''; // 배포할 때마다 바뀌는 빌드 번호 (설정 맨 위에 보여요)

// ---------- 데스크톱과 같은 상수 ----------
const PRIORITY = [{ v: 3, label: '높음' }, { v: 2, label: '중간' }, { v: 1, label: '낮음' }, { v: 0, label: '없음' }];
const REPEATS = [
  { v: 'none', label: '반복 안 함' }, { v: 'daily', label: '매일' }, { v: 'weekdays', label: '평일마다' },
  { v: 'weekly', label: '매주' }, { v: 'monthly', label: '매월' }, { v: 'yearly', label: '매년' }, { v: 'yearly10', label: '매년 · 10년치 미리 추가' }, { v: 'weekrange', label: '매주 · 요일과 기간 골라 미리 추가' },
];
const REMINDS = [
  { v: '', label: '알림 없음' }, { v: '0', label: '정시에' }, { v: '5', label: '5분 전' }, { v: '15', label: '15분 전' },
  { v: '30', label: '30분 전' }, { v: '60', label: '1시간 전' }, { v: '1440', label: '하루 전' },
];
const PRESET_COLORS = ['#ff8fab', '#ff9b73', '#ffc95c', '#8fd694', '#6fd1c4', '#7fb8ff', '#8f9cff', '#c49bff', '#f49ad6', '#b8a99a', '#ff6b81', '#5a8dee'];

// ---------- 아이콘 ----------
const ICONS = {
  today: '<rect x="3.5" y="5" width="17" height="15.5" rx="4"/><path d="M8 3v3.5M16 3v3.5"/><text x="12" y="17.6" text-anchor="middle" font-size="8.5" font-weight="700" fill="currentColor" stroke="none">{d}</text>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="4"/><path d="M8 3v3.5M16 3v3.5M3.5 10h17"/><circle cx="8.5" cy="14.5" r=".6" fill="currentColor"/><circle cx="12" cy="14.5" r=".6" fill="currentColor"/><circle cx="15.5" cy="14.5" r=".6" fill="currentColor"/>',
  lists: '<path d="M9.5 6.5h10M9.5 12h10M9.5 17.5h10"/><circle cx="5" cy="6.5" r="1.2" fill="currentColor"/><circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="5" cy="17.5" r="1.2" fill="currentColor"/>',
  dday: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 7.5 2.3C19.5 15.4 12 20 12 20Z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  plus: '<path d="M12 5.5v13M5.5 12h13"/>',
  check: '<path d="M5.5 12.5l4.2 4.2L18.5 8"/>',
  flag: '<path d="M5.5 21V4.5M5.5 4.5h10.3a.8.8 0 0 1 .7 1.2L15 8.5l1.5 2.8a.8.8 0 0 1-.7 1.2H5.5"/>',
  repeat: '<path d="M17 2.5l3 3-3 3"/><path d="M4 11V9.5a4 4 0 0 1 4-4h12M7 21.5l-3-3 3-3"/><path d="M20 13v1.5a4 4 0 0 1-4 4H4"/>',
  bell: '<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 8 2.5 8h-17S6 15 6 9M10.2 20.5a2 2 0 0 0 3.6 0"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  chevL: '<path d="M14.5 6.5L9 12l5.5 5.5"/>',
  chevR: '<path d="M9.5 6.5L15 12l-5.5 5.5"/>',
  chevD: '<path d="M6.5 9.5L12 15l5.5-5.5"/>',
  trash: '<path d="M4.5 7h15M10 11v6M14 11v6M6.5 7l.9 11.6A2 2 0 0 0 9.4 20.5h5.2a2 2 0 0 0 2-1.9L17.5 7M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  send: '<path d="M12 19V5.5M6 11.5l6-6 6 6"/>',
  palette: '<path d="M12 3.2a8.8 8.8 0 1 0 0 17.6c1.2 0 1.7-.8 1.7-1.6 0-1-.7-1.3-.7-2.1 0-.9.7-1.6 1.7-1.6h2.2a4 4 0 0 0 4-4c0-4.6-4-8.3-8.9-8.3Z"/><circle cx="7.6" cy="11.2" r="1.1" fill="currentColor"/><circle cx="10.2" cy="7.4" r="1.1" fill="currentColor"/><circle cx="14.6" cy="7.4" r="1.1" fill="currentColor"/>',
  inbox: '<path d="M4 13l2.6-6.6A2 2 0 0 1 8.5 5h7a2 2 0 0 1 1.9 1.4L20 13v4.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5V13Z"/><path d="M4 13h4.5l1 2h5l1-2H20"/>',
  week: '<path d="M4 6.5h16M4 12h16M4 17.5h9"/><circle cx="18.5" cy="17.5" r="1.6"/>',
  all: '<rect x="4" y="4" width="7" height="7" rx="2.5"/><rect x="13" y="4" width="7" height="7" rx="2.5"/><rect x="4" y="13" width="7" height="7" rx="2.5"/><rect x="13" y="13" width="7" height="7" rx="2.5"/>',
  done: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.3l2.4 2.4 4.6-4.9"/>',
  note: '<rect x="5" y="3.5" width="14" height="17" rx="3.5"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.5 1.5M17 17l1.5 1.5M5.5 18.5L7 17M17 7l1.5-1.5"/>',
  sunrise: '<path d="M6 18a6 6 0 0 1 12 0M3 18h18M12 3.5v5M9.5 6l2.5-2.5L14.5 6M4.3 11.3l1.5 1.2M19.7 11.3l-1.5 1.2M7 21h10"/>',
  plus7: '<rect x="3.5" y="5" width="17" height="15.5" rx="4"/><path d="M8 3v3.5M16 3v3.5"/><text x="12" y="17.4" text-anchor="middle" font-size="7.6" font-weight="700" fill="currentColor" stroke="none">+7</text>',
  nodate: '<rect x="3.5" y="5" width="17" height="15.5" rx="4"/><path d="M8 3v3.5M16 3v3.5M9 11.5l6 6M15 11.5l-6 6"/>',
  share: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M6 11.5H5a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 5 20.5h14a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 19 11.5h-1"/>',
  cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.5 1.6A3.8 3.8 0 0 1 17.5 18.5Z"/>',
  work: '<rect x="3.5" y="7.5" width="17" height="12.5" rx="3.5"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17M12 11.5v2"/>',
  sticky: '<path d="M20.5 14.5V6.5a3 3 0 0 0-3-3h-11a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h8Z"/><path d="M14.5 20.5v-3a3 3 0 0 1 3-3h3"/><path d="M8 9h8M8 12.5h4.5"/>',
  clip: '<path d="M19.5 11.5l-7.6 7.6a4.9 4.9 0 0 1-6.9-6.9l8.1-8.1a3.3 3.3 0 0 1 4.6 4.6l-8 8a1.6 1.6 0 0 1-2.3-2.3l7.4-7.4"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
};
function icon(name, cls = '') {
  let b = ICONS[name] || '';
  if (name === 'today') b = b.replace('{d}', new Date().getDate());
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
}

// ---------- 상태 ----------
const state = {
  data: null,
  tab: 'today', // today | calendar | lists | dday | settings
  listView: null, // 목록 탭에서 들어간 목록: 'next7' | 'all' | 'done' | 'list:<id>'
  calMonth: todayStr().slice(0, 7), // YYYY-MM
  calSel: todayStr(),
  offline: false, // 클라우드에 못 붙어서 마지막으로 저장한 화면만 보여주는 중
  showDone: {},
};

// ---------- 데이터 모델 (데스크톱 app.js 와 같은 형식) ----------
function makeTask(p = {}) {
  return {
    id: uid(), title: '', notes: '', listId: 'inbox', dueDate: null, endDate: null, dueTime: null, endTime: null,
    color: null, priority: 0, done: false, doneAt: null, createdAt: Date.now(), repeat: 'none', remind: null, reminded: null,
    subtasks: [], timeSpent: 0, ...p,
  };
}
function baseSettings() {
  return {
    theme: 'system', accent: DEFAULT_ACCENT, weekStart: 0, sound: true, showHolidays: true, calScroll: 'free', doneDim: 60,
    widgetOpacity: 0.6, ddayWidgetId: null, ddayColorMode: 'accent', ddayColor: '#ff8fab', ddayColorV: 1, timerMode: 'countdown', countdownMin: 25,
  };
}
function defaultData() {
  return {
    version: 3,
    lists: [{ id: 'inbox', name: '수신함', color: '#8f9cff', system: true }, { id: uid(), name: '개인', color: '#8fd694' }, { id: uid(), name: '업무', color: '#ff9b73' }],
    tasks: [], ddays: [], sessions: [], photos: [], notes: [], jobs: [], shifts: [], activeTimer: null, settings: baseSettings(),
  };
}
function normalize(data) {
  const base = defaultData();
  if (!data || typeof data !== 'object' || !Array.isArray(data.tasks)) return base;
  data.version = 3;
  data.lists = Array.isArray(data.lists) && data.lists.length ? data.lists : base.lists;
  if (!data.lists.some((l) => l.id === 'inbox')) data.lists.unshift(base.lists[0]);
  data.tasks = data.tasks.map((t) => ({ ...makeTask(), ...t, subtasks: Array.isArray(t.subtasks) ? t.subtasks : [] }));
  data.ddays = Array.isArray(data.ddays) ? data.ddays : [];
  data.sessions = Array.isArray(data.sessions) ? data.sessions : [];
  data.photos = Array.isArray(data.photos) ? data.photos : [];
  data.notes = Array.isArray(data.notes) ? data.notes : []; // 포스트잇 (PC 와 같이 써요)
  data.jobs = Array.isArray(data.jobs) ? data.jobs : []; // 근무지
  data.shifts = Array.isArray(data.shifts) ? data.shifts : []; // 근무
  data.activeTimer = data.activeTimer || null;
  data.settings = { ...baseSettings(), ...(data.settings || {}) };
  return data;
}
const S = () => state.data.settings;
const listById = (id) => state.data.lists.find((l) => l.id === id) || state.data.lists[0];
const taskById = (id) => state.data.tasks.find((t) => t.id === id);
const taskEnd = (t) => (t.endDate && t.dueDate && t.endDate > t.dueDate ? t.endDate : t.dueDate);
const taskColor = (t) => t.color || listById(t.listId).color;
const hm = (t) => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + m; };
const hmStr = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const dueKey = (t) => `${t.dueDate || '9999-99-99'} ${t.dueTime || '99:99'}`;
const sortTasks = (arr) => arr.slice().sort((a, b) => (a.done - b.done) || (dueKey(a) < dueKey(b) ? -1 : dueKey(a) > dueKey(b) ? 1 : 0) || (b.priority - a.priority) || (a.createdAt - b.createdAt));
const nowHm = () => { const n = new Date(); return `${pad(n.getHours())}:${pad(n.getMinutes())}`; };
function isOverdue(t) {
  if (t.done || !t.dueDate) return false;
  const today = todayStr();
  const end = taskEnd(t);
  if (end < today) return true;
  return end === today && t.dueTime && end === t.dueDate && (t.endTime || t.dueTime) < nowHm();
}
const tasksOn = (d) => sortTasks(state.data.tasks.filter((t) => t.dueDate && t.dueDate <= d && taskEnd(t) >= d));
const holidayOf = (d) => (S().showHolidays ? holidaysOf(Number(d.slice(0, 4))).get(d) || null : null);
const ddColor = (x) => ddayColor(x, S());
function fixEndTime(t) {
  if (!t.dueTime) { t.endTime = null; return; }
  if (t.endTime && taskEnd(t) === t.dueDate && hm(t.endTime) <= hm(t.dueTime)) t.endTime = null;
}
function nextRepeatDate(s, repeat) {
  const d = parseYmd(s);
  if (repeat === 'daily') d.setDate(d.getDate() + 1);
  else if (repeat === 'weekdays') { do d.setDate(d.getDate() + 1); while (d.getDay() === 0 || d.getDay() === 6); } else if (repeat === 'weekly') d.setDate(d.getDate() + 7);
  else if (repeat === 'monthly' || repeat === 'yearly') {
    const day = d.getDate();
    const target = new Date(d.getFullYear(), d.getMonth() + (repeat === 'monthly' ? 1 : 12), 1);
    const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(day, last));
    return ymd(target);
  }
  return ymd(d);
}

// ---------- 날짜 글자 ----------
function timeLabel(t) { const [h, m] = t.split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}:${pad(m)}`; }
const shortMd = (s) => { const x = parseYmd(s); return `${x.getMonth() + 1}월 ${x.getDate()}일`; };
function dateLabel(s) {
  const dd = diffDays(s, todayStr());
  if (dd === 0) return '오늘';
  if (dd === 1) return '내일';
  if (dd === 2) return '모레';
  if (dd === -1) return '어제';
  const d = parseYmd(s);
  const yr = d.getFullYear() === new Date().getFullYear() ? '' : `${d.getFullYear()}년 `;
  return `${yr}${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
}
function dueLabel(t) {
  if (!t.dueDate) return '';
  const end = taskEnd(t);
  if (end !== t.dueDate) return `${shortMd(t.dueDate)} – ${shortMd(end)}`;
  const time = t.dueTime ? (t.endTime ? `${timeLabel(t.dueTime)}–${timeLabel(t.endTime)}` : timeLabel(t.dueTime)) : '';
  return [dateLabel(t.dueDate), time].filter(Boolean).join(' ');
}
function draftLabel(d) {
  if (!d.date) return '날짜';
  if (d.endDate && d.endDate > d.date) return `${shortMd(d.date)} – ${shortMd(d.endDate)}`;
  return `${dateLabel(d.date)}${d.time ? ` ${timeLabel(d.time)}${d.endTime ? `–${timeLabel(d.endTime)}` : ''}` : ''}`;
}

// ---------- 저장 / 동기화 ----------
const CACHE_KEY = 'haru-mobile-cache';
let cacheT = 0;
function saveCacheSoon() {
  if (DEMO) return;
  clearTimeout(cacheT);
  cacheT = setTimeout(() => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(state.data)); } catch (_) { /* 용량 초과 등 */ } }, 600);
}
function loadCache() { try { return normalize(JSON.parse(localStorage.getItem(CACHE_KEY))); } catch (_) { return null; } }
// 반복 묶음 한꺼번에 고치기: "N개 모두"를 켠 할 일에서 바꾼 것은 저장할 때마다 묶음 전체에 넣어요
let seriesEdit = null; // { id, snap }
const seriesEditOn = (t) => !!(t && seriesEdit && seriesEdit.id === t.id && seriesOf(t).length > 1);
function seriesSync() {
  if (!seriesEdit || !state.data) return;
  const t = taskById(seriesEdit.id);
  if (!t || !t.seriesId) { seriesEdit = null; return; }
  seriesApply(t, seriesEdit.snap, seriesOf(t));
  seriesEdit.snap = seriesSnap(t);
}
function save() {
  seriesSync();
  try { Attach.watch(); } catch (_) { /* 첨부파일 관리자가 아직 준비 전 */ } // 뺀 첨부파일은 잠시 뒤 드라이브에서도 지워요
  if (!DEMO && Cloud.isActive()) { Cloud.saveDevice(S()); Cloud.schedulePush(); bkLiveSoon(); }
  saveCacheSoon();
  if (typeof DevCal !== 'undefined') DevCal.schedule(2500); // 폰 캘린더로도 보내요
}
function commit() { save(); render(); }
const canEdit = () => {
  if (state.offline) { toast('오프라인이라 지금은 볼 수만 있어요. 연결되면 고칠 수 있어요.'); return false; }
  return true;
};
function withUndo(message, fn) {
  const snap = JSON.stringify({ tasks: state.data.tasks, ddays: state.data.ddays, lists: state.data.lists, jobs: state.data.jobs, shifts: state.data.shifts });
  fn();
  commit();
  toast(message, { action: '되돌리기', onAction: () => { Object.assign(state.data, JSON.parse(snap)); commit(); } });
}
function addTask(fields) {
  const { wdays, until, ...rest } = fields;
  const t = makeTask(rest);
  fixEndTime(t);
  state.data.tasks.push(t);
  expandSeries(t, wdays, until);
  commit();
  return t;
}
// 반복을 "미리 추가"로 골랐으면 회차들을 만들어요 (첫 회차 = 이 할 일). 모두 같은 seriesId 로 묶어서 한 번에 지울 수 있어요
function expandSeries(t, wdays, until) {
  if (t.repeat === 'yearly10') {
    const n = t.dueDate ? makeYearlySeries(t) : 0;
    t.repeat = 'none';
    if (n) setTimeout(() => toast(`앞으로 ${SERIES_YEARS}년치까지 ${n + 1}개를 만들었어요`), 50);
  } else if (t.repeat === 'weekrange') {
    const n = t.dueDate ? makeWeeklySeries(t, wdays, until) : 0;
    t.repeat = 'none';
    if (n > 0) setTimeout(() => toast(`매주 ${weekDaysText(wdays)} · ${shortMd(until)}까지 ${n}개를 만들었어요`), 50);
    else if (n === 0) setTimeout(() => toast('고른 기간에 고른 요일이 없어요'), 50);
  }
}
const inSeries = (t) => !!(t.seriesId && state.data.tasks.some((x) => x !== t && x.seriesId === t.seriesId));
function makeYearlySeries(t) {
  t.repeat = 'none';
  if (inSeries(t)) return 0;
  t.seriesId = t.seriesId || `s-${t.id}`;
  t.seriesKind = 'yearly';
  const copies = yearlySeriesCopies(t, uid);
  state.data.tasks.push(...copies);
  return copies.length;
}
// 매주 고른 요일마다, 이 할 일 날짜부터 until 까지 (이 할 일은 첫 회차 날로 옮겨요). 만든 수 (이 할 일 포함), 이미 묶음이면 -1
function makeWeeklySeries(t, days, until) {
  t.repeat = 'none';
  if (inSeries(t)) return -1;
  const dates = weeklySeriesDates(t.dueDate, until, days);
  if (!dates.length) return 0;
  if (t.dueDate !== dates[0]) {
    const span = t.endDate && t.endDate > t.dueDate ? diffDays(t.endDate, t.dueDate) : 0;
    t.dueDate = dates[0];
    t.endDate = span ? addDays(dates[0], span) : null;
  }
  t.seriesId = `s-${t.id}`;
  t.seriesKind = 'weekly';
  t.seriesRule = { days: [...new Set(days.map(Number))].sort(), until };
  state.data.tasks.push(...seriesCopiesOn(t, dates.slice(1), uid));
  return dates.length;
}
const seriesOf = (t) => (t && t.seriesId ? state.data.tasks.filter((x) => x.seriesId === t.seriesId) : []);
function toggleDone(id) {
  const t = taskById(id);
  if (!t || !canEdit()) return;
  if (navigator.vibrate) navigator.vibrate(12);
  if (!t.done && t.repeat !== 'none' && t.dueDate) {
    let next;
    withUndo('완료했어요', () => {
      const copy = { ...JSON.parse(JSON.stringify(t)), id: uid(), done: true, doneAt: Date.now(), repeat: 'none', remind: null };
      state.data.tasks.push(copy);
      t.gcal = null;
      const span = diffDays(taskEnd(t), t.dueDate);
      next = nextRepeatDate(t.dueDate, t.repeat);
      t.dueDate = next;
      t.endDate = span > 0 ? addDays(next, span) : null;
      t.reminded = null;
      t.subtasks.forEach((s) => { s.done = false; });
    });
    toast(`다음 반복: ${dateLabel(next)}`);
    return;
  }
  withUndo(t.done ? '다시 진행 중으로 바꿨어요' : '완료했어요', () => { t.done = !t.done; t.doneAt = t.done ? Date.now() : null; });
}
function deleteTask(id) {
  const t = taskById(id);
  if (!t || !canEdit()) return;
  withUndo(`"${t.title}" 삭제했어요`, () => { state.data.tasks = state.data.tasks.filter((x) => x.id !== id); });
}

// ---------- 테마 ----------
function applyTheme() {
  const s = state.data ? S() : baseSettings();
  const vars = applyThemeVars(s);
  $$('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', vars.bg));
  nativeSystemBars(vars.bg, document.documentElement.dataset.theme === 'dark');
}
// 안드로이드 앱: 아래 버튼 줄 · 위 상태 줄을 앱 화면 색으로 (APK 1.4.0~, 예전 APK 는 그냥 넘어가요)
let barsLast = '';
function nativeSystemBars(bg, dark) {
  const C = window.Capacitor;
  if (!C || !/HaruPlannerAndroid\//.test(navigator.userAgent)) return;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(bg || '').trim());
  if (!m) return;
  const hex = m[1].length === 3 ? `#${m[1].split('').map((c) => c + c).join('')}` : `#${m[1]}`;
  const key = `${hex}|${dark}`;
  if (key === barsLast) return;
  barsLast = key;
  try {
    const p = C.Plugins && C.Plugins.HaruWidget;
    const r = p && typeof p.setSystemBars === 'function' ? p.setSystemBars({ color: hex, dark }) : typeof C.nativePromise === 'function' ? C.nativePromise('HaruWidget', 'setSystemBars', { color: hex, dark }) : null;
    if (r && r.catch) r.catch(() => { barsLast = ''; });
  } catch (_) { barsLast = ''; /* 예전 APK */ }
}
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme());
// 폰 화면 배치가 바뀌면 (버튼 줄 ↔ 제스처, 화면 돌리기, 앱 다시 열기 등) 안드로이드가 버튼 줄 뒤를
// 시작 화면의 분홍 배경으로 되돌릴 수 있어요 → 그때마다 앱 화면 색을 다시 칠해요
let barsAgain = 0;
function repaintSystemBars() {
  clearTimeout(barsAgain);
  barsAgain = setTimeout(() => { barsLast = ''; applyTheme(); }, 150);
}
window.addEventListener('resize', repaintSystemBars);
window.addEventListener('orientationchange', repaintSystemBars);
window.addEventListener('focus', repaintSystemBars);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') repaintSystemBars(); });
setTimeout(repaintSystemBars, 1500); // 처음 켤 때 한 번 더 (시작 화면이 늦게 사라지는 폰)

// ---------- 토스트 ----------
function toast(message, { action, onAction, timeout = 3500 } = {}) {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = 'm-toast';
  el.innerHTML = `<span>${esc(message)}</span>${action ? `<button>${esc(action)}</button>` : ''}`;
  box.appendChild(el);
  const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 250); };
  if (action) el.querySelector('button').addEventListener('click', () => { kill(); onAction(); });
  setTimeout(kill, timeout);
  while (box.children.length > 3) box.firstChild.remove();
}

// =====================================================================
// 화면
// =====================================================================
const TABS = [
  { k: 'today', label: '오늘', ic: 'today' },
  { k: 'calendar', label: '캘린더', ic: 'calendar' },
  { k: 'lists', label: '목록', ic: 'lists' },
  { k: 'dday', label: '디데이', ic: 'dday' },
  { k: 'work', label: '근무', ic: 'work' },
  { k: 'notes', label: '포스트잇', ic: 'sticky' },
  { k: 'settings', label: '설정', ic: 'settings' },
];

// 아이폰 홈 화면 앱 표시 (display-mode 가 안 맞는 iOS 도 있어서 navigator.standalone 도 봐요) → mobile.css 의 .ios-app
if (navigator.standalone === true) document.documentElement.classList.add('ios-app');

function render() {
  if (!state.data) return;
  syncWidget();
  const app = $('#app');
  if (!app.querySelector('.m-tabs')) {
    app.innerHTML = `<main id="view" class="m-view"></main>
      <button class="m-fab" data-a="fab" aria-label="추가">${icon('plus')}</button>
      <nav class="m-tabs">${TABS.map((t) => `<button data-a="tab" data-k="${t.k}" aria-label="${t.label}" title="${t.label}"><span class="m-tab-ic">${icon(t.ic)}</span></button>`).join('')}</nav>`;
  }
  $$('.m-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.k === state.tab));
  $('.m-fab').hidden = state.tab === 'settings' || (state.tab === 'calendar' && BIG_CAL.matches); // 가로 태블릿 캘린더는 위쪽 + 버튼으로
  const view = $('#view');
  const keep = view.dataset.tab === state.tab + (state.listView || '') ? view.scrollTop : 0;
  view.dataset.tab = state.tab + (state.listView || '');
  view.innerHTML = ({ today: viewToday, calendar: viewCalendar, lists: viewLists, dday: viewDday, work: MWork.view, notes: MNotes.view, settings: viewSettings })[state.tab]();
  view.scrollTop = keep;
  Photos.hydrate(view);
  if (state.tab === 'calendar') fitCal();
}

function syncDot(compact = false) {
  const c = compact ? ' compact' : '';
  if (DEMO) return `<span class="m-sync demo${c}">${compact ? '' : '미리보기'}</span>`;
  if (state.offline) return `<span class="m-sync off${c}">${compact ? '' : '오프라인'}</span>`;
  const st = Cloud.status().status;
  return `<span class="m-sync ${st}${c}" title="${st === 'online' ? '동기화됨' : st === 'syncing' ? '동기화 중' : '연결 끊김'}"><i></i>${compact || st === 'online' ? '' : st === 'syncing' ? '동기화 중' : '오프라인'}</span>`;
}
// right: 오른쪽에 둘 버튼들 (있으면 동기화 표시는 점으로만)
function head(title, sub = '', left = '', right = '') {
  return `<header class="m-head">${left}<div class="m-head-t"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><span class="flex1"></span>${right ? `${right}${syncDot(true)}` : syncDot()}</header>`;
}

function taskRow(t, { hideDate = false } = {}) {
  const list = listById(t.listId);
  const due = t.dueDate && !(hideDate && !t.dueTime && taskEnd(t) === t.dueDate) ? (hideDate && taskEnd(t) === t.dueDate ? (t.endTime ? `${timeLabel(t.dueTime)}–${timeLabel(t.endTime)}` : timeLabel(t.dueTime)) : dueLabel(t)) : '';
  const subs = t.subtasks.length ? `${t.subtasks.filter((s) => s.done).length}/${t.subtasks.length}` : '';
  return `<div class="m-task ${t.done ? 'done' : ''}" style="--c:${esc(taskColor(t))}" data-a="open-task" data-id="${t.id}">
    <button class="m-check p${t.priority} ${t.done ? 'on' : ''}" data-a="toggle" data-id="${t.id}" aria-label="완료">${icon('check')}</button>
    <div class="m-task-body">
      <div class="m-task-title">${esc(t.title) || '제목 없음'}</div>
      <div class="m-task-meta">
        ${due ? `<span class="${isOverdue(t) ? 'over' : ''}">${esc(due)}</span>` : ''}
        ${t.repeat && t.repeat !== 'none' ? icon('repeat', 'mini') : ''}${t.remind != null ? icon('bell', 'mini') : ''}
        ${t.notes ? icon('note', 'mini') : ''}${HaruAttach.files(t).length ? icon('clip', 'mini') : ''}${subs ? `<span>${subs}</span>` : ''}
        ${t.listId !== 'inbox' ? `<span class="m-tag"><i style="background:${esc(list.color)}"></i>${esc(list.name)}</span>` : ''}
      </div>
    </div>
    ${t.priority ? `<span class="m-flag p${t.priority}">${icon('flag')}</span>` : ''}
  </div>`;
}
function section(key, title, tasks, { collapsed = false, hideDate = false, count = true } = {}) {
  if (!tasks.length) return '';
  const closed = state.showDone[key] === undefined ? collapsed : !state.showDone[key];
  return `<section class="m-sec">
    <button class="m-sec-h" data-a="sec" data-k="${key}" data-def="${collapsed ? 1 : 0}">${icon('chevD', closed ? 'rot' : '')}<span>${title}</span>${count ? `<b>${tasks.length}</b>` : ''}</button>
    ${closed ? '' : `<div class="m-sec-b">${tasks.map((t) => taskRow(t, { hideDate })).join('')}</div>`}
  </section>`;
}
function empty(ic, text, sub = '') {
  return `<div class="m-empty">${icon(ic)}<p>${text}</p>${sub ? `<span>${sub}</span>` : ''}</div>`;
}

// ---- 사진 일기 ----
const photosOn = (d) => (state.data.photos || []).filter((p) => p.date === d).sort((a, b) => a.createdAt - b.createdAt);
function cellPhoto(d) {
  const ps = photosOn(d);
  return ps.length ? `<span class="m-cell-ph">${Photos.imgTag(ps[0].thumb)}</span>` : '';
}
function photoStrip(d, title = '사진') {
  const ps = photosOn(d);
  return `<div class="m-photos">
    <div class="m-photos-h"><span>${title}</span>${ps.length ? `<b>${ps.length}</b>` : ''}</div>
    <div class="m-photos-row">
      ${ps.map((p) => `<button class="m-ph" data-a="ph-open" data-d="${d}" data-id="${p.id}">${Photos.imgTag(p.thumb)}</button>`).join('')}
      <button class="m-ph add" data-a="ph-add" data-d="${d}" aria-label="사진 추가">${icon('plus')}<span>사진</span></button>
    </div>
  </div>`;
}
function photoReady() {
  if (DEMO) { toast('미리보기에서는 사진을 올릴 수 없어요. 로그인하면 쓸 수 있어요'); return false; }
  if (!canEdit()) return false;
  return true;
}
async function addPhotos(date, files) {
  let ok = 0;
  for (let i = 0; i < files.length; i++) {
    toast(`사진 올리는 중… ${files.length > 1 ? `(${i + 1}/${files.length})` : ''}`, { timeout: 2500 });
    try { state.data.photos.push(await Photos.add(date, files[i])); ok++; commit(); } catch (err) { toast(Photos.errText(err), { timeout: 6000 }); break; }
  }
  if (ok) toast(`사진 ${ok}장을 올렸어요`);
}
function openPhotos(date, startId) {
  if (DEMO) { toast('미리보기에서는 사진을 볼 수 없어요'); return; }
  Photos.openViewer({
    title: `${dateLabel(date)}의 사진`,
    startId,
    getList: () => photosOn(date),
    onAdd: async (file) => { if (!canEdit()) throw new Error('오프라인이에요'); state.data.photos.push(await Photos.add(date, file)); commit(); },
    onDelete: async (p) => { await Photos.removeFiles([p]); state.data.photos = state.data.photos.filter((x) => x.id !== p.id); commit(); },
    onCaption: (p, text) => { const x = state.data.photos.find((y) => y.id === p.id); if (x) { x.caption = text; commit(); } },
  });
}

// ---- 오늘 ----
function viewToday() {
  const t = todayStr();
  const d = parseYmd(t);
  const open = state.data.tasks.filter((x) => !x.done);
  const over = sortTasks(open.filter((x) => x.dueDate && taskEnd(x) < t));
  const today = sortTasks(open.filter((x) => x.dueDate && x.dueDate <= t && taskEnd(x) >= t));
  const doneToday = sortTasks(state.data.tasks.filter((x) => x.done && x.doneAt && ymd(new Date(x.doneAt)) === t));
  const nd = state.data.ddays.map((x) => ({ x, ...ddayInfo(x.date, x.style) })).filter((o) => o.diff >= 0).sort((a, b) => a.diff - b.diff)[0];
  const hol = holidayOf(t);
  return `${head('오늘', `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAYS[d.getDay()]}요일${hol ? ` · ${esc(hol)}` : ''}`)}
    ${apkBanner()}
    ${nd ? `<button class="m-dday-strip" data-a="tab" data-k="dday" style="--c:${esc(ddColor(nd.x))}"><b>${nd.label}</b><span>${esc(nd.x.title)}</span>${icon('chevR')}</button>` : ''}
    ${photoStrip(t, '오늘의 사진')}
    ${section('over', '지난 일정', over)}
    ${section('today', '오늘', today, { hideDate: true })}
    ${!over.length && !today.length ? empty('sun', '오늘 할 일이 없어요', '아래 + 를 눌러 추가해 보세요') : ''}
    ${section('doneToday', '오늘 완료', doneToday, { collapsed: true, hideDate: true })}
    <div class="m-bottom-space"></div>`;
}

// ---- 캘린더 ----
// 가로로 놓은 태블릿: 캘린더가 화면 높이를 채우니 칸마다 들어가는 만큼만 일정 막대를 보여 줘요 (나머지는 +N)
const BIG_CAL = matchMedia('(min-width: 900px) and (orientation: landscape)');
function fitCal() {
  if (!BIG_CAL.matches) return;
  $$('#mCal .m-cell').forEach((c) => {
    const box = c.querySelector('.m-cell-bars');
    const bars = [...box.querySelectorAll('.m-bar')];
    const total = Number(c.dataset.n) || bars.length;
    const lim = c.getBoundingClientRect().bottom - 2;
    let more = box.querySelector('.m-more');
    for (let k = bars.length; k >= 0; k--) {
      bars.forEach((b, i) => { b.hidden = i >= k; });
      if (total > k) {
        if (!more) { more = document.createElement('span'); more.className = 'm-more'; box.append(more); }
        more.textContent = `+${total - k}`;
      } else if (more) { more.remove(); more = null; }
      const last = more || bars[k - 1];
      if (!last || last.getBoundingClientRect().bottom <= lim) break;
    }
  });
}
let calPanelIn = false; // 방금 열었을 때만 밀려 나오는 움직임
BIG_CAL.addEventListener('change', () => { if (state.data && (state.tab === 'calendar' || state.tab === 'dday')) render(); });
addEventListener('resize', () => { if (state.data && state.tab === 'calendar') fitCal(); });
function viewCalendar() {
  const [y, m] = state.calMonth.split('-').map(Number);
  const first = `${state.calMonth}-01`;
  const ws = S().weekStart || 0;
  const lead = (new Date(y, m - 1, 1).getDay() - ws + 7) % 7;
  const start = addDays(first, -lead);
  const t = todayStr();
  const heads = Array.from({ length: 7 }, (_, i) => { const wd = (ws + i) % 7; return `<span class="${wd === 0 ? 'sun' : wd === 6 ? 'sat' : ''}">${WEEKDAYS[wd]}</span>`; }).join('');
  let cells = '';
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    const wd = parseYmd(d).getDay();
    const out = d.slice(0, 7) !== state.calMonth;
    const items = tasksOn(d);
    const hol = holidayOf(d);
    const dd = state.data.ddays.find((x) => x.date === d);
    const shown = items.slice(0, BIG_CAL.matches ? 8 : 3); // 가로 태블릿은 칸이 커서 들어가는 만큼 (fitCal 이 맞춰요)
    cells += `<button class="m-cell${out ? ' out' : ''}${d === t ? ' today' : ''}${d === state.calSel ? ' sel' : ''}${photosOn(d).length ? ' has-ph' : ''}${wd === 0 || hol ? ' sun' : wd === 6 ? ' sat' : ''}" data-a="cal-day" data-d="${d}" data-n="${items.length}">
      <span class="m-cell-n">${parseYmd(d).getDate()}</span>
      ${dd ? `<i class="m-cell-dd" style="background:${esc(ddColor(dd))}"></i>` : ''}${cellPhoto(d)}
      <span class="m-cell-bars">${shown.map((x) => `<span class="m-bar ${x.done ? 'done' : ''}" style="--c:${esc(taskColor(x))}">${esc(x.title)}</span>`).join('')}${items.length > shown.length ? `<span class="m-more">+${items.length - shown.length}</span>` : ''}</span>
    </button>`;
    if (i === 34 && addDays(start, 35).slice(0, 7) !== state.calMonth) break; // 5주면 5줄만
  }
  const sel = state.calSel;
  const selItems = tasksOn(sel);
  const selHol = holidayOf(sel);
  const selDd = state.data.ddays.filter((x) => x.date === sel);
  const big = BIG_CAL.matches;
  const nav = `<div class="m-cal-nav"><button data-a="cal-move" data-dir="-1" aria-label="이전 달">${icon('chevL')}</button><button class="m-pill" data-a="cal-today">오늘</button><button data-a="cal-move" data-dir="1" aria-label="다음 달">${icon('chevR')}</button>${big ? `<button class="m-cal-add" data-a="fab" aria-label="일정 추가">${icon('plus')}</button>` : ''}</div>`;
  const panel = big && state.calPanel;
  const panelCls = panel ? ` open${calPanelIn ? ' in' : ''}` : '';
  calPanelIn = false;
  return `${head(`${y}년 ${m}월`, '', '', nav)}
    <div class="m-cal" id="mCal"><div class="m-cal-wd">${heads}</div><div class="m-cal-grid">${cells}</div></div>
    <div class="m-day${panelCls}">
      <div class="m-day-h"><b>${dateLabel(sel)}</b>${big ? `<button class="m-day-x" data-a="cal-panel-x" aria-label="닫기">${icon('x')}</button>` : ''}${selHol ? `<span class="m-hol">${esc(selHol)}</span>` : ''}${selDd.map((x) => `<span class="m-dd-chip" style="--c:${esc(ddColor(x))}">${icon('dday')}${esc(x.title)}</span>`).join('')}</div>
      ${photoStrip(sel)}
      ${selItems.length ? selItems.map((x) => taskRow(x, { hideDate: true })).join('') : `<p class="m-day-empty">일정이 없어요 · + 로 추가</p>`}
    </div>
    <div class="m-bottom-space"></div>`;
}

// ---- 목록 ----
function listViewInfo(k) {
  const t = todayStr();
  const all = state.data.tasks;
  if (k === 'next7') return { title: '다음 7일', tasks: sortTasks(all.filter((x) => !x.done && x.dueDate && x.dueDate <= addDays(t, 6) && taskEnd(x) >= t)), group: 'date' };
  if (k === 'all') return { title: '모든 할 일', tasks: sortTasks(all.filter((x) => !x.done)) };
  if (k === 'done') return { title: '완료됨', tasks: all.filter((x) => x.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)) };
  if (k.startsWith('list:')) {
    const l = listById(k.slice(5));
    return { title: esc(l.name), color: l.color, tasks: sortTasks(all.filter((x) => x.listId === l.id && !x.done)), doneTasks: sortTasks(all.filter((x) => x.listId === l.id && x.done)) };
  }
  return { title: '', tasks: [] };
}
function viewLists() {
  if (state.listView) {
    const info = listViewInfo(state.listView);
    const back = `<button class="m-back" data-a="list-back" aria-label="뒤로">${icon('chevL')}</button>`;
    let body;
    if (info.group === 'date') {
      const groups = new Map();
      const t = todayStr();
      for (const x of info.tasks) { const k = x.dueDate < t ? t : x.dueDate; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
      body = [...groups.entries()].sort().map(([d, xs]) => section(`n7:${d}`, dateLabel(d), xs, { hideDate: true })).join('');
    } else body = info.tasks.map((x) => taskRow(x)).join('');
    return `${head(info.title, '', back)}
      ${body || empty('done', '할 일이 없어요')}
      ${info.doneTasks ? section(`done:${state.listView}`, '완료', info.doneTasks, { collapsed: true }) : ''}
      <div class="m-bottom-space"></div>`;
  }
  const t = todayStr();
  const open = state.data.tasks.filter((x) => !x.done);
  const cnt = (f) => open.filter(f).length;
  const row = (k, ic, name, n, color) => `<button class="m-list-row" data-a="list-open" data-k="${k}">${color ? `<i class="m-dot" style="background:${esc(color)}"></i>` : icon(ic)}<span>${name}</span><span class="flex1"></span>${n ? `<b>${n}</b>` : ''}${icon('chevR', 'chev')}</button>`;
  return `${head('목록')}
    <div class="m-card">
      ${row('next7', 'week', '다음 7일', cnt((x) => x.dueDate && x.dueDate <= addDays(t, 6) && taskEnd(x) >= t))}
      ${row('all', 'all', '모든 할 일', open.length)}
      ${row('list:inbox', 'inbox', '수신함', cnt((x) => x.listId === 'inbox'))}
    </div>
    <div class="m-card-h"><span>내 목록</span><button data-a="list-add">${icon('plus')}목록 추가</button></div>
    <div class="m-card">
      ${state.data.lists.filter((l) => l.id !== 'inbox').map((l) => row(`list:${l.id}`, '', esc(l.name), cnt((x) => x.listId === l.id), l.color)).join('') || '<p class="m-day-empty">목록이 없어요</p>'}
    </div>
    <div class="m-card">${row('done', 'done', '완료됨', 0)}</div>
    <div class="m-bottom-space"></div>`;
}

// ---- 디데이 ----
function viewDday() {
  const items = state.data.ddays.map((x) => ({ x, ...ddayInfo(x.date, x.style) }))
    .sort((a, b) => (a.diff < 0) - (b.diff < 0) || (a.diff >= 0 ? a.diff - b.diff : b.diff - a.diff));
  const d = (s) => { const x = parseYmd(s); return `${x.getFullYear()}년 ${x.getMonth() + 1}월 ${x.getDate()}일 (${WEEKDAYS[x.getDay()]})`; };
  const list = `<div class="m-ddays">${items.map(({ x, label, sub, diff }) => { const done = ddayDone(x); return `
      <div class="m-dd ${diff < 0 ? 'past' : ''} ${diff === 0 ? 'is-today' : ''} ${done ? 'done' : ''}" style="--c:${esc(ddColor(x))}" data-a="dd-open" data-id="${x.id}" role="button" tabindex="0">
        <button class="m-dd-check ${done ? 'on' : ''}" data-a="dd-done" data-id="${x.id}" aria-label="${done ? '체크 풀기' : '완료'}">${icon('check')}</button>
        <span class="m-dd-l">${label}</span><span class="m-dd-t">${esc(x.title)}</span><span class="m-dd-s">${d(x.date)} · ${sub}</span>
      </div>`; }).join('') || empty('dday', '아직 디데이가 없어요', '+ 를 눌러 기다리는 날을 추가해 보세요')}</div>`;
  // 가로로 놓은 태블릿: 디데이 양옆에 포스트잇 (만든 순서대로 왼쪽 · 오른쪽 번갈아, 누르면 열려요)
  if (!BIG_CAL.matches) return `${head('디데이', '기다리는 날까지 며칠 남았는지')}${list}<div class="m-bottom-space"></div>`;
  const notes = MNotes.list().slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const side = (arr) => `<aside class="m-dd-notes">${arr.map((n) => MNotes.cardHTML(n, { noWhen: true, cls: 'm-dd-note' })).join('')}
    <button class="m-dd-note-add" data-a="dd-note-new">${icon('plus')}<span>포스트잇</span></button></aside>`;
  return `${head('디데이', '기다리는 날까지 며칠 남았는지')}
    <div class="m-dd-wrap">${side(notes.filter((_, i) => i % 2 === 0))}${list}${side(notes.filter((_, i) => i % 2 === 1))}</div>
    <div class="m-bottom-space"></div>`;
}

// ---- 설정 ----
function viewSettings() {
  const s = S();
  const user = !DEMO && Cloud.user();
  const st = DEMO ? null : Cloud.status();
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const seg = (k, opts) => `<div class="m-seg">${opts.map(([v, l]) => `<button class="${String(s[k]) === String(v) ? 'on' : ''}" data-a="set" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  return `${head('설정', APP_VERSION ? `HaruPlanner ${esc(APP_VERSION)}${APP_BUILD ? ` · 빌드 ${esc(APP_BUILD)}` : ''}` : '')}
    <div class="m-card m-pad">
      <div class="m-acc">${icon('cloud')}<div><b>${DEMO ? '미리보기 (저장 안 됨)' : esc(user ? user.email : '')}</b>
        <span>${DEMO ? '로그인하면 데스크톱과 실시간으로 맞춰져요' : state.offline ? '오프라인 · 마지막으로 받은 일정을 보여주는 중' : st.status === 'online' ? '데스크톱과 실시간 동기화 중' : st.status === 'syncing' ? '동기화 중…' : esc(st.msg || '연결을 기다리는 중…')}</span></div></div>
    </div>
    <div class="m-card m-pad">
      <div class="m-set"><span>테마</span>${seg('theme', [['system', '자동'], ['light', '밝게'], ['dark', '어둡게']])}</div>
      <div class="m-set col"><span>메인 색상</span><div class="m-swatches">${ACCENT_PRESETS.map((c) => `<button class="m-sw ${String(s.accent).toLowerCase() === c ? 'on' : ''}" style="--c:${c}" data-a="set" data-k="accent" data-v="${c}" aria-label="${c}"></button>`).join('')}</div></div>
      <div class="m-set"><span>디데이 색</span>${seg('ddayColorMode', [['accent', '메인 색'], ['custom', '직접']])}</div>
      ${s.ddayColorMode === 'custom' ? `<div class="m-set col"><span>디데이 기본 색</span><div class="m-swatches">${PRESET_COLORS.map((c) => `<button class="m-sw ${String(s.ddayColor).toLowerCase() === c ? 'on' : ''}" style="--c:${c}" data-a="set" data-k="ddayColor" data-v="${c}"></button>`).join('')}</div></div>` : ''}
      <div class="m-set"><span>한 주의 시작</span>${seg('weekStart', [[0, '일요일'], [1, '월요일']])}</div>
      <div class="m-set"><span>공휴일 표시</span>${seg('showHolidays', [[true, '켜기'], [false, '끄기']])}</div>
    </div>
    ${ANDROID_APP && HaruWidget ? widgetSetHTML() : ''}
    ${isAndroid && !ANDROID_APP ? `<div class="m-card m-pad m-install">
      <b>${icon('share')}안드로이드 앱(APK)으로 설치하기</b>
      <p>갤럭시는 앱 파일(APK)로 설치할 수도 있어요. 설치한 뒤에도 화면은 자동으로 최신이 돼요.</p>
      <a class="m-btn primary" href="HaruPlanner.apk" download>APK 받기</a>
      <p class="m-muted">처음 설치할 때 "출처를 알 수 없는 앱" 허용을 물어보면 허용해 주세요.</p>
    </div>` : ''}
    ${ANDROID_APP ? `<p class="m-foot">안드로이드 앱 ${esc(ANDROID_APP.slice(1).join('.'))}${apkInfo && apkNewer() ? ` · <button class="m-link" data-a="apk-update">새 버전 ${esc(apkInfo.version)} 설치</button>` : ''}</p>` : ''}
    ${calCardsHTML()}
    ${backupCardHTML()}
    ${changelogCardHTML()}
    ${devSlotHTML()}
    ${standalone || ANDROID_APP ? '' : `<div class="m-card m-pad m-install">
      <b>${icon('share')}홈 화면에 앱으로 추가하기</b>
      <p><b>아이폰 (Safari)</b>: 아래 공유 버튼 ${icon('share', 'mini')} → <b>홈 화면에 추가</b></p>
      <p><b>갤럭시 (Chrome · 삼성 인터넷)</b>: 오른쪽 위 ⋮ (또는 ≡) → <b>홈 화면에 추가 / 앱 설치</b></p>
      <p class="m-muted">추가한 아이콘으로 열면 주소창 없이 앱처럼 열려요. 처음 한 번은 다시 로그인해야 할 수 있어요.</p>
    </div>`}
    <div class="m-card m-pad">
      ${DEMO ? '<button class="m-btn primary" data-a="go-login">로그인하러 가기</button>' : `<button class="m-btn" data-a="resync">${icon('repeat')}지금 다시 맞추기</button><button class="m-btn" data-a="hard-reload">최신 버전으로 다시 불러오기</button><button class="m-btn danger" data-a="logout">로그아웃</button>`}
    </div>
    <p class="m-foot">알림은 데스크톱 앱에서 울려요. 모바일 웹 앱은 꺼져 있을 때 알림을 보낼 수 없어요.</p>
    <div class="m-bottom-space"></div>`;
}

// =====================================================================
// 아래에서 올라오는 시트 (할 일 추가·수정, 날짜, 우선순위, 디데이 …)
// =====================================================================
const sheets = [];
function openSheet(html, { cls = '', onClose, onMount } = {}) {
  const root = $('#sheetRoot');
  const wrap = document.createElement('div');
  wrap.className = 'm-sheet-wrap';
  wrap.innerHTML = `<div class="m-backdrop" data-a="sheet-close"></div><div class="m-sheet ${cls}"><div class="m-grab" data-a="sheet-close"></div>${html}</div>`;
  root.appendChild(wrap);
  const sh = { wrap, el: wrap.querySelector('.m-sheet'), onClose };
  sheets.push(sh);
  void wrap.offsetHeight; // 한 번 그리게 한 뒤 바로 올라오게 (애니메이션 프레임을 기다리지 않아요)
  wrap.classList.add('in');
  if (onMount) onMount(sh.el);
  dragToClose(sh);
  return sh;
}
function closeSheet(opts = {}) {
  const sh = sheets.pop();
  if (!sh) return;
  if (sh.onClose && !opts.silent) sh.onClose(opts);
  sh.wrap.classList.remove('in', 'kb-top');
  setTimeout(() => sh.wrap.remove(), 260);
}
const topSheet = () => sheets[sheets.length - 1];
function rerenderSheet(sh, html) {
  const keepScroll = sh.el.scrollTop;
  sh.el.innerHTML = `<div class="m-grab" data-a="sheet-close"></div>${html}`;
  sh.el.scrollTop = keepScroll;
}
// 손잡이를 아래로 끌면 닫혀요
function dragToClose(sh) {
  const grab = sh.el.querySelector('.m-grab');
  if (!grab) return;
  let y0 = null;
  sh.el.addEventListener('touchstart', (e) => { if (e.target.closest('.m-grab')) y0 = e.touches[0].clientY; }, { passive: true });
  sh.el.addEventListener('touchmove', (e) => { if (y0 === null) return; const dy = Math.max(0, e.touches[0].clientY - y0); sh.el.style.transform = `translateY(${dy}px)`; }, { passive: true });
  sh.el.addEventListener('touchend', (e) => {
    if (y0 === null) return;
    const dy = e.changedTouches[0].clientY - y0;
    y0 = null;
    sh.el.style.transform = '';
    if (dy > 90 && topSheet() === sh) closeSheet();
  });
}

// ---------- 할 일 시트 (추가 / 수정) ----------
let taskSheet = null; // { mode:'add'|'edit', id, d:{date,endDate,time,endTime,remind,repeat,priority,listId}, color }
function taskSheetHTML() {
  const ts = taskSheet;
  const d = ts.d;
  const t = ts.mode === 'edit' ? taskById(ts.id) : null;
  const list = listById(d.listId);
  return `<div class="m-ts">
    <div class="m-ts-top">
      ${t ? `<button class="m-check p${d.priority} ${t.done ? 'on' : ''}" data-a="ts-done">${icon('check')}</button>` : ''}
      <button class="m-chip date ${d.date ? '' : 'empty'}" data-a="ts-date">${icon('calendar')}<span>${esc(draftLabel(d))}</span>${d.repeat && d.repeat !== 'none' ? icon('repeat', 'mini') : ''}${d.remind != null ? icon('bell', 'mini') : ''}</button>
      <span class="flex1"></span>
      <button class="m-icbtn m-flag p${d.priority}" data-a="ts-prio" aria-label="우선순위">${icon('flag')}</button>
    </div>
    ${t && seriesOf(t).length > 1 ? `<div class="m-scope"><span class="m-scope-l">${icon('repeat', 'mini')}고칠 범위</span><div class="m-scope-seg">
      <button class="${seriesEditOn(t) ? '' : 'on'}" data-a="ts-scope" data-all="0">이 날만</button>
      <button class="${seriesEditOn(t) ? 'on all' : ''}" data-a="ts-scope" data-all="1">반복 ${seriesOf(t).length}개 모두</button></div></div>` : ''}
    <textarea id="tsTitle" class="m-ts-title" rows="1" placeholder="무엇을 하고 싶으신가요?" enterkeyhint="${ts.mode === 'add' ? 'send' : 'done'}">${t ? esc(t.title) : esc(ts.title || '')}</textarea>
    <textarea id="tsNotes" class="m-ts-notes" rows="2" placeholder="메모">${t ? esc(t.notes || '') : esc(ts.notes || '')}</textarea>
    <div class="m-qc"><div id="mQcList">${mQcListHTML()}</div>
      <div class="m-qc-item add"><span class="m-qc-plus">${icon('plus')}</span><input id="mQcNew" class="m-qc-text" placeholder="체크리스트 추가" enterkeyhint="done" autocomplete="off"></div></div>
    ${t ? mAttHTML(t) : mAttDraftHTML()}
    <div class="m-ts-colors" ${ts.colorsOpen ? '' : 'hidden'}>
      <button class="m-sw list ${ts.color ? '' : 'on'}" style="--c:${esc(list.color)}" data-a="ts-color" data-v="">목록</button>
      ${PRESET_COLORS.map((c) => `<button class="m-sw ${ts.color === c ? 'on' : ''}" style="--c:${c}" data-a="ts-color" data-v="${c}"></button>`).join('')}
    </div>
    <div class="m-ts-foot">
      <label class="m-chip list"><i style="background:${esc(list.color)}"></i><span>${esc(list.name)}</span>${icon('chevD', 'mini')}
        <select id="tsList" aria-label="목록">${state.data.lists.map((l) => `<option value="${l.id}" ${l.id === d.listId ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
      <button class="m-icbtn" data-a="ts-colors" aria-label="색상"><span class="m-dotlg" style="background:${esc(ts.color || list.color)}"></span></button>
      <span class="flex1"></span>
      ${t && seriesOf(t).length > 1 ? `<button class="m-chip danger" data-a="ts-delete-series">${icon('trash', 'mini')}반복 ${seriesOf(t).length}개 모두 삭제</button>` : ''}
      ${t ? `<button class="m-icbtn danger" data-a="ts-delete" aria-label="${seriesOf(t).length > 1 ? '이 날만 삭제' : '삭제'}">${icon('trash')}</button>` : `<button class="m-send" data-a="ts-save" aria-label="추가">${icon('send')}</button>`}
    </div>
  </div>`;
}
// ---------- 메모 아래 체크리스트 (하위 작업 subtasks 와 같은 데이터 · PC 와 같이 써요) ----------
function mQcItems() {
  const ts = taskSheet;
  if (!ts) return null;
  if (ts.mode === 'edit') { const t = taskById(ts.id); return t ? t.subtasks : null; }
  return ts.subs || (ts.subs = []);
}
function mQcListHTML() {
  return (mQcItems() || []).map((s) => `<div class="m-qc-item${s.done ? ' done' : ''}">
    <button class="m-check sm ${s.done ? 'on' : ''}" data-a="qc-toggle" data-sub="${s.id}" aria-label="${s.done ? '체크 풀기' : '체크'}">${icon('check')}</button>
    <input class="m-qc-text" data-qc="${s.id}" value="${esc(s.title)}" enterkeyhint="next" autocomplete="off">
    <button class="m-qc-del" data-a="qc-del" data-sub="${s.id}" aria-label="지우기">${icon('x')}</button></div>`).join('');
}
// 목록만 다시 그려요 (추가 칸은 그대로라 키보드가 안 내려가요). focus: 그 항목 id
function mQcRender(focus) {
  const box = $('#mQcList');
  if (!box) return;
  box.innerHTML = mQcListHTML();
  const el = focus && box.querySelector(`[data-qc="${focus}"]`);
  if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
}
function mQcChanged() { if (taskSheet && taskSheet.mode === 'edit') commit(); }
function mQcRemove(id, focusPrev) {
  const items = mQcItems();
  const i = items ? items.findIndex((x) => x.id === id) : -1;
  if (i < 0) return;
  items.splice(i, 1);
  mQcRender(focusPrev && i > 0 ? items[i - 1].id : null);
  if (focusPrev && i === 0) { const n = $('#mQcNew'); if (n) n.focus(); }
  mQcChanged();
}
function openTaskSheet(mode, opts = {}) {
  if (!canEdit()) return;
  if (mode === 'edit') {
    const t = taskById(opts.id);
    if (!t) return;
    if (seriesEdit && seriesEdit.id !== t.id) seriesEdit = null;
    taskSheet = { mode, id: t.id, color: t.color || null, d: { date: t.dueDate, endDate: t.endDate, time: t.dueTime, endTime: t.endTime || null, remind: t.remind ?? null, repeat: t.repeat || 'none', priority: t.priority || 0, listId: t.listId } };
  } else {
    taskSheet = { mode, color: null, d: { date: opts.date ?? null, endDate: null, time: null, endTime: null, remind: null, repeat: 'none', priority: 0, listId: opts.listId || 'inbox' } };
  }
  openSheet(taskSheetHTML(), {
    cls: 'task',
    onMount: (el) => {
      const ti = $('#tsTitle', el);
      autoGrow(ti);
      autoGrow($('#tsNotes', el));
      if (mode === 'add') setTimeout(() => ti.focus(), 60);
    },
    onClose: ({ discard } = {}) => { // 바깥을 누르거나 내려서 닫아도 적어 둔 건 저장돼요
      const ts = taskSheet;
      taskSheet = null;
      if (!ts) return;
      if (ts.mode === 'add') { if (!discard) saveNewTask(ts); } else finishEdit(ts);
      seriesEdit = null; // 다음에 열 때는 다시 "이 날만"부터
    },
  });
}
// ---------- 일정 첨부파일 (구글 드라이브 · 파일 하나 5GB · attach.js) ----------
const Attach = HaruAttach.manager({
  newId: () => uid(),
  findTask: (id) => (state.data ? taskById(id) : null),
  data: () => state.data,
  userId: () => (!DEMO && Cloud.isActive() && Cloud.user() ? Cloud.user().id : ''),
  saved: () => { save(); mAttRefresh(); },
  changed: () => mAttRefresh(),
  toast: (m) => toast(m, { timeout: 6000 }),
});
const mAttPct = (a, b) => (b > 0 ? Math.min(100, Math.floor((a / b) * 100)) : 0);
function mAttHTML(t) {
  const list = HaruAttach.files(t);
  const jobs = Attach.pending(t.id);
  const ic = (name, type) => { const k = HaruAttach.kindOf(name, type); return `<span class="att-ic k-${k.k}">${esc(k.ext.slice(0, 4).toUpperCase())}</span>`; };
  const row = (a) => {
    const p = Attach.progressOf(a.drive);
    return `<div class="m-att-row" data-att="${esc(a.id)}">
      ${ic(a.name, a.type)}
      <button class="m-att-main" data-a="att-open" data-att="${esc(a.id)}"><span class="m-att-name">${esc(a.name)}</span>
        ${p ? `<span class="m-att-bar"><i style="width:${mAttPct(p.got, p.total)}%"></i></span>` : `<small>${HaruAttach.fmtSize(a.size)}</small>`}</button>
      <button class="m-icbtn sm" data-a="att-del" data-att="${esc(a.id)}" aria-label="첨부 빼기">${icon('x')}</button>
    </div>`;
  };
  const jrow = (j) => `<div class="m-att-row ${j.state === 'err' ? 'err' : 'up'}" data-job="${esc(j.id)}">
      ${ic(j.name, j.type)}
      <div class="m-att-main"><span class="m-att-name">${esc(j.name)}</span>
        ${j.state === 'err' ? `<small class="m-att-err">못 올렸어요 · ${esc(j.err || '')}</small>` : `<span class="m-att-bar"><i style="width:${mAttPct(j.sent, j.size)}%"></i></span>`}</div>
      ${j.state === 'err' ? `<button class="m-icbtn sm" data-a="att-retry" data-job="${esc(j.id)}" aria-label="다시 올리기">${icon('repeat')}</button>` : `<small class="m-att-pct">${j.state === 'wait' ? '대기' : `${mAttPct(j.sent, j.size)}%`}</small>`}
      <button class="m-icbtn sm" data-a="att-cancel" data-job="${esc(j.id)}" aria-label="${j.state === 'err' ? '빼기' : '올리기 취소'}">${icon('x')}</button>
    </div>`;
  const sig = [...list.map((a) => `${a.id}:${Attach.progressOf(a.drive) ? 1 : 0}`), ...jobs.map((j) => `${j.id}:${j.state}`)].join('|');
  return `<div class="m-att" data-task="${esc(t.id)}" data-sig="${esc(sig)}">
    ${list.map(row).join('')}${jobs.map(jrow).join('')}
    <button class="m-chip m-att-add" data-a="att-add">${icon('clip', 'mini')}파일 첨부${list.length ? ` · ${list.length}개` : ''}</button>
  </div>`;
}
// 새 할 일에 골라 둔 파일 (추가하면 올라가요)
function mAttDraftHTML() {
  const fl = (taskSheet && taskSheet.files) || [];
  return `<div class="m-att" data-draft="1">
    ${fl.map((f, i) => { const k = HaruAttach.kindOf(f.name, f.type); return `<div class="m-att-row">
      <span class="att-ic k-${k.k}">${esc(k.ext.slice(0, 4).toUpperCase())}</span>
      <div class="m-att-main"><span class="m-att-name">${esc(f.name)}</span><small>${HaruAttach.fmtSize(f.size)}</small></div>
      <button class="m-icbtn sm" data-a="att-draft-x" data-i="${i}" aria-label="빼기">${icon('x')}</button></div>`; }).join('')}
    <button class="m-chip m-att-add" data-a="att-add">${icon('clip', 'mini')}파일 첨부${fl.length ? ` · ${fl.length}개` : ''}</button>
  </div>`;
}
// 진행 막대만 바뀌면 막대만 고쳐요 (메모를 쓰는 중이어도 시트를 다시 그리지 않게)
function mAttRefresh() {
  const sh = sheets.find((s) => s.el.classList.contains('task'));
  const box = sh && $('.m-att', sh.el);
  if (box && box.dataset.draft) { box.outerHTML = mAttDraftHTML(); return; }
  const t = taskSheet && taskSheet.mode === 'edit' && state.data && taskById(taskSheet.id);
  if (!box || !t || box.dataset.task !== t.id) return;
  const html = mAttHTML(t);
  const sig = (/data-sig="([^"]*)"/.exec(html) || [])[1];
  if (sig !== box.dataset.sig) { box.outerHTML = html; return; }
  for (const j of Attach.pending(t.id)) {
    const r = j.state !== 'err' && box.querySelector(`[data-job="${CSS.escape(j.id)}"]`);
    if (!r) continue;
    const bar = r.querySelector('.m-att-bar i');
    if (bar) bar.style.width = `${mAttPct(j.sent, j.size)}%`;
    const pc = r.querySelector('.m-att-pct');
    if (pc) pc.textContent = j.state === 'wait' ? '대기' : `${mAttPct(j.sent, j.size)}%`;
  }
  for (const a of HaruAttach.files(t)) {
    const p = Attach.progressOf(a.drive);
    const bar = p && box.querySelector(`[data-att="${CSS.escape(a.id)}"] .m-att-bar i`);
    if (bar) bar.style.width = `${mAttPct(p.got, p.total)}%`;
  }
}
function mAttPick(taskId) {
  if (DEMO || !Cloud.isActive()) { toast('파일 첨부는 로그인하고 구글 드라이브를 연결하면 쓸 수 있어요', { timeout: 5000 }); return; }
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.multiple = true;
  inp.style.display = 'none';
  document.body.appendChild(inp);
  inp.addEventListener('change', () => {
    let fl = [...(inp.files || [])].map((f) => ({ name: f.name, size: f.size, type: f.type, file: f }));
    inp.remove();
    if (!taskId) { // 새 할 일: 골라 두고, 추가할 때 올려요
      const big = fl.find((f) => f.size > HaruAttach.MAX);
      if (big) toast(`파일 하나는 5GB까지 넣을 수 있어요 · "${big.name}"`, { timeout: 5000 });
      fl = fl.filter((f) => f.size <= HaruAttach.MAX);
      if (taskSheet && taskSheet.mode === 'add' && fl.length) { taskSheet.files = [...(taskSheet.files || []), ...fl]; mAttRefresh(); }
      return;
    }
    if (fl.length) Attach.add(taskId, fl);
  });
  inp.click();
}
async function mAttOpen(attId) {
  const t = taskSheet && taskById(taskSheet.id);
  const att = t && HaruAttach.files(t).find((a) => a.id === attId);
  if (!att) return;
  if (DEMO || !Cloud.isActive()) { toast('로그인하면 열 수 있어요'); return; }
  if (Number(att.size) > 300 * 1024 * 1024 && !(await askConfirm(`${HaruAttach.fmtSize(att.size)}짜리 큰 파일이에요.\n폰에서 받으면 시간이 걸리고 데이터를 많이 써요. 받을까요?`, { okText: '받기' }))) return;
  try {
    const blob = await Attach.download(att);
    if (!blob) return;
    const file = new File([blob], att.name, { type: att.type || blob.type || 'application/octet-stream' });
    // 안드로이드 앱에서는 공유 창으로 (저장 · 다른 앱으로 열기), 브라우저에서는 바로 내려받기
    if (/HaruPlannerAndroid\//.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: att.name }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = att.name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
  } catch (e) { toast(`파일을 열지 못했어요 · ${e.message || e}`, { timeout: 6000 }); }
}
function mAttRemove(attId) {
  const t = taskSheet && taskById(taskSheet.id);
  const att = t && HaruAttach.files(t).find((a) => a.id === attId);
  if (!att) return;
  withUndo(`"${att.name}" 첨부를 뺐어요`, () => { t.files = HaruAttach.files(t).filter((a) => a.id !== attId); });
  refreshTaskSheet();
}

function refreshTaskSheet() {
  const sh = sheets.find((s) => s.el.classList.contains('task'));
  if (!sh || !taskSheet) return;
  const ti = $('#tsTitle', sh.el);
  const no = $('#tsNotes', sh.el);
  if (taskSheet.mode === 'add') { taskSheet.title = ti ? ti.value : taskSheet.title; taskSheet.notes = no ? no.value : taskSheet.notes; }
  rerenderSheet(sh, taskSheetHTML());
  autoGrow($('#tsTitle', sh.el));
  autoGrow($('#tsNotes', sh.el));
}
// 수정 중인 할 일에 바로 반영
function applyEdit() {
  if (!taskSheet || taskSheet.mode !== 'edit') return;
  const t = taskById(taskSheet.id);
  if (!t) return;
  const d = taskSheet.d;
  if (t.dueDate !== d.date || t.dueTime !== d.time || t.remind !== d.remind) t.reminded = null;
  Object.assign(t, { dueDate: d.date, endDate: d.endDate, dueTime: d.time, endTime: d.endTime, remind: d.date ? d.remind : null, repeat: d.date ? d.repeat || 'none' : 'none', priority: d.priority, listId: d.listId, color: taskSheet.color });
  fixEndTime(t);
  if (t.repeat === 'yearly10' || t.repeat === 'weekrange') { // 고친 할 일도 회차들로 펼쳐요
    if (inSeries(t)) toast('이미 반복 묶음이에요. 묶음을 지운 뒤 다시 만들어 주세요');
    expandSeries(t, d.wdays, d.until);
    t.repeat = 'none';
    d.repeat = 'none';
    d.date = t.dueDate;
    d.endDate = t.endDate;
  }
  commit();
}
function finishEdit(ts) {
  const t = taskById(ts.id);
  if (!t) return;
  if (!String(t.title || '').trim()) t.title = '제목 없음';
  commit();
}
function saveNewTask(ts) {
  const el = $('#tsTitle');
  const title = (el ? el.value : ts.title || '').trim();
  if (!title) return false;
  const notes = ($('#tsNotes') ? $('#tsNotes').value : ts.notes || '').replace(/\s+$/, '');
  const d = ts.d;
  // 체크리스트 (추가 칸에 적다 만 것도 넣어요)
  const subtasks = (ts.subs || []).filter((s) => s.title.trim()).map((s) => ({ ...s, title: s.title.trim() }));
  const pend = $('#mQcNew') ? $('#mQcNew').value.trim() : '';
  if (pend) subtasks.push({ id: uid(), title: pend, done: false });
  const t = addTask({ title, notes, subtasks, listId: d.listId, color: ts.color, priority: d.priority, dueDate: d.date, endDate: d.endDate, dueTime: d.time, endTime: d.endTime, remind: d.date ? d.remind : null, repeat: d.date ? d.repeat : 'none', wdays: d.wdays, until: d.until });
  toast(`"${title}" 추가했어요`);
  if (t && ts.files && ts.files.length) Attach.add(t.id, ts.files); // 골라 둔 첨부파일
  return true;
}
function autoGrow(ta) { if (!ta) return; ta.style.height = 'auto'; ta.style.height = `${ta.scrollHeight}px`; }

// ---------- 날짜 시트 ----------
let dateDraft = null;
let dpMonth = null;
function dateSheetHTML() {
  const x = dateDraft;
  const t = todayStr();
  const [y, m] = dpMonth.split('-').map(Number);
  const ws = S().weekStart || 0;
  const lead = (new Date(y, m - 1, 1).getDay() - ws + 7) % 7;
  const start = addDays(`${dpMonth}-01`, -lead);
  const heads = Array.from({ length: 7 }, (_, i) => { const wd = (ws + i) % 7; return `<span class="${wd === 0 ? 'sun' : wd === 6 ? 'sat' : ''}">${WEEKDAYS[wd]}</span>`; }).join('');
  let cells = '';
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    const inr = x.endDate && x.date && d > x.date && d < x.endDate;
    cells += `<button class="m-dp-d${d.slice(0, 7) !== dpMonth ? ' out' : ''}${d === t ? ' today' : ''}${d === x.date || d === x.endDate ? ' on' : ''}${inr ? ' in' : ''}${holidayOf(d) || parseYmd(d).getDay() === 0 ? ' sun' : ''}" data-a="dp-pick" data-d="${d}">${parseYmd(d).getDate()}</button>`;
  }
  const quick = [['today', 'sun', '오늘'], ['tomorrow', 'sunrise', '내일'], ['week', 'plus7', '다음 주'], ['none', 'nodate', '날짜 없음']];
  return `<div class="m-dp">
    <div class="m-dp-quick">${quick.map(([k, ic, l]) => `<button data-a="dp-quick" data-k="${k}">${icon(ic)}<span>${l}</span></button>`).join('')}</div>
    <div class="m-dp-mh"><b>${y}년 ${m}월</b><span class="flex1"></span><button data-a="dp-month" data-dir="-1">${icon('chevL')}</button><button data-a="dp-month" data-dir="0" class="m-pill sm">오늘</button><button data-a="dp-month" data-dir="1">${icon('chevR')}</button></div>
    <div class="m-dp-wd">${heads}</div>
    <div class="m-dp-grid">${cells}</div>
    <div class="m-dp-mode"><button class="${x.rangeMode ? '' : 'on'}" data-a="dp-range" data-v="0">하루</button><button class="${x.rangeMode ? 'on' : ''}" data-a="dp-range" data-v="1">여러 날 (기간)</button></div>
    ${x.rangeMode ? `<p class="m-dp-hint">${x.endDate ? `${shortMd(x.date)} – ${shortMd(x.endDate)} · ${diffDays(x.endDate, x.date) + 1}일` : '끝나는 날을 눌러 주세요'}</p>` : ''}
    <div class="m-dp-rows">
      <label class="m-dp-row">${icon('clock')}<span>시간</span><span class="flex1"></span>
        <input type="time" id="dpTime" value="${x.time || ''}" ${x.date ? '' : 'disabled'}>
        ${x.time ? `<button class="m-x" data-a="dp-clear-time" aria-label="시간 지우기">${icon('x')}</button>` : ''}</label>
      ${x.time ? `<label class="m-dp-row sub"><span>끝나는 시각</span><span class="flex1"></span><input type="time" id="dpEnd" value="${x.endTime || ''}">${x.endTime ? `<button class="m-x" data-a="dp-clear-end" aria-label="끝 시각 지우기">${icon('x')}</button>` : ''}</label>` : ''}
      <label class="m-dp-row">${icon('bell')}<span>알림</span><span class="flex1"></span>
        <select id="dpRemind" ${x.date ? '' : 'disabled'}>${REMINDS.map((r) => `<option value="${r.v}" ${String(x.remind ?? '') === r.v ? 'selected' : ''}>${r.label}</option>`).join('')}</select></label>
      <label class="m-dp-row">${icon('repeat')}<span>반복</span><span class="flex1"></span>
        <select id="dpRepeat" ${x.date ? '' : 'disabled'}>${REPEATS.map((r) => `<option value="${r.v}" ${x.repeat === r.v ? 'selected' : ''}>${r.label}</option>`).join('')}</select></label>
      ${x.repeat === 'weekrange' && x.date ? weekRangeHTML(x) : ''}
    </div>
    <div class="m-dp-foot"><button class="m-btn" data-a="dp-cancel">취소</button><button class="m-btn primary" data-a="dp-ok">확인</button></div>
  </div>`;
}
// 매주 · 요일과 기간: 요일 체크 + 끝나는 날 (시작 = 고른 날짜)
const WR_WEEKS = [[4, '4주'], [8, '8주'], [12, '12주'], [26, '6개월'], [52, '1년']];
function wrFix(x) {
  if (x.repeat !== 'weekrange' || !x.date) return;
  if (!x.wdays) x.wdays = [parseYmd(x.date).getDay()];
  if (!x.until || x.until < x.date) x.until = addDays(x.date, 8 * 7 - 1);
  if (diffDays(x.until, x.date) > 3 * 366) x.until = addDays(x.date, 3 * 366);
}
function weekRangeHTML(x) {
  wrFix(x);
  const days = new Set(x.wdays || []);
  const n = weeklySeriesDates(x.date, x.until, x.wdays).length;
  const weeks = Math.floor(diffDays(x.until, x.date) / 7) + 1;
  return `<div class="m-wr">
    <div class="m-wr-days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button class="${days.has(d) ? 'on' : ''}${d === 0 ? ' sun' : d === 6 ? ' sat' : ''}" data-a="dp-wr-day" data-d="${d}" role="checkbox" aria-checked="${days.has(d)}">${WEEK_KO[d]}</button>`).join('')}</div>
    <label class="m-dp-row sub"><span>${shortMd(x.date)} 부터</span><span class="flex1"></span><input type="date" id="dpUntil" value="${x.until}" min="${x.date}"><span>까지</span></label>
    <div class="m-wr-quick">${WR_WEEKS.map(([w, label]) => `<button class="${weeks === w ? 'on' : ''}" data-a="dp-wr-weeks" data-n="${w}">${label}</button>`).join('')}</div>
    <p class="m-dp-hint">${n ? `${weeks}주 동안 매주 ${weekDaysText(x.wdays)} · 할 일 <b>${n}개</b>를 만들어요` : '요일을 하나 이상 골라 주세요'}</p>
  </div>`;
}
function openDateSheet() {
  const d = taskSheet.d;
  dateDraft = { date: d.date, endDate: d.endDate, time: d.time, endTime: d.endTime, remind: d.remind, repeat: d.repeat || 'none', rangeMode: !!(d.endDate && d.endDate > d.date), wdays: d.wdays || null, until: d.until || null };
  dpMonth = (d.date || todayStr()).slice(0, 7);
  openSheet(dateSheetHTML(), { cls: 'date' });
}
function refreshDateSheet() { const sh = topSheet(); if (sh && sh.el.classList.contains('date')) rerenderSheet(sh, dateSheetHTML()); }
function applyDate(x) {
  if (!x.date) Object.assign(x, { endDate: null, time: null, endTime: null, remind: null, repeat: 'none' });
  if (x.endDate && x.endDate <= x.date) x.endDate = null;
  const tmp = { dueDate: x.date, endDate: x.endDate, dueTime: x.time, endTime: x.endTime };
  fixEndTime(tmp);
  x.endTime = tmp.endTime;
  wrFix(x);
  Object.assign(taskSheet.d, { date: x.date, endDate: x.endDate, time: x.time, endTime: x.endTime, remind: x.remind, repeat: x.repeat, wdays: x.wdays, until: x.until });
  closeSheet({ silent: true });
  applyEdit();
  refreshTaskSheet();
}

// ---------- 고르기 시트 (우선순위 · 목록 추가 등) ----------
function openPickSheet(title, items, onPick) {
  openSheet(`<div class="m-pick"><h3>${title}</h3>${items.map((it, i) => `<button class="m-pick-i ${it.on ? 'on' : ''}" data-a="pick" data-i="${i}">${it.html}${it.on ? icon('check', 'tick') : ''}</button>`).join('')}</div>`, { cls: 'pick' });
  pickHandler = (i) => { closeSheet({ silent: true }); onPick(items[i]); };
}
let pickHandler = null;

// ---------- 디데이 시트 ----------
let ddDraft = null;
function ddSheetHTML() {
  const x = ddDraft;
  const info = x.date ? ddayInfo(x.date, x.style) : null;
  return `<div class="m-ddsheet">
    <h3>${x.id ? '디데이 고치기' : '디데이 추가'}</h3>
    <input id="ddTitle" class="m-input" placeholder="이름 (예: 시험, 여행, 생일)" value="${esc(x.title)}" autocomplete="off" enterkeyhint="done">
    <label class="m-dp-row">${icon('calendar')}<span>날짜</span><span class="flex1"></span><input type="date" id="ddDate" value="${x.date}"></label>
    <div class="m-dp-row m-dd-style">${icon('dday')}<span>지난 날</span><span class="flex1"></span><div class="m-seg">${DDAY_STYLES.map((o) => `<button class="${x.style === o.v ? 'on' : ''}" data-a="dd-style" data-v="${o.v}">${o.label}</button>`).join('')}</div></div>
    <div class="m-swatches"><button class="m-sw list ${x.color ? '' : 'on'}" style="--c:${esc(ddColor(null))}" data-a="dd-color" data-v="">기본</button>${PRESET_COLORS.map((c) => `<button class="m-sw ${x.color === c ? 'on' : ''}" style="--c:${c}" data-a="dd-color" data-v="${c}"></button>`).join('')}</div>
    ${info ? `<div class="m-dd-prev" style="--c:${esc(x.color || ddColor(null))}"><b>${info.label}</b><span>${info.sub}</span></div>` : ''}
    <div class="m-dp-foot">${x.id ? `<button class="m-btn danger" data-a="dd-delete">${icon('trash')}삭제</button>` : '<button class="m-btn" data-a="dd-cancel">취소</button>'}<button class="m-btn primary" data-a="dd-save">${x.id ? '저장' : '추가'}</button></div>
  </div>`;
}
function openDdaySheet(x) {
  if (!canEdit()) return;
  ddDraft = x ? { id: x.id, title: x.title, date: x.date, color: x.color || null, style: x.style === 'plus' ? 'plus' : 'nth' } : { id: null, title: '', date: addDays(todayStr(), 30), color: null, style: 'plus' };
  openSheet(ddSheetHTML(), { cls: 'ddsheet', onMount: (el) => { if (!x) setTimeout(() => $('#ddTitle', el).focus(), 60); } });
}
function refreshDdSheet() {
  const sh = topSheet();
  if (!sh || !sh.el.classList.contains('ddsheet')) return;
  ddDraft.title = $('#ddTitle').value;
  rerenderSheet(sh, ddSheetHTML());
}

// =====================================================================
// 이벤트
// =====================================================================
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  const a = el.dataset.a;
  const id = el.dataset.id;
  switch (a) {
    case 'tab':
      if (state.tab === el.dataset.k && el.closest('.m-tabs')) { state.listView = null; $('#view').scrollTo({ top: 0, behavior: 'smooth' }); }
      state.tab = el.dataset.k;
      state.calPanel = false;
      if (state.tab !== 'lists') state.listView = null;
      render();
      break;
    case 'fab':
      if (state.tab === 'work') MWork.add();
      else if (state.tab === 'notes') MNotes.add();
      else if (state.tab === 'dday') openDdaySheet(null);
      else if (state.tab === 'calendar') openTaskSheet('add', { date: state.calSel });
      else if (state.tab === 'lists' && state.listView && state.listView.startsWith('list:')) openTaskSheet('add', { listId: state.listView.slice(5) });
      else if (state.tab === 'lists' && state.listView === 'next7') openTaskSheet('add', { date: todayStr() });
      else if (state.tab === 'lists') openTaskSheet('add', {});
      else openTaskSheet('add', { date: todayStr() });
      break;
    case 'toggle': e.stopPropagation(); toggleDone(id); break;
    case 'ph-open': openPhotos(el.dataset.d, id); break;
    case 'ph-add': { const d = el.dataset.d; if (photoReady()) Photos.pickFiles((files) => addPhotos(d, files)); break; }
    case 'open-task': openTaskSheet('edit', { id }); break;
    case 'sec': {
      const k = el.dataset.k;
      const def = el.dataset.def === '1';
      const open = state.showDone[k] === undefined ? !def : state.showDone[k];
      state.showDone[k] = !open;
      render();
      break;
    }
    // 캘린더
    case 'cal-day':
      // 가로 태블릿: 날짜를 누르면 오른쪽에 그날 칸이 열려요 (같은 날을 다시 누르면 닫혀요)
      if (BIG_CAL.matches) {
        if (state.calPanel && state.calSel === el.dataset.d) state.calPanel = false;
        else { calPanelIn = !state.calPanel; state.calPanel = true; }
      }
      state.calSel = el.dataset.d;
      if (state.calSel.slice(0, 7) !== state.calMonth) state.calMonth = state.calSel.slice(0, 7);
      render();
      break;
    case 'cal-panel-x': state.calPanel = false; render(); break;
    case 'cal-move': state.calPanel = false; moveMonth(Number(el.dataset.dir)); break;
    case 'cal-today': state.calPanel = false; state.calMonth = todayStr().slice(0, 7); state.calSel = todayStr(); render(); break;
    // 목록
    case 'list-open': state.listView = el.dataset.k; render(); $('#view').scrollTop = 0; break;
    case 'list-back': state.listView = null; render(); break;
    case 'list-add': {
      if (!canEdit()) break;
      askPrompt('새 목록 이름', '', { okText: '만들기' }).then((v) => {
        const name = String(v || '').trim();
        if (!name) return;
        state.data.lists.push({ id: uid(), name, color: PRESET_COLORS[state.data.lists.length % PRESET_COLORS.length] });
        commit();
      });
      break;
    }
    // 디데이
    case 'dd-open': openDdaySheet(state.data.ddays.find((x) => x.id === id)); break;
    case 'dd-done': { // 디데이 완료 체크 (D-DAY 가 되면 저절로 체크돼요)
      if (!canEdit()) break;
      const x = state.data.ddays.find((y) => y.id === id);
      if (x) { ddayToggleDone(x); commit(); }
      break;
    }
    case 'dd-note-new': MNotes.add(); break;
    case 'dd-color': ddDraft.color = el.dataset.v || null; refreshDdSheet(); break;
    case 'dd-style': ddDraft.style = el.dataset.v; ddDraft.date = $('#ddDate').value || ddDraft.date; refreshDdSheet(); break;
    case 'dd-cancel': closeSheet(); break;
    case 'dd-save': {
      const title = $('#ddTitle').value.trim();
      const date = $('#ddDate').value;
      if (!title) { toast('이름을 적어 주세요'); $('#ddTitle').focus(); break; }
      if (!date) { toast('날짜를 골라 주세요'); break; }
      if (ddDraft.id) Object.assign(state.data.ddays.find((x) => x.id === ddDraft.id) || {}, { title, date, color: ddDraft.color, style: ddDraft.style });
      else state.data.ddays.push({ id: uid(), title, date, color: ddDraft.color, style: ddDraft.style, pinned: false });
      closeSheet({ silent: true });
      commit();
      toast(`"${title}" ${ddayInfo(date, ddDraft.style).label}`);
      break;
    }
    case 'dd-delete': {
      const x = state.data.ddays.find((y) => y.id === ddDraft.id);
      closeSheet({ silent: true });
      if (x) withUndo(`"${x.title}" 디데이를 지웠어요`, () => { state.data.ddays = state.data.ddays.filter((y) => y !== x); });
      break;
    }
    // 설정
    case 'set': {
      const k = el.dataset.k;
      let v = el.dataset.v;
      if (k === 'weekStart') v = Number(v);
      if (k === 'showHolidays') v = v === 'true';
      S()[k] = v;
      applyTheme();
      commit();
      break;
    }
    case 'resync': if (Cloud.isActive()) { Cloud.resync(); toast('서버와 다시 맞추는 중이에요'); } else startCloud(); break;
    case 'logout':
      askConfirm('로그아웃할까요?\n이 폰에 저장된 일정 사본도 지워져요.', { okText: '로그아웃', danger: true }).then((ok) => {
        if (!ok) return;
        Cloud.signOut().then(() => { try { localStorage.removeItem(CACHE_KEY); } catch (_) { /* 무시 */ } state.data = null; widgetSignedOut(); loginScreen(); });
      });
      break;
    case 'go-login': location.href = location.pathname; break;
    case 'apk-update': installApk(); break;
    case 'lock-open': openLockSheet(); break;
    case 'lock-bg': lockPickBg(); break;
    case 'lock-perm': lockAskPerm(); break;
    case 'upd-perm': updAskPerm(); break;
    case 'lock-set': {
      let v;
      try { v = JSON.parse(el.dataset.v); } catch (_) { break; }
      const k = el.dataset.k;
      if (!(k in LOCK_DEF)) break;
      if (k === 'on' && v && lockAuto && !lockCanRead) { lockAskPerm(); break; } // 배경화면 읽기 권한부터
      if (k === 'on' && v && !lockHasBg) { lockPickBg(); break; } // (예전 앱 · 배경화면을 못 읽을 때) 사진부터 골라요
      lockCfg[k] = v;
      lockRerender();
      lockSave({ force: k === 'on' });
      break;
    }
    case 'apk-hint-close': try { localStorage.setItem('haru-apk-hint-closed', '1'); } catch (_) { /* 무시 */ } render(); break;
    case 'hard-reload': hardReload(); break;
    // 캘린더 연동
    case 'cs-connect': CalSync.connect((u) => { if (ANDROID_APP) location.href = u; else window.open(u, '_blank'); }, 'inbox').catch((err) => toast(err.message)); break;
    case 'cs-cancel': CalSync.cancelWait(); break;
    case 'cs-sync': CalSync.syncNow(); break;
    case 'cs-disconnect': askConfirm('구글 캘린더 연결을 끊을까요?\n이미 가져온 일정은 그대로 남아요.', { okText: '연결 끊기', danger: true }).then((ok) => { if (ok) CalSync.disconnect(); }); break;
    case 'bk-key': case 'bk-save': case 'bk-load': case 'bk-drive-connect': case 'bk-drive-check': case 'bk-drive-up':
    case 'bk-drive-restore': case 'bk-drive-del': case 'bk-drive-off': case 'bk-auto':
      bkAction(a, el); break;
    case 'dc-enable': DevCal.enable().then((ok) => { if (ok) toast('폰 캘린더와 연동했어요'); }).catch((err) => toast(err.message)); break;
    case 'dc-disable': DevCal.disable(); toast('폰 캘린더 연동을 껐어요'); break;
    case 'dc-sync': DevCal.sync(); break;
    // 시트
    case 'sheet-close': closeSheet(); break;
    case 'pick': if (pickHandler) pickHandler(Number(el.dataset.i)); break;
    case 'ts-save': { const ok = saveNewTask(taskSheet); if (ok) { closeSheet({ silent: true }); taskSheet = null; } else $('#tsTitle').focus(); break; }
    case 'ts-date': openDateSheet(); break;
    case 'ts-prio':
      openPickSheet('우선순위', PRIORITY.map((p) => ({ v: p.v, on: taskSheet.d.priority === p.v, html: `<span class="m-flag p${p.v}">${icon('flag')}</span><span>${p.v ? `${p.label} 우선순위` : '우선순위 없음'}</span>` })), (it) => { taskSheet.d.priority = it.v; applyEdit(); refreshTaskSheet(); });
      break;
    case 'ts-colors': taskSheet.colorsOpen = !taskSheet.colorsOpen; refreshTaskSheet(); break;
    case 'ts-color': taskSheet.color = el.dataset.v || null; applyEdit(); refreshTaskSheet(); break;
    case 'ts-done': {
      const tid = taskSheet.id;
      toggleDone(tid);
      const t = taskById(tid);
      if (t) Object.assign(taskSheet.d, { date: t.dueDate, endDate: t.endDate, time: t.dueTime, endTime: t.endTime || null });
      refreshTaskSheet();
      break;
    }
    case 'att-add': if (taskSheet) mAttPick(taskSheet.mode === 'edit' ? taskSheet.id : null); break;
    case 'att-draft-x': if (taskSheet && taskSheet.files) { taskSheet.files.splice(Number(el.dataset.i), 1); mAttRefresh(); } break;
    case 'att-open': mAttOpen(el.dataset.att); break;
    case 'att-del': mAttRemove(el.dataset.att); break;
    case 'att-cancel': Attach.cancel(el.dataset.job); break;
    case 'att-retry': Attach.retry(el.dataset.job); break;
    case 'qc-toggle': {
      const items = mQcItems();
      const s = items && items.find((x) => x.id === el.dataset.sub);
      if (s) { s.done = !s.done; mQcRender(); mQcChanged(); }
      break;
    }
    case 'qc-del': mQcRemove(el.dataset.sub); break;
    case 'ts-scope': { // 고칠 범위: 이 날만 / 반복 묶음 모두
      const t0 = taskById(taskSheet && taskSheet.id);
      if (!t0) break;
      save(); // 지금까지 고친 건 지금 범위대로 먼저 저장
      seriesEdit = el.dataset.all === '1' ? { id: t0.id, snap: seriesSnap(t0) } : null;
      refreshTaskSheet();
      if (seriesEdit) toast(`이제부터 고치는 건 반복 ${seriesOf(t0).length}개에 모두 들어가요`);
      break;
    }
    case 'ts-delete': { const tid = taskSheet.id; closeSheet({ silent: true }); taskSheet = null; deleteTask(tid); break; }
    case 'ts-delete-series': {
      const t0 = taskById(taskSheet.id);
      const list = seriesOf(t0);
      if (!t0 || list.length < 2 || !canEdit()) break;
      askConfirm(`${seriesName(t0)} 일정 ${list.length}개를 모두 지울까요?`, { okText: '모두 지우기', danger: true }).then((ok) => {
        if (!ok) return;
        closeSheet({ silent: true });
        taskSheet = null;
        const ids = new Set(list.map((x) => x.id));
        withUndo(`"${t0.title}" 반복 일정 ${list.length}개를 지웠어요`, () => { state.data.tasks = state.data.tasks.filter((x) => !ids.has(x.id)); });
      });
      break;
    }
    // 날짜 시트
    case 'dp-quick': {
      const t = todayStr();
      const k = el.dataset.k;
      const x = dateDraft;
      x.endDate = null;
      if (k === 'today') x.date = t; else if (k === 'tomorrow') x.date = addDays(t, 1); else if (k === 'week') x.date = addDays(t, 7); else x.date = null;
      applyDate(x);
      break;
    }
    case 'dp-month': {
      const dir = Number(el.dataset.dir);
      if (!dir) dpMonth = todayStr().slice(0, 7);
      else { const [y, m] = dpMonth.split('-').map(Number); const n = new Date(y, m - 1 + dir, 1); dpMonth = `${n.getFullYear()}-${pad(n.getMonth() + 1)}`; }
      refreshDateSheet();
      break;
    }
    case 'dp-pick': {
      const d = el.dataset.d;
      const x = dateDraft;
      if (x.rangeMode && x.date && !x.endDate && d > x.date) x.endDate = d;
      else { x.date = d; x.endDate = null; }
      if (d.slice(0, 7) !== dpMonth) dpMonth = d.slice(0, 7);
      refreshDateSheet();
      break;
    }
    case 'dp-range': dateDraft.rangeMode = el.dataset.v === '1'; if (!dateDraft.rangeMode) dateDraft.endDate = null; if (dateDraft.rangeMode && !dateDraft.date) dateDraft.date = todayStr(); refreshDateSheet(); break;
    case 'dp-clear-time': dateDraft.time = null; dateDraft.endTime = null; refreshDateSheet(); break;
    case 'dp-clear-end': dateDraft.endTime = null; refreshDateSheet(); break;
    case 'dp-wr-day': {
      const dd = Number(el.dataset.d);
      const s = new Set(dateDraft.wdays || []);
      if (s.has(dd)) s.delete(dd); else s.add(dd);
      dateDraft.wdays = [...s];
      refreshDateSheet();
      break;
    }
    case 'dp-wr-weeks': if (dateDraft.date) { dateDraft.until = addDays(dateDraft.date, Number(el.dataset.n) * 7 - 1); refreshDateSheet(); } break;
    case 'dp-cancel': closeSheet({ silent: true }); break;
    case 'dp-ok': applyDate(dateDraft); break;
    default: break;
  }
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset && t.dataset.qc) { // 체크리스트 항목 글자 고치기
    const items = mQcItems();
    const s = items && items.find((x) => x.id === t.dataset.qc);
    if (s) { s.title = t.value; if (taskSheet.mode === 'edit') save(); }
    return;
  }
  if (t.id === 'tsTitle' || t.id === 'tsNotes') {
    autoGrow(t);
    if (taskSheet && taskSheet.mode === 'edit') {
      const task = taskById(taskSheet.id);
      if (task) { if (t.id === 'tsTitle') task.title = t.value.replace(/\n/g, ' '); else task.notes = t.value; save(); }
    }
  }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'mCsCal') { CalSync.setCalendar(t.value); return; }
  if (t.id === 'mCsList') { CalSync.setList(t.value); return; }
  if (t.id === 'mDcTarget') { DevCal.setTarget(t.value); return; }
  if (t.id === 'mDcList') { DevCal.setList(t.value); return; }
  if (t.id === 'mDcPast') { if (DevCal.setPast) DevCal.setPast(t.value); return; }
  if (t.dataset && t.dataset.dc === 'cal') { DevCal.setCals([...document.querySelectorAll('[data-dc="cal"]:checked')].map((x) => x.value)); return; }
  if (t.id === 'mDcPush') { DevCal.setPush(t.checked); return; }
  if (t.id === 'tsList' && taskSheet) { taskSheet.d.listId = t.value; applyEdit(); refreshTaskSheet(); return; }
  if (!dateDraft) return;
  if (t.id === 'dpTime') { const old = dateDraft.time; dateDraft.time = t.value || null; if (!dateDraft.time) dateDraft.endTime = null; else if (old && dateDraft.endTime) dateDraft.endTime = hmStr(clamp(hm(dateDraft.endTime) + hm(dateDraft.time) - hm(old), 0, 23 * 60 + 59)); refreshDateSheet(); }
  if (t.id === 'dpEnd') { dateDraft.endTime = t.value || null; if (dateDraft.endTime && hm(dateDraft.endTime) <= hm(dateDraft.time) && !dateDraft.endDate) { toast('끝나는 시각은 시작보다 뒤여야 해요'); dateDraft.endTime = null; } refreshDateSheet(); }
  if (t.id === 'dpRemind') dateDraft.remind = t.value === '' ? null : Number(t.value);
  if (t.id === 'dpRepeat') { dateDraft.repeat = t.value; refreshDateSheet(); }
  if (t.id === 'dpUntil' && t.value) { dateDraft.until = t.value < dateDraft.date ? dateDraft.date : t.value; refreshDateSheet(); }
});
// 한글 자판은 글자를 조합하는 중에 Enter 를 누르면 keydown 을 건너뛸 때가 있어서 keyup 에서도 한 번 더 봐요
document.addEventListener('keyup', (e) => {
  const qt = e.target;
  if (qt.id !== 'mQcNew' || e.key !== 'Enter' || !qt.value.trim()) return;
  const items = mQcItems();
  if (items) { items.push({ id: uid(), title: qt.value.trim(), done: false }); qt.value = ''; mQcRender(); mQcChanged(); }
});
document.addEventListener('keydown', (e) => {
  const qt = e.target;
  if (qt.id === 'mQcNew' || (qt.dataset && qt.dataset.qc)) { // 체크리스트: Enter = 추가 / 다음 칸, 빈 칸에서 지우기 = 빼기
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      if (qt.id === 'mQcNew') {
        const v = qt.value.trim();
        const items = mQcItems();
        if (v && items) { items.push({ id: uid(), title: v, done: false }); qt.value = ''; mQcRender(); mQcChanged(); }
        return;
      }
      const next = qt.closest('.m-qc-item').nextElementSibling;
      const inp = next ? next.querySelector('input') : $('#mQcNew');
      if (inp) inp.focus();
      return;
    }
    if (e.key === 'Backspace' && !qt.value && qt.dataset.qc) { e.preventDefault(); mQcRemove(qt.dataset.qc, true); return; }
  }
  if (e.key === 'Enter' && !e.isComposing && e.target.id === 'tsTitle') {
    e.preventDefault();
    if (taskSheet && taskSheet.mode === 'add') { if (saveNewTask(taskSheet)) { closeSheet({ silent: true }); taskSheet = null; } } else closeSheet();
  }
  if (e.key === 'Enter' && !e.isComposing && e.target.id === 'ddTitle') { e.preventDefault(); e.target.blur(); }
  if (e.key === 'Escape' && sheets.length) closeSheet({ discard: true });
  else if (e.key === 'Escape' && state.calPanel && state.tab === 'calendar') { state.calPanel = false; render(); }
});

// 캘린더: 옆으로 밀어서 달 넘기기
function moveMonth(dir) {
  const [y, m] = state.calMonth.split('-').map(Number);
  const n = new Date(y, m - 1 + dir, 1);
  state.calMonth = `${n.getFullYear()}-${pad(n.getMonth() + 1)}`;
  const t = todayStr();
  state.calSel = t.slice(0, 7) === state.calMonth ? t : `${state.calMonth}-01`;
  state.calPanel = false;
  render();
  const g = $('.m-cal-grid');
  if (g) { g.classList.add(dir > 0 ? 'from-r' : 'from-l'); }
}
let sw = null;
document.addEventListener('touchstart', (e) => { const c = e.target.closest('#mCal'); sw = c ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!sw) return;
  const dx = e.changedTouches[0].clientX - sw.x;
  const dy = e.changedTouches[0].clientY - sw.y;
  sw = null;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) moveMonth(dx < 0 ? 1 : -1);
});

// =====================================================================
// 로그인 화면
// =====================================================================
const authErr = (err) => {
  const m = String((err && (err.message || err.code)) || err);
  if (/invalid login|invalid_credentials/i.test(m)) return '이메일 또는 비밀번호가 맞지 않아요';
  if (/email not confirmed/i.test(m)) return '메일 인증을 먼저 해 주세요 (받은 메일의 링크 또는 6자리 코드)';
  if (/already registered|user_already_exists/i.test(m)) return '이미 가입된 이메일이에요. 로그인해 주세요';
  if (/password.*(6|short)|weak/i.test(m)) return '비밀번호는 6자 이상으로 해 주세요';
  if (/rate|too many|security purposes/i.test(m)) return '잠시 뒤에 다시 시도해 주세요 (메일은 시간당 보낼 수 있는 수가 정해져 있어요)';
  if (/token|otp|expired/i.test(m)) return '코드가 맞지 않거나 만료됐어요';
  if (/fetch|network|failed/i.test(m)) return '인터넷 연결을 확인해 주세요';
  return m;
};
function loginScreen({ mode = 'login', email = '', error = '', info = '' } = {}) {
  state.data = null;
  applyTheme();
  const titles = { login: '로그인', signup: '회원가입', verify: '메일 인증', forgot: '비밀번호 찾기', reset: '메일 확인', newpw: '새 비밀번호' };
  const body = {
    login: `<input id="auEmail" class="m-input" type="email" placeholder="이메일" value="${esc(email)}" autocomplete="username" inputmode="email">
      <input id="auPw" class="m-input" type="password" placeholder="비밀번호" autocomplete="current-password" enterkeyhint="go">
      <button class="m-btn primary big" data-au="login">로그인</button>
      <div class="m-au-links"><button data-au="to-signup">회원가입</button><button data-au="to-forgot">비밀번호를 잊었어요</button></div>`,
    signup: `<input id="auEmail" class="m-input" type="email" placeholder="이메일" value="${esc(email)}" autocomplete="username" inputmode="email">
      <input id="auPw" class="m-input" type="password" placeholder="비밀번호 (6자 이상)" autocomplete="new-password">
      <input id="auPw2" class="m-input" type="password" placeholder="비밀번호 확인" autocomplete="new-password" enterkeyhint="go">
      <button class="m-btn primary big" data-au="signup">가입하고 인증 메일 받기</button>
      <div class="m-au-links"><button data-au="to-login">이미 계정이 있어요</button></div>`,
    verify: `<p class="m-au-p"><b>${esc(email)}</b> 로 인증 메일을 보냈어요. 메일의 <b>링크</b>를 누르거나, 메일에 있는 <b>6자리 코드</b>를 넣어 주세요.</p>
      <input id="auCode" class="m-input code" inputmode="numeric" maxlength="8" placeholder="인증 코드" autocomplete="one-time-code">
      <button class="m-btn primary big" data-au="verify">확인</button>
      <div class="m-au-links"><button data-au="resend">메일 다시 보내기</button><button data-au="to-login">로그인으로</button></div>`,
    forgot: `<input id="auEmail" class="m-input" type="email" placeholder="가입한 이메일" value="${esc(email)}" inputmode="email">
      <button class="m-btn primary big" data-au="forgot">재설정 메일 보내기</button>
      <div class="m-au-links"><button data-au="to-login">로그인으로</button></div>`,
    reset: `<p class="m-au-p"><b>${esc(email)}</b> 로 비밀번호 재설정 메일을 보냈어요. 메일의 링크를 이 폰에서 누르거나, 6자리 코드를 넣어 주세요.</p>
      <input id="auCode" class="m-input code" inputmode="numeric" maxlength="8" placeholder="재설정 코드" autocomplete="one-time-code">
      <button class="m-btn primary big" data-au="reset-code">확인</button>
      <div class="m-au-links"><button data-au="to-login">로그인으로</button></div>`,
    newpw: `<input id="auPw" class="m-input" type="password" placeholder="새 비밀번호 (6자 이상)" autocomplete="new-password">
      <input id="auPw2" class="m-input" type="password" placeholder="새 비밀번호 확인" autocomplete="new-password">
      <button class="m-btn primary big" data-au="newpw">비밀번호 바꾸기</button>`,
  }[mode];
  $('#app').innerHTML = `<div class="m-auth">
    <div class="m-logo">${icon('check')}</div>
    <h1>HaruPlanner</h1>
    <p class="m-au-sub">${mode === 'login' ? '데스크톱과 같은 계정으로 로그인하면<br>일정이 실시간으로 맞춰져요' : titles[mode]}</p>
    ${error ? `<p class="m-au-err">${esc(error)}</p>` : ''}${info ? `<p class="m-au-info">${esc(info)}</p>` : ''}
    <div class="m-au-form" data-mode="${mode}" data-email="${esc(email)}">${body}</div>
    <a class="m-au-demo" href="?demo">로그인 없이 둘러보기</a>
  </div>`;
  const first = $('.m-au-form input');
  if (first && !email) setTimeout(() => first.focus(), 50);
}
async function authAction(kind, form) {
  const email = ($('#auEmail') && $('#auEmail').value.trim()) || form.dataset.email || '';
  const pw = $('#auPw') ? $('#auPw').value : '';
  const busy = form.querySelector('.m-btn.primary');
  if (busy) { busy.disabled = true; busy.textContent = '잠시만요…'; }
  try {
    if (kind === 'login') { await Cloud.signIn(email, pw); await startCloud(); return; }
    if (kind === 'signup') {
      if (pw !== $('#auPw2').value) throw new Error('비밀번호 두 개가 서로 달라요');
      const r = await Cloud.signUp(email, pw);
      if (r.needsConfirm) loginScreen({ mode: 'verify', email }); else await startCloud();
      return;
    }
    if (kind === 'verify') { await Cloud.verifyCode(email, $('#auCode').value, 'signup'); await startCloud(); return; }
    if (kind === 'resend') { await Cloud.resendSignup(email); loginScreen({ mode: 'verify', email, info: '메일을 다시 보냈어요' }); return; }
    if (kind === 'forgot') { await Cloud.sendReset(email); loginScreen({ mode: 'reset', email }); return; }
    if (kind === 'reset-code') { await Cloud.verifyCode(email, $('#auCode').value, 'recovery'); loginScreen({ mode: 'newpw', email }); return; }
    if (kind === 'newpw') {
      if (pw.length < 6) throw new Error('password too short');
      if (pw !== $('#auPw2').value) throw new Error('비밀번호 두 개가 서로 달라요');
      await Cloud.updatePassword(pw);
      toast('비밀번호를 바꿨어요');
      await startCloud();
    }
  } catch (err) {
    loginScreen({ mode: form.dataset.mode, email, error: authErr(err) });
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-au]');
  if (!b) return;
  const form = b.closest('.m-au-form');
  const k = b.dataset.au;
  const email = ($('#auEmail') && $('#auEmail').value.trim()) || (form && form.dataset.email) || '';
  if (k.startsWith('to-')) { loginScreen({ mode: k.slice(3), email }); return; }
  authAction(k, form);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing) return;
  const form = e.target.closest && e.target.closest('.m-au-form');
  if (!form) return;
  e.preventDefault();
  const btn = form.querySelector('.m-btn.primary');
  if (btn) btn.click();
});

// =====================================================================
// 시작
// =====================================================================
function loading(text = '일정을 불러오는 중…') {
  $('#app').innerHTML = `<div class="m-loading"><div class="m-logo pulse">${icon('check')}</div><p>${text}</p></div>`;
}
function onRemote() {
  try { Attach.rebase(); } catch (_) { /* 무시 */ } // 다른 기기에서 빠진 첨부파일은 이 폰이 지우지 않아요
  state.dataAt = Date.now(); // 서버와 맞춘 때 (폰 캘린더 연동이 오래된 데이터로 지우지 않게)
  render();
  if (typeof DevCal !== 'undefined') DevCal.schedule(2500); // 다른 기기에서 바꾼 것도 폰 캘린더로
  Photos.refreshViewer();
  saveCacheSoon();
  bkLiveSoon(); // 다른 기기에서 바꾼 것도 드라이브로
  if (taskSheet && taskSheet.mode === 'edit' && !taskById(taskSheet.id)) { closeSheet({ silent: true }); taskSheet = null; toast('다른 기기에서 이 할 일을 지웠어요'); }
  MNotes.remote(); // 열어 둔 포스트잇에도 PC 에서 고친 내용을 바로 넣어요
}
async function startCloud() {
  loading();
  let rows;
  try {
    rows = await Cloud.fetchAll();
  } catch (err) {
    const cached = loadCache();
    if (cached) {
      state.data = cached;
      state.offline = true;
      applyTheme();
      render();
      toast('인터넷에 연결되지 않아서 마지막으로 받은 일정을 보여줘요');
      return;
    }
    $('#app').innerHTML = `<div class="m-loading"><p>일정을 불러오지 못했어요<br><small>${esc(authErr(err))}</small></p><button class="m-btn primary" data-a="retry-boot">다시 시도</button></div>`;
    return;
  }
  state.offline = false;
  state.data = normalize(Cloud.buildData(rows, defaultData()));
  state.dataAt = Date.now();
  Cloud.start(rows, () => state.data, onRemote);
  applyTheme();
  render();
  saveCacheSoon();
  widgetInbox();
  setTimeout(showWhatsNew, 1200);
  if (typeof DevCal !== 'undefined') DevCal.start();
  if (typeof CalSync !== 'undefined') CalSync.refresh();
  diagReport({ startedAt: new Date().toISOString() });
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-a="retry-boot"]')) startCloud(); });
Cloud.onStatus(() => { if (state.data) { const s = $('.m-sync'); if (s) s.outerHTML = syncDot(); if (state.tab === 'settings') render(); } });

// 앱을 다시 볼 때(백그라운드 → 앞으로) 서버와 맞춰요. 폰은 백그라운드에서 실시간 연결이 끊기기 쉬워요.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || DEMO) return;
  if (state.offline) { startCloud(); return; }
  if (Cloud.isActive()) Cloud.resync();
  if (state.data) render(); // 날짜가 바뀌었을 수도 있어요
});
window.addEventListener('online', () => { if (state.offline) startCloud(); });
// 아이폰: 키보드를 닫은 뒤 화면이 위로 밀린 채 남으면 아래 탭 밑에 빈 띠가 생겨요 → 제자리로
if (/iP(hone|od|ad)/.test(navigator.userAgent)) {
  document.addEventListener('focusout', () => setTimeout(() => {
    const a = document.activeElement;
    if (!a || !(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) window.scrollTo(0, 0);
  }, 80));
}
// 안드로이드 앱: 키보드가 올라와도 앱 화면 크기가 줄지 않아서(앱이 키보드 높이를 화면에 알려주지 않아요)
// 아래에서 올라온 시트(할 일 추가 · 수정 등)가 키보드 밑에 깔려요 → 시트 안 입력 칸을 쓰는 동안은
// 시트를 화면 위쪽으로 올려서, 적는 글이 바로 보이게 해요. (화면이 실제로 줄어드는 폰이면 원래 자리 그대로)
if (/HaruPlannerAndroid\//.test(navigator.userAgent)) {
  const isField = (el) => !!(el && el.matches && el.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="date"]):not([type="time"]), textarea, [contenteditable="true"]'));
  let fullH = window.innerHeight; // 키보드 없을 때 화면 높이
  let resizes = false; // 이 폰에서 키보드가 올라오면 화면이 줄어드는지 (한 번 확인되면 위로 올리지 않아요)
  let offTimer = 0;
  window.addEventListener('resize', () => {
    if (!isField(document.activeElement)) fullH = Math.max(fullH, window.innerHeight);
    else if (window.innerHeight < fullH - 120) { resizes = true; $$('.m-sheet-wrap.kb-top').forEach((w) => w.classList.remove('kb-top')); }
  });
  document.addEventListener('focusin', (e) => {
    const t = e.target;
    const wrap = isField(t) && t.closest('.m-sheet-wrap');
    if (!wrap) return;
    clearTimeout(offTimer);
    if (!resizes) wrap.classList.add('kb-top');
    setTimeout(() => { if (document.activeElement === t) t.scrollIntoView({ block: 'nearest' }); }, 320);
  });
  document.addEventListener('focusout', () => {
    clearTimeout(offTimer);
    offTimer = setTimeout(() => { // 다른 입력 칸으로 옮겨 가는 중이면 그대로 둬요
      const a = document.activeElement;
      if (isField(a) && a.closest('.m-sheet-wrap')) return;
      $$('.m-sheet-wrap.kb-top').forEach((w) => w.classList.remove('kb-top'));
    }, 180);
  });
}
window.addEventListener('pagehide', () => { if (Cloud.isActive()) Cloud.flushNow(1500); });

function demoData() {
  const t = todayStr();
  const d = defaultData();
  const [personal, work] = [d.lists[1], d.lists[2]];
  d.tasks = [
    makeTask({ title: '일본어 스터디', dueDate: t, dueTime: '17:00', endTime: '20:00', listId: personal.id, priority: 3, notes: '세종청년센터' }),
    makeTask({ title: '운동 30분', dueDate: t, dueTime: '07:30', repeat: 'daily', listId: personal.id, priority: 1 }),
    makeTask({ title: '주간 보고서 작성', dueDate: addDays(t, 1), dueTime: '10:00', listId: work.id, priority: 2 }),
    makeTask({ title: '카드뉴스 제작', dueDate: addDays(t, -1), listId: work.id, color: '#ff9b73' }),
    makeTask({ title: '여행 준비', dueDate: addDays(t, 3), endDate: addDays(t, 5), listId: personal.id, color: '#7fb8ff' }),
    makeTask({ title: '장보기', dueDate: t, done: true, doneAt: Date.now() }),
    makeTask({ title: '책 읽기', listId: personal.id }),
  ];
  const ago = (min) => Date.now() - min * 60000;
  d.notes = [
    { id: uid(), text: '장 볼 것\n- 우유\n- 계란\n- 두부', color: '#fff3a3', createdAt: ago(300), updatedAt: ago(20) },
    { id: uid(), text: '이번 주 목표: 매일 30분 걷기', color: '#ffb340', tone: 'vivid', createdAt: ago(3000), updatedAt: ago(1500) },
    { id: uid(), text: '와이파이 비밀번호는 공유기 뒤에 있어요', color: '#d6e8ff', createdAt: ago(9000), updatedAt: ago(8000) },
  ];
  d.ddays = [{ id: uid(), title: 'JLPT N3', date: addDays(t, 21), color: null, pinned: true }, { id: uid(), title: '크리스마스', date: `${t.slice(0, 4)}-12-25` < t ? `${Number(t.slice(0, 4)) + 1}-12-25` : `${t.slice(0, 4)}-12-25`, color: '#ff6b81', pinned: false }];
  return d;
}

// ---------- 업데이트 알림 ----------
// 1) 웹 앱: 새로 올리면 서비스 워커가 새 파일을 받아 두고 → "새 버전이 있어요" 를 띄워요
// 2) 안드로이드 앱(APK): 앱 껍데기 버전이 낮으면 새 APK 를 받으라고 알려요
const ANDROID_APP = /HaruPlannerAndroid\/(\d+)\.(\d+)\.(\d+)/.exec(navigator.userAgent);
const isAndroid = /Android/i.test(navigator.userAgent);
function setupUpdates() {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const check = () => reg.update().catch(() => {});
    setInterval(check, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return; // 처음 설치할 땐 알리지 않아요
    autoReload();
  });
  checkApk();
  // 서버에 올라간 빌드 번호를 직접 봐요: 안드로이드 앱(갤럭시 폰 · 탭)은 화면을 서비스 워커 없이 받아서
  // 위의 controllerchange 가 오지 않아 예전 버전에 머물렀어요 → 켤 때 · 돌아올 때 · 10분마다 확인해요
  const onBack = () => { if (!document.hidden) { updOnBack(); checkApk(); checkWebVersion(); } };
  document.addEventListener('visibilitychange', onBack);
  document.addEventListener('resume', onBack); // 안드로이드 앱이 다시 앞으로 올 때
  window.addEventListener('focus', onBack);
  window.addEventListener('online', () => checkWebVersion(true));
  setInterval(() => checkWebVersion(), 10 * 60 * 1000);
  setTimeout(() => checkWebVersion(true), 4000);
}
// ---------- 웹 앱 새 버전 확인 (version.json) ----------
let verLastAt = 0;
let verBusy = false;
const UPD_KEY = 'haru-upd-try';
async function checkWebVersion(force) {
  if (DEMO || !APP_BUILD || verBusy || reloading) return;
  if (!force && Date.now() - verLastAt < 60 * 1000) return;
  verLastAt = Date.now();
  let live = null;
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (r.ok) live = await r.json();
  } catch (_) { return; }
  if (!live || !live.build) return;
  let tried = null;
  try { tried = JSON.parse(localStorage.getItem(UPD_KEY) || 'null'); } catch (_) { /* 무시 */ }
  if (live.build === APP_BUILD) { if (tried) try { localStorage.removeItem(UPD_KEY); } catch (_) { /* 무시 */ } return; }
  // 같은 빌드로 두 번 바꿔 봤는데도 안 되면 10분 쉬어요 (서버 쪽 파일이 아직 덜 퍼졌을 때 계속 새로고침하지 않게)
  const same = tried && tried.b === live.build && Date.now() - tried.at < 10 * 60 * 1000;
  if (same && tried.n >= 2) return;
  try { localStorage.setItem(UPD_KEY, JSON.stringify({ b: live.build, at: same ? tried.at : Date.now(), n: (same ? tried.n : 0) + 1 })); } catch (_) { /* 무시 */ }
  verBusy = true;
  // 서비스 워커가 새 파일을 다 받아 두면 그걸로, 못 받으면 저장본을 지우고 서버에서 바로 받아요
  const ready = await swReadyFor(live.cache, 20000);
  verBusy = false;
  autoReload(!ready);
}
// 새 빌드의 서비스 워커가 켜지고 그 저장본이 생겼는지 (최대 ms 기다려요)
async function swReadyFor(cacheName, ms) {
  try {
    if (!('serviceWorker' in navigator) || !cacheName) return false;
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return false;
    await Promise.race([reg.update().catch(() => {}), new Promise((r) => setTimeout(r, ms))]);
    const w = reg.installing || reg.waiting;
    if (w) {
      await new Promise((res) => {
        const t = setTimeout(res, ms);
        w.addEventListener('statechange', () => { if (w.state === 'activated' || w.state === 'redundant') { clearTimeout(t); res(); } });
      });
    }
    return !!reg.active && await caches.has(cacheName);
  } catch (_) { return false; }
}
let apkInfo = null;
let apkNotified = false;
async function checkApk() {
  if (!isAndroid) return;
  try {
    const r = await fetch(`app-version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    apkInfo = (await r.json()).android || null;
  } catch (_) { return; }
  if (!apkInfo || !ANDROID_APP) return;
  if (UPD_APK) await updRefresh();
  if (!apkNewer()) { updAskOnce(); return; } // 새 앱이 있으면 "업데이트" 알림에서 같이 물어봐요
  // 1.11.0~: 새 앱을 미리 받아 두면, 앱을 닫아 둔 동안 알아서 설치돼요
  if (UPD_APK && !updPreparing) {
    updPreparing = true;
    HaruWidget.updPrepare({ url: apkUrl(), versionCode: apkInfo.versionCode })
      .then((s) => { updSt = s; if (state.data) render(); })
      .catch(() => {})
      .finally(() => { updPreparing = false; });
  }
  if (apkNotified) return;
  apkNotified = true;
  if (UPD_APK && updSt && updSt.canAuto) { if (state.data) render(); return; } // 알아서 설치되니 알림은 안 띄워요
  toast(`업데이트가 있어요 (앱 ${apkInfo.version})`, { action: '업데이트하기', timeout: 30000, onAction: installApk });
  if (state.data) render(); // 오늘 화면 맨 위에 "새 앱 설치" 띠
}
// ---- 앱 자동 업데이트 (APK 1.11.0~) ----
let updSt = null; // { sdk, canInstall, canAuto, ready, blocked, err }
let updPreparing = false;
let updPermWait = false; // 설치 허용을 켜러 갔어요
let apkWantInstall = false; // 설치 허용을 켜고 돌아오면 바로 설치해요
const apkUrl = () => { const u = new URL(apkInfo.apk, location.href); u.searchParams.set('v', String(apkInfo.versionCode)); return u.href; };
async function updRefresh() {
  if (!UPD_APK) return null;
  try { updSt = await HaruWidget.updState(); } catch (_) { /* 무시 */ }
  return updSt;
}
// 처음 한 번: 설치 허용을 켜 두면 다음부터 새 앱이 알아서 설치돼요
function updAskOnce() {
  if (!UPD_APK || !updSt || updSt.sdk < 31 || updSt.canInstall) return;
  try { if (localStorage.getItem('haru-upd-asked')) return; localStorage.setItem('haru-upd-asked', '1'); } catch (_) { return; }
  toast('새 앱이 나오면 알아서 설치되게 할까요?', { action: '켜기', timeout: 20000, onAction: updAskPerm });
}
async function updAskPerm() {
  try {
    const r = await HaruWidget.updPerm();
    if (r && r.opened) { updPermWait = true; toast('"이 출처의 앱 설치 허용"을 켜고 돌아와 주세요', { timeout: 8000 }); } else { await updRefresh(); render(); }
  } catch (err) { toast(err.message || '설정 화면을 열지 못했어요'); }
}
// 설정 화면에서 돌아왔을 때
async function updOnBack() {
  if (!UPD_APK || (!updPermWait && !apkWantInstall)) return;
  const s = await updRefresh();
  if (!s || !s.canInstall) return;
  const wasPerm = updPermWait;
  updPermWait = false;
  if (apkWantInstall) { apkWantInstall = false; installApk(); return; }
  if (wasPerm) toast(s.canAuto ? '앱 자동 업데이트를 켰어요' : '설치를 허용했어요');
  if (apkNewer()) checkApk(); else render();
}
// 새 앱이 있으면 오늘 화면 맨 위에 계속 보여줘요 (알림은 놓치기 쉬워요)
function apkBanner() {
  // 안드로이드 폰에서 크롬 · 홈 화면 웹 앱으로 연 경우: 삼성 캘린더 · 홈 화면 위젯은 안드로이드 앱에서만 돼요
  if (!ANDROID_APP && isAndroid && !DEMO) {
    let closed = false;
    try { closed = localStorage.getItem('haru-apk-hint-closed') === '1'; } catch (_) { /* 무시 */ }
    if (closed) return '';
    return `<div class="m-apk"><span><b>하루플래너 안드로이드 앱</b><small>지금은 웹(브라우저)으로 열려 있어요. 삼성 캘린더 연동 · 홈 화면 위젯은 앱에서만 돼요</small></span><a class="m-apk-get" href="HaruPlanner.apk" download>앱 받기</a><button class="m-apk-x" data-a="apk-hint-close" aria-label="닫기">${icon('x')}</button></div>`;
  }
  if (!ANDROID_APP || !apkInfo || !apkNewer()) return '';
  const how = !UPD_APK ? '눌러서 받은 파일을 열면 설치돼요' : updSt && updSt.canAuto && !updSt.blocked ? '앱을 닫아 두면 알아서 설치돼요' : '눌러서 설치해요';
  return `<button class="m-apk" data-a="apk-update"><span><b>업데이트가 있어요 (앱 ${esc(apkInfo.version)})</b><small>지금 ${esc(ANDROID_APP.slice(1).join('.'))} · ${how}</small></span><i>업데이트하기</i></button>`;
}
const apkNewer = () => !!(apkInfo && ANDROID_APP && apkInfo.versionCode > Number(ANDROID_APP[1]) * 10000 + Number(ANDROID_APP[2]) * 100 + Number(ANDROID_APP[3]));
// 새 APK: 1.2.0 ~ 1.8.1 은 앱 안에서 받아 설치 화면을 띄우고, 1.8.2 부터는 브라우저로 받아요 (설치 권한을 빼서)
async function installApk() {
  if (!apkInfo) return;
  // 1.11.0~: 앱이 직접 받아서 설치해요 (설치 허용이 꺼져 있으면 먼저 켜러 가요)
  if (UPD_APK) {
    try {
      toast('새 앱을 받는 중이에요…', { timeout: 6000 });
      const r = await HaruWidget.updInstall({ url: apkUrl(), versionCode: apkInfo.versionCode });
      if (r && r.needPermission) { apkWantInstall = true; toast('"이 출처의 앱 설치 허용"을 켜고 돌아오면 바로 설치돼요', { timeout: 8000 }); } else if (r && r.started) toast('설치하는 중이에요. 끝나면 앱이 닫히니 다시 열어 주세요', { timeout: 10000 });
      else toast('설치를 시작하지 못했어요. 다시 눌러 주세요');
    } catch (err) { toast(err.message || '새 앱을 받지 못했어요'); }
    return;
  }
  const url = new URL(apkInfo.apk, location.href).href;
  if (HaruWidget && HaruWidget.installApk) {
    try {
      const r = await HaruWidget.installApk({ url });
      if (r && r.opened) toast('브라우저에서 받은 HaruPlanner.apk 를 눌러 설치해 주세요', { timeout: 8000 });
      else if (r && r.needPermission) toast('"이 출처의 앱 설치 허용"을 켜고 돌아와서 다시 눌러 주세요', { timeout: 8000, action: '다시', onAction: installApk });
      else toast('새 앱을 받는 중이에요…', { timeout: 6000 });
      return;
    } catch (_) { /* 예전 앱이면 아래처럼 받아요 */ }
  }
  location.href = url;
}
// 최신 버전으로 다시 불러오기: 폰에 저장해 둔 화면 파일을 지우고 서버에서 새로 받아요 (일정은 클라우드에 있어서 그대로예요)
async function hardReload() {
  toast('최신 버전을 받는 중이에요…', { timeout: 4000 });
  try { if (!DEMO && Cloud.isActive()) await Cloud.flushNow(2000); } catch (_) { /* 무시 */ }
  await clearWebCache();
  location.replace(freshUrl());
}
async function clearWebCache() {
  try { const ks = await caches.keys(); await Promise.all(ks.filter((k) => k.startsWith('haru-mobile-')).map((k) => caches.delete(k))); } catch (_) { /* 무시 */ }
  try { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map((r) => r.unregister())); } catch (_) { /* 무시 */ }
}
// 주소 끝에 새 꼬리표(?r=…)를 붙여요 → 중간 서버(GitHub Pages 10분 캐시)에 남은 예전 화면을 건너뛰어요
function freshUrl() {
  const q = new URLSearchParams(location.search);
  q.set('r', Date.now().toString(36));
  return `${location.pathname}?${q}`;
}
// 웹 앱 새 버전: 버튼 없이 바꿔요. 화면을 안 보고 있으면 바로, 보고 있으면 시트 · 입력이 끝난 뒤에 새로고침해요.
// hard: 폰에 저장해 둔 화면 파일까지 지우고 받아요 (서비스 워커가 새 파일을 못 받아 뒀을 때)
let reloading = false;
function autoReload(hard) {
  if (reloading) return;
  reloading = true;
  const go = async () => {
    try { if (!DEMO && Cloud.isActive()) await Cloud.flushNow(1500); } catch (_) { /* 무시 */ }
    if (hard) await clearWebCache();
    location.replace(freshUrl());
  };
  if (document.hidden) { go(); return; }
  // "업데이트가 있어요" 안내 + 바로 하기 버튼. 안 눌러도 몇 초 뒤 알아서 바뀌어요 (앱이 잠깐 꺼졌다 켜지듯 새로 열려요)
  let done = false;
  const now = () => { if (done) return; done = true; go(); };
  toast('새 업데이트가 있어요. 잠시 뒤 알아서 바뀌어요', { action: '업데이트하기', onAction: now, timeout: 6000 });
  const typing = () => { const a = document.activeElement; return !!(a && a.matches && a.matches('input, textarea') && String(a.value || '').length); };
  const tryGo = () => { if (done) return; if (topSheet() || typing()) { setTimeout(tryGo, 2000); return; } now(); };
  setTimeout(tryGo, 6000);
}
// ---------- 개발자 모드 (서버가 관리자 계정이라고 확인해 줄 때만) ----------
let devHooked = false;
function devSlotHTML() {
  if (DEMO || typeof DevMode === 'undefined') return '';
  if (!devHooked) {
    devHooked = true;
    DevMode.onChange(() => {
      const s = document.getElementById('mDevSlot');
      if (s && state.tab === 'settings') s.innerHTML = DevMode.html('m');
      const c = document.getElementById('mChangelog'); // 개발자 계정이면 "개발자만 업데이트" 버전도 보여요
      if (c && state.tab === 'settings') c.outerHTML = changelogCardHTML();
    });
  }
  setTimeout(() => DevMode.load(), 0);
  return `<div id="mDevSlot">${DevMode.html('m')}</div>`;
}

// ---------- 캘린더 연동 카드 (설정) ----------
let calHooked = false;
function calCardsHTML() {
  if (DEMO) return '';
  if (!calHooked) {
    calHooked = true;
    const re = () => { if (state.tab === 'settings') { const a = document.getElementById('mCalCards'); if (a) a.outerHTML = calCardsHTML(); } };
    if (typeof CalSync !== 'undefined') CalSync.onStatus(re);
    if (typeof DevCal !== 'undefined') DevCal.onStatus(re);
  }
  const lists = state.data.lists;
  const opts = (cur) => lists.map((l) => `<option value="${l.id}" ${l.id === cur ? 'selected' : ''}>${esc(l.name)}</option>`).join('');
  const time = (ms) => { const d = new Date(ms); return `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${pad(d.getMinutes())}`; };
  // 구글 (서버 동기화)
  const c = CalSync.status();
  let g;
  if (c.notReady) g = '<p class="m-muted">서버 준비가 아직 안 됐어요.</p>';
  else if (!c.link) {
    g = `<button class="m-btn primary" data-a="cs-connect" ${c.waiting ? 'disabled' : ''}>${c.waiting ? '구글 화면에서 "허용"을 기다리는 중…' : '구글 캘린더 연동하기'}</button>
      ${c.waiting ? '<button class="m-btn" data-a="cs-cancel">취소</button>' : ''}
      <p class="m-muted">구글 화면이 열리면 계정을 고르고 <b>허용</b>만 누르면 끝이에요. 다 되면 이 앱으로 돌아와 주세요.</p>`;
  } else {
    const L = c.link;
    const cals = c.calendars || [{ id: L.calendar_id, name: L.calendar_id === 'primary' ? (L.email || '기본 캘린더') : L.calendar_id }];
    g = `<p class="m-muted">연결됨: <b>${esc(L.email || '구글 계정')}</b></p>
      <div class="m-set"><span>구글 캘린더</span><select id="mCsCal" class="m-select">${cals.map((x) => `<option value="${esc(x.id)}" ${x.id === L.calendar_id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
      <div class="m-set"><span>가져온 일정 목록</span><select id="mCsList" class="m-select">${opts(L.list_id)}</select></div>
      <p class="m-muted">${c.busy ? '동기화 중…' : L.last_sync ? `마지막 동기화 ${time(new Date(L.last_sync).getTime())} · 30초마다 자동` : '첫 동기화를 준비하는 중…'}</p>
      ${L.last_error ? `<p class="m-err">${esc(L.last_error)}</p>` : ''}
      <div class="m-row2"><button class="m-btn" data-a="cs-sync">지금 맞추기</button><button class="m-btn" data-a="cs-disconnect">연결 끊기</button></div>`;
  }
  // 삼성 · 폰 캘린더 (안드로이드 앱)
  let s = '';
  if (!ANDROID_APP && isAndroid) { // 크롬 · 삼성 인터넷 · 홈 화면 웹 앱으로 연 경우: 폰 캘린더는 안드로이드 앱에서만 열 수 있어요
    s = `<p class="m-muted">삼성 캘린더 연동은 <b>하루플래너 안드로이드 앱</b>에서 할 수 있어요. 지금은 웹(브라우저)으로 열려 있어서 폰 캘린더에 접근할 수 없어요.</p>
      <a class="m-btn primary" href="HaruPlanner.apk" download>안드로이드 앱 받기</a>
      <p class="m-muted small">설치한 뒤 그 앱에서 로그인 → 설정 → "삼성 캘린더 연동하기" → 허용. 처음 설치할 때 "출처를 알 수 없는 앱 허용"을 물어보면 허용해 주세요.</p>`;
  } else if (ANDROID_APP) {
    if (typeof DevCal === 'undefined' || !DevCal.available) s = '<p class="m-muted">안드로이드 앱을 새 버전(1.3.0 이상)으로 업데이트하면 삼성 캘린더와 연동할 수 있어요.</p>';
    else {
      const d = DevCal.status();
      const cfg = DevCal.config();
      if (!cfg.on || !d.granted) {
        s = `<button class="m-btn primary" data-a="dc-enable">삼성 캘린더 연동하기</button>
          <p class="m-muted">누르면 "캘린더 허용"을 물어봐요. <b>허용</b>만 누르면 끝이에요.</p>`;
      } else {
        const sg = typeof DevCal.serverGoogle === 'function' ? DevCal.serverGoogle() : false; // 버전이 섞여도 멈추지 않게
        const cals = (d.calendars || []).filter((x) => !(x.google && sg) && x.visible !== false);
        const writable = cals.filter((x) => x.writable && !x.holiday);
        const tag = (x) => `${x.google ? '<i class="m-cal-tag">구글</i>' : ''}${x.holiday ? '<i class="m-cal-tag">공휴일·기념일</i>' : !x.writable ? '<i class="m-cal-tag">읽기 전용</i>' : ''}`;
        const c = d.counts;
        s = `<p class="m-muted">맞출 폰 캘린더</p>
          <div class="m-checks">${cals.map((x) => `<label><input type="checkbox" data-dc="cal" value="${esc(x.id)}" ${(cfg.calIds || []).includes(x.id) ? 'checked' : ''}><span class="m-dot" style="background:${esc(x.color || '#999')}"></span><span class="m-cal-name">${esc(x.name || x.account || '캘린더')}</span>${tag(x)}</label>`).join('') || '<span class="m-muted">폰에 캘린더가 없어요</span>'}</div>
          <p class="m-muted small">공휴일은 하루플래너가 따로 보여줘서 기본으로 빼 뒀어요.</p>
          <div class="m-set"><span>할 일을 넣을 캘린더</span><select id="mDcTarget" class="m-select">${writable.length ? '' : '<option value="">(쓸 수 있는 캘린더 없음)</option>'}${writable.map((x) => `<option value="${esc(x.id)}" ${x.id === cfg.target ? 'selected' : ''}>${esc(x.name || x.account)}${x.google ? ' (구글)' : ''}</option>`).join('')}</select></div>
          ${c ? `<p class="m-dc-count">폰 캘린더와 연결된 일정 <b>${c.linked}</b>개<br><span>앱을 연 뒤로 폰에서 가져온 것 ${c.pulledTotal}개 · 폰으로 보낸 것 ${c.pushedTotal}개${c.repeats ? ` · 반복 일정 ${c.repeats}개 (회차 ${c.repeatLinked}개)` : ''}${c.skippedRepeat ? ` · 반복 일정 ${c.skippedRepeat}개는 새 앱(1.7.0)부터 가져와요` : ''}</span></p>` : ''}
          ${d.tasks ? `<p class="m-dc-count">${d.tasks.supported ? `삼성 캘린더 <b>할 일</b>도 가져와요 · 연결된 할 일 <b>${d.tasks.linked}</b>개` : d.tasks.why === 'old-app' ? '삼성 캘린더 <b>할 일</b>을 가져오려면 새 앱(1.5.0)으로 업데이트해 주세요' : `이 폰에서는 삼성 캘린더 <b>할 일</b>을 읽을 수 없어요${d.tasks.why ? ` <span>(${esc(String(d.tasks.why).slice(0, 80))})</span>` : ''}`}</p>` : ''}
          <div class="m-set"><span>가져올 기간</span><select id="mDcPast" class="m-select">${[['all', '전체'], ['365', '최근 1년'], ['30', '최근 30일']].map(([v, l]) => `<option value="${v}" ${String(cfg.past || 'all') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="m-set"><span>가져온 일정 목록</span><select id="mDcList" class="m-select">${opts(cfg.listId || 'inbox')}</select></div>
          <label class="m-set"><span>하루플래너 할 일을 폰 캘린더로 보내기</span><input type="checkbox" id="mDcPush" ${cfg.push !== false ? 'checked' : ''}></label>
          <p class="m-muted">${d.busy ? '맞추는 중…' : d.lastAt ? `마지막 ${time(d.lastAt)} · 앱이 켜져 있는 동안 바로바로 맞춰요` : ''}</p>
          ${d.error || d.warn ? `<p class="m-err">${esc(d.error || d.warn)}</p>` : ''}
          <div class="m-row2"><button class="m-btn" data-a="dc-sync">지금 맞추기</button><button class="m-btn" data-a="dc-disable">끄기</button></div>`;
      }
    }
  }
  return `<div id="mCalCards"><div class="m-card m-pad m-cal"><b class="m-clog-h">구글 캘린더</b>${g}
      <p class="m-muted small">서버에서 돌아가서 폰 · PC 가 꺼져 있어도 1분 안에 맞춰져요.</p></div>
    ${s ? `<div class="m-card m-pad m-cal"><b class="m-clog-h">삼성 캘린더 · 폰 캘린더</b>${s}
      <p class="m-muted small">${typeof DevCal !== 'undefined' && DevCal.available && typeof DevCal.serverGoogle === 'function' && DevCal.serverGoogle() ? '구글 계정 캘린더는 위 "구글 캘린더" 연동이 맡아요 (두 번 생기지 않게 여기서는 빼요).' : '구글 서버 연동을 켜기 전까지는 폰에 있는 구글 계정 캘린더도 여기서 맞춰요.'}</p></div>` : ''}</div>`;
}
// ---------- 백업 · 원본 사진 카드 (하루플래너 비밀번호로 암호화: 이 기기에 파일로 · 구글 드라이브 숨김 폴더로) ----------
const bk = { drive: null, files: null, busy: '', error: '', waiting: false, loaded: false, keyAsked: false };
const BK_KIND_NAMES = { tasks: '할 일', lists: '목록', ddays: '디데이', notes: '포스트잇', photos: '사진', sessions: '타이머 기록', jobs: '근무지', shifts: '근무' };
const bkSummary = (c) => Object.entries(BK_KIND_NAMES).filter(([k]) => c[k]).map(([k, n]) => `${n} ${c[k]}개`).join(' · ') || '새로 넣을 항목 없음';
const bkCanSave = !ANDROID_APP; // 안드로이드 앱(웹뷰)은 파일 내려받기를 못 해요 → 드라이브로
function bkRefresh() { const p = document.getElementById('mBackup'); if (p && state.tab === 'settings') p.outerHTML = backupCardHTML(); }
async function bkLoad() {
  if (DEMO || typeof HaruBackup === 'undefined' || !Cloud.isActive()) return;
  try {
    bk.drive = await HaruBackup.driveStatus();
    bk.files = bk.drive.connected ? (await HaruBackup.driveList()).files : null;
    if (bk.files) HaruBackup.setLiveFiles(bk.files);
    bk.error = '';
    if (bk.drive.connected) { bk.waiting = false; bkMoveRun(); }
  } catch (e) { bk.drive = { connected: false, notReady: /서버 준비/.test(e.message) }; bk.error = bk.drive.notReady ? '' : e.message; }
  bk.loaded = true;
  bkRefresh();
}
async function bkBusy(label, fn) {
  bk.busy = label; bk.error = ''; bkRefresh();
  try { return await fn(); } catch (e) { bk.error = e.message; toast(e.message); return null; } finally { bk.busy = ''; bkRefresh(); }
}
// 하루플래너 열쇠: 이 기기에 없으면 하루플래너 비밀번호로 한 번 열어요 (로그인할 때 자동으로 열려서 보통은 안 물어봐요)
async function bkEnsureKey(title) {
  if (HaruBackup.keyReady()) return true;
  let exists = true;
  try { exists = await HaruBackup.keyExists(); } catch (e) { toast(e.message); return false; }
  const pw = await askPrompt(title || '하루플래너 비밀번호를 넣어 주세요', '', { password: true, placeholder: '하루플래너에 로그인할 때 쓰는 비밀번호' });
  if (pw == null) return false;
  if (!exists) {
    const again = await askPrompt('한 번 더 입력해 주세요', '', { password: true, placeholder: '같은 비밀번호' });
    if (again == null) return false;
    if (again !== pw) { await showAlert('두 비밀번호가 달라요. 다시 해 주세요.'); return false; }
  }
  try { await HaruBackup.keyUnlock(pw); } catch (e) {
    if (e.code === 'bad-password') { await showAlert('비밀번호가 맞지 않아요.\n최근에 하루플래너 비밀번호를 바꿨다면 바꾸기 전 비밀번호로 한 번 해 보세요.'); return false; }
    toast(e.message);
    return false;
  }
  toast('열었어요. 이제 이 기기에서 원본 사진과 드라이브 백업을 쓸 수 있어요.');
  bkRefresh();
  bkMoveRun();
  bkLiveSoon(true);
  Photos.refreshViewer();
  return true;
}
async function bkRestore(text) {
  if (!text) return;
  const head = HaruBackup.peek(text);
  let snap;
  let usedPw = '';
  try { snap = await HaruBackup.unlock(text); } catch (e) {
    if (e.code !== 'need-password') throw e;
    const pw = await askPrompt(`${new Date(head.at).toLocaleString('ko-KR')} 백업의 비밀번호`, '', { password: true, placeholder: head.wrap ? '이 백업을 만들 때의 하루플래너 비밀번호' : '백업할 때 정한 비밀번호' });
    if (pw == null) return;
    snap = await HaruBackup.unlock(text, pw);
    usedPw = pw;
  }
  const add = HaruBackup.merge(state.data, snap, { dry: true });
  if (!Object.values(add).some(Boolean)) { await showAlert('지금 데이터에 이미 다 있어요. 새로 넣을 항목이 없어요.'); return; }
  if (!(await askConfirm(`지금 없는 항목만 다시 넣어요 (지금 있는 건 바꾸거나 지우지 않아요).\n\n${bkSummary(add)}`, { okText: '되살리기' }))) return;
  const havePh = new Set((state.data.photos || []).map((p) => p.id));
  const newPhotos = (snap.data.photos || []).filter((p) => p && p.id && !havePh.has(p.id));
  HaruBackup.merge(state.data, snap);
  commit();
  let photoMsg = '';
  if (newPhotos.some((p) => p.path && !p.drive) && bk.drive && bk.drive.connected) {
    // Supabase 에 원본이 있던 사진은 드라이브 백업 사본에서 파일을 다시 넣어요 (드라이브 원본은 그대로 있어요)
    try {
      const r = await HaruBackup.restorePhotoFiles(newPhotos, [usedPw, HaruBackup.autoCfg().pw], (i, n) => { bk.busy = `사진 파일 되살리는 중… (${i}/${n})`; bkRefresh(); });
      photoMsg = r.ok ? ` · 사진 파일 ${r.ok}장` : '';
      if (r.missing || r.badPw) photoMsg += ` (사진 ${r.missing + r.badPw}장은 못 가져왔어요)`;
    } catch (e) { photoMsg = ` (사진 파일은 못 가져왔어요: ${e.message})`; }
    Photos.clearCache();
    render();
  }
  toast(`되살렸어요: ${bkSummary(add)}${photoMsg}`);
}
async function bkAction(a, el) {
  const ver = (APP_VERSION || '').split('-')[0];
  if (a === 'bk-key') { await bkEnsureKey(); return; }
  if (a === 'bk-save') {
    if (await bkEnsureKey()) await bkBusy('암호화하는 중…', async () => { const snap = HaruBackup.snapshot(state.data, ver); HaruBackup.saveFile(await HaruBackup.lock(snap), HaruBackup.fileName(snap.at)); toast('백업 파일을 저장했어요'); });
  } else if (a === 'bk-load') {
    const text = await HaruBackup.pickFile();
    if (text) await bkBusy('되살리는 중…', () => bkRestore(text));
  } else if (a === 'bk-drive-connect') {
    await HaruBackup.driveConnect((u) => { if (ANDROID_APP) location.href = u; else window.open(u, '_blank'); }).then(() => { bk.waiting = true; bkRefresh(); bkWatchConnect(); }).catch((e) => toast(e.message));
  } else if (a === 'bk-drive-check') { bk.loaded = false; await bkLoad(); if (bk.drive && bk.drive.connected) bkEnsureKey('원본 사진과 드라이브 백업에 쓸 하루플래너 비밀번호를 넣어 주세요'); }
  else if (a === 'bk-drive-up') {
    if (!(await bkEnsureKey())) return;
    await bkBusy('드라이브에 올리는 중…', async () => { const snap = HaruBackup.snapshot(state.data, ver); await HaruBackup.driveUpload(await HaruBackup.lock(snap), HaruBackup.fileName(snap.at)); toast('구글 드라이브에 백업했어요'); });
    bkLoad();
  } else if (a === 'bk-drive-restore') {
    await bkBusy('드라이브에서 받는 중…', async () => bkRestore(await HaruBackup.driveDownload(el.dataset.id)));
  } else if (a === 'bk-drive-del') {
    if (!(await askConfirm('이 백업을 드라이브에서 지울까요?\n되돌릴 수 없어요.', { okText: '지우기', danger: true }))) return;
    await bkBusy('지우는 중…', () => HaruBackup.driveDelete(el.dataset.id));
    bkLoad();
  } else if (a === 'bk-drive-off') {
    if (!(await askConfirm('구글 드라이브 연결을 끊을까요?\n드라이브에 있는 원본 사진과 백업 파일은 그대로 남아 있어요. 다시 연결할 때까지 원본 사진은 작은 사진으로 보여요.', { okText: '연결 끊기' }))) return;
    await bkBusy('연결 끊는 중…', () => HaruBackup.driveDisconnect());
    HaruBackup.setAuto(null);
    bkLoad();
  } else if (a === 'bk-auto') {
    if (HaruBackup.autoCfg().on) { HaruBackup.setAuto(null); toast('실시간 드라이브 백업을 껐어요'); bkRefresh(); return; }
    if (!(await bkEnsureKey())) { bkRefresh(); return; }
    HaruBackup.setAuto({ on: true, last: 0 });
    toast('실시간 드라이브 백업을 켰어요');
    bkRefresh();
    bkLiveSoon(true);
  }
}
// 브라우저에서 "허용"을 누르면 알아서 알아차려요 (5초마다, 최대 5분)
let bkWatchT = 0;
function bkWatchConnect() {
  clearInterval(bkWatchT);
  const until = Date.now() + 5 * 60 * 1000;
  bkWatchT = setInterval(async () => {
    if (!bk.waiting || Date.now() > until) { clearInterval(bkWatchT); return; }
    try {
      const st = await HaruBackup.driveStatus();
      if (!st.connected) return;
      clearInterval(bkWatchT);
      toast('구글 드라이브를 연결했어요');
      await bkLoad();
      bkEnsureKey('원본 사진과 드라이브 백업에 쓸 하루플래너 비밀번호를 넣어 주세요');
    } catch (_) { /* 다음에 */ }
  }, 5000);
}
// 실시간 드라이브 백업: 바뀔 때마다 불러요 (켜져 있을 때만 몇 초 모았다가 올려요)
function bkLiveSoon(now) {
  if (DEMO || typeof HaruBackup === 'undefined' || !Cloud.isActive() || !state.data) return;
  HaruBackup.liveSoon(() => state.data, (APP_VERSION || '').split('-')[0]);
  if (now === true) HaruBackup.liveRun();
}
// 예전에 Supabase 에 올린 원본 사진을 드라이브로 옮기기 (남은 게 있으면 이어서)
let bkMoveTimer = 0;
async function bkMoveRun() {
  if (DEMO || typeof HaruBackup === 'undefined' || !Cloud.isActive() || !state.data) return;
  clearTimeout(bkMoveTimer);
  try { const left = await HaruBackup.photoMoveTick(); if (left > 0) bkMoveTimer = setTimeout(bkMoveRun, 4000); } catch (_) { /* 다음에 */ }
}
if (typeof HaruBackup !== 'undefined') {
  HaruBackup.onLive(() => { const f = HaruBackup.liveFiles(); if (f) bk.files = f; bkRefresh(); });
  HaruBackup.photoMoveSetup(() => state.data, () => { if (state.data) commit(); });
}
async function bkStartup() {
  if (DEMO || typeof HaruBackup === 'undefined' || !Cloud.isActive() || !state.data) return;
  if (!HaruBackup.keyReady() && !bk.keyAsked && (await HaruBackup.driveOn())) {
    bk.keyAsked = true;
    await bkEnsureKey('원본 사진과 드라이브 백업을 열려면 하루플래너 비밀번호를 한 번 넣어 주세요');
  }
  bkMoveRun();
  bkLiveSoon();
}
setTimeout(() => { bkStartup(); setInterval(() => { bkLiveSoon(); bkMoveRun(); }, 30 * 60 * 1000); }, 15 * 1000);
// 폰은 앱을 내리면 멈출 수 있어서, 내리기 직전에 모아 둔 걸 바로 올려요
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && typeof HaruBackup !== 'undefined' && HaruBackup.autoCfg().on && Cloud.isActive()) HaruBackup.liveRun(); });
function backupCardHTML() {
  if (DEMO || typeof HaruBackup === 'undefined') return '';
  const dis = bk.busy ? 'disabled' : '';
  const when = (s) => new Date(s).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const keyRow = Cloud.isActive() && !HaruBackup.keyReady()
    ? `<button class="m-btn primary" data-a="bk-key" ${dis}>하루플래너 비밀번호로 열기</button><p class="m-muted small">이 기기는 아직 열쇠가 없어요. 로그인할 때 쓰는 비밀번호를 한 번 넣으면 원본 사진과 백업을 쓸 수 있어요.</p>`
    : '';
  let drive;
  if (!bk.loaded) { setTimeout(bkLoad, 0); drive = '<p class="m-muted">구글 드라이브 연결 확인 중…</p>'; }
  else if (bk.drive && bk.drive.notReady) drive = '<p class="m-muted">구글 드라이브: 서버 준비가 아직 안 됐어요.</p>';
  else if (!bk.drive || !bk.drive.connected) {
    drive = `<button class="m-btn primary" data-a="bk-drive-connect" ${dis}>구글 드라이브 연결</button>
      ${bk.waiting ? '<button class="m-btn" data-a="bk-drive-check">"허용" 눌렀어요 · 연결 확인</button>' : ''}
      <p class="m-muted small">연결하면 <b>사진 원본</b>을 내 구글 드라이브에 보관해요 (Supabase 에는 달력용 작은 사진만). 드라이브의 <b>앱 전용 숨김 폴더</b>만 쓰는 권한이라 다른 파일은 보지 못하고, 드라이브 화면에도 안 보여요.</p>`;
  } else {
    const auto = HaruBackup.autoCfg();
    const files = HaruBackup.backupFiles(bk.files);
    const ls = HaruBackup.liveState();
    const liveNote = !auto.on ? '' : ls.busy ? ls.busy : ls.err ? '' : auto.liveAt ? `마지막으로 올린 때 ${when(auto.liveAt)}` : '곧 처음으로 올려요';
    drive = `<label class="m-set"><span>실시간 드라이브 백업<small class="m-muted small" style="display:block">할 일 · 포스트잇 · 사진이 바뀌면 몇 초 안에 드라이브로 자동으로 올라가요. 하루 한 번 보관본도 남겨요 (최근 14개).${liveNote ? `<br><b>${esc(liveNote)}</b>` : ''}${auto.on && ls.err ? `<br><span class="m-err">${esc(ls.err)}</span>` : ''}</small></span><input type="checkbox" data-a="bk-auto" ${auto.on ? 'checked' : ''} ${dis}></label>
      <div class="m-row2"><button class="m-btn" data-a="bk-drive-up" ${dis}>따로 백업 하나 더</button><button class="m-btn" data-a="bk-drive-off" ${dis}>연결 끊기</button></div>
      ${files.length ? `<div class="m-bk-list">${files.map((f) => `<div class="m-bk-item"><span>${f.live ? '<b>실시간 최신본</b> ' : ''}${when(f.when)} <small class="m-muted">${Math.max(1, Math.round(f.size / 1024))}KB</small></span>
        <button class="m-btn sm" data-a="bk-drive-restore" data-id="${esc(f.id)}" ${dis}>되살리기</button>${f.live ? '' : `<button class="m-btn sm" data-a="bk-drive-del" data-id="${esc(f.id)}" ${dis} aria-label="지우기">${icon('trash')}</button>`}</div>`).join('')}</div>` : '<p class="m-muted">드라이브에 아직 백업이 없어요.</p>'}`;
  }
  return `<div class="m-card m-pad m-bk" id="mBackup"><b class="m-clog-h">백업 · 원본 사진</b>
    <p class="m-muted">할 일 · 목록 · 디데이 · 포스트잇 · 사진 · 타이머 기록을 <b>하루플래너 비밀번호로 암호화</b>해서 보관해요. 비밀번호 없이는 아무도(구글 · 개발자 포함) 열 수 없어요.</p>
    ${keyRow}
    <div class="m-row2">${bkCanSave ? `<button class="m-btn" data-a="bk-save" ${dis}>이 기기에 파일 저장</button>` : ''}<button class="m-btn" data-a="bk-load" ${dis}>파일에서 되살리기</button></div>
    ${bkCanSave ? '' : '<p class="m-muted small">안드로이드 앱에서는 파일로 저장할 수 없어요. 아래 구글 드라이브 백업을 쓰거나 PC에서 저장해 주세요.</p>'}
    <div class="m-bk-sep"></div>${drive}
    ${bk.busy ? `<p class="m-muted">${esc(bk.busy)}</p>` : ''}${bk.error ? `<p class="m-err">${esc(bk.error)}</p>` : ''}</div>`;
}
// 업데이트 뒤 처음 열면 무엇이 바뀌었는지 알려줘요
const MY_PLATFORM = ANDROID_APP ? 'android' : 'phone';
function showWhatsNew() {
  if (DEMO || !APP_VERSION) return;
  const ver = APP_VERSION.split('-')[0];
  let last = null;
  try { last = localStorage.getItem('haru:lastVersion'); localStorage.setItem('haru:lastVersion', ver); } catch (_) { return; }
  if (!last || verNum(ver) <= verNum(last)) return;
  // 이 기기 · 이 계정에 보여줄 게 없는 버전이면 (PC 전용 · 개발자만 업데이트) 알리지 않아요
  if (CHANGELOG.some((x) => x.v === ver) && !changelogFor(MY_PLATFORM).some((x) => x.v === ver)) return;
  toast(`HaruPlanner ${ver} 으로 업데이트했어요`, { action: '새로운 점', timeout: 8000, onAction: () => { state.tab = 'settings'; render(); setTimeout(() => { const c = $('#mChangelog'); if (c) c.scrollIntoView({ behavior: 'smooth' }); }, 100); } });
}
function changelogCardHTML() {
  const ver = (APP_VERSION || '').split('-')[0];
  const list = changelogRecent(MY_PLATFORM, ver);
  return `<div class="m-card m-pad m-clog" id="mChangelog"><b class="m-clog-h">업데이트 내역</b>
    ${list.map((e, i) => `<details open><summary><b>${esc(e.v)}</b>${e.v === ver ? '<span class="m-clog-now">지금 버전</span>' : i === 0 ? '<span class="m-clog-now">최근 변경</span>' : '<span class="m-clog-prev">이전 버전</span>'}${e.devOnly ? '<span class="m-clog-dev">개발자만 업데이트</span>' : ''}<span class="m-muted">${esc(e.date || '')}</span></summary>
      <ul>${e.items.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></details>`).join('')}</div>`;
}

// ---------- 안드로이드 홈 화면 위젯 (APK 1.1.0 부터) ----------
// 앱이 앞으로 7일치 할 일과 테마 색을 위젯에 넘겨요. 위젯에서 체크한 건 앱을 열 때 여기서 진짜로 저장해요.
const HaruWidget = (() => {
  const C = window.Capacitor;
  if (!C || !ANDROID_APP) return null;
  const has = (C.isPluginAvailable && C.isPluginAvailable('HaruWidget')) || (Array.isArray(C.PluginHeaders) && C.PluginHeaders.some((h) => h.name === 'HaruWidget'));
  if (!has) return null; // 위젯이 없는 예전 APK
  const call = (method, opts = {}) => {
    const p = C.Plugins && C.Plugins.HaruWidget;
    if (p && typeof p[method] === 'function') return p[method](opts);
    if (typeof C.nativePromise === 'function') return C.nativePromise('HaruWidget', method, opts);
    return Promise.reject(new Error('no bridge'));
  };
  return {
    update: (o) => call('update', o), takePending: () => call('takePending'), installApk: (o) => call('installApk', o),
    syncPhotos: (o) => call('syncPhotos', o), savePhotos: (o) => call('savePhotos', o), // APK 1.8.1~
    lockGet: () => call('lockGet'), lockSet: (o) => call('lockSet', o), lockBg: (o) => call('lockBg', o), lockPreview: (o) => call('lockPreview', o), // APK 1.9.0~
    lockPerm: () => call('lockPerm'), // APK 1.10.0~
    updState: () => call('updState'), updPrepare: (o) => call('updPrepare', o), updInstall: (o) => call('updInstall', o), updPerm: () => call('updPerm'), // APK 1.11.0~
    lockKit: (o) => call('lockKit', o), lockBgData: () => call('lockBgData'), lockPhotos: (o) => call('lockPhotos', o), lockPut: (o) => call('lockPut', o), // APK 1.12.0~
  };
})();
// 잠금화면 달력을 웹 화면이 그려요 (APK 1.12.0~, lockdraw.js) → 모양을 고쳐도 앱을 새로 깔 필요가 없어요
const LOCKWEB_APK = !!HaruWidget && typeof LockDraw !== 'undefined' && Number(ANDROID_APP[1]) * 10000 + Number(ANDROID_APP[2]) * 100 + Number(ANDROID_APP[3]) >= 11200;
const LOCK_APK = !!ANDROID_APP && Number(ANDROID_APP[1]) * 10000 + Number(ANDROID_APP[2]) * 100 + Number(ANDROID_APP[3]) >= 10900;
const UPD_APK = !!HaruWidget && Number(ANDROID_APP[1]) * 10000 + Number(ANDROID_APP[2]) * 100 + Number(ANDROID_APP[3]) >= 11100;
// 달력 위젯 배경 불투명도: 이 기기에만 저장해요 (PC 위젯 투명도와 따로)
// 포스트잇 위젯 배경 불투명도도 따로 (1.25.8~, APK 1.8.4~)
const WIDGET_OP = { cal: { key: 'haru-widget-op', def: 60, label: '달력 위젯 불투명도' }, note: { key: 'haru-widget-note-op', def: 100, label: '포스트잇 위젯 불투명도' } };
function widgetOp(kind = 'cal') {
  const o = WIDGET_OP[kind];
  let v = NaN;
  try { v = Number(localStorage.getItem(o.key) ?? ''); } catch (_) { /* 무시 */ }
  return Number.isFinite(v) && v >= 20 && v <= 100 ? v : o.def;
}
function widgetSetHTML() {
  const row = (kind) => {
    const v = widgetOp(kind);
    const { label } = WIDGET_OP[kind];
    return `<div class="m-set"><span>${label}</span><div class="m-range"><input type="range" min="20" max="100" step="5" value="${v}" data-wop="${kind}" aria-label="${label}"><b data-wop-val="${kind}">${v}%</b></div></div>`;
  };
  const lock = LOCK_APK ? '<div class="m-set"><span>잠금화면 달력</span><button class="m-btn m-btn-sm" data-a="lock-open">설정</button></div>' : '';
  const upd = UPD_APK && updSt && updSt.sdk >= 31 ? `<div class="m-set"><span>앱 자동 업데이트</span>${updSt.canAuto ? '<span class="m-muted">켜짐</span>' : '<button class="m-btn m-btn-sm" data-a="upd-perm">켜기</button>'}</div>` : '';
  return `<div class="m-card m-pad">${row('cal')}${row('note')}${lock}${upd}</div>`;
}

// ---- 잠금화면 달력 (APK 1.9.0~): 배경 사진 위에 달력을 선으로 그려서 잠금화면 배경으로 넣어요 ----
// APK 1.10.0~: 사진을 따로 고르지 않고 지금 쓰는 배경화면을 그대로 바탕으로 써요 (배경화면을 바꾸면 알아서 따라가요)
const LOCK_HEARTS = ['#ffb3c6', '#ffc4d9', '#ffc9a8', '#ffe29a', '#c8ecb1', '#b5e6e0', '#b9d7ff', '#cdbdff', '#f3b8ec', '#e3d5ca'];
// size: 예전 앱(~1.11.0) 크기 = 화면 높이의 40 ~ 85%. area: 새 앱(1.11.1~) 크기 = 시계 아래 빈자리의 50 ~ 100%
const LOCK_DEF = { on: false, op: 0.9, size: 62, area: 100, pos: 100, heart: LOCK_HEARTS[0], photo: true, ink: 0 };
const LOCK2_APK = !!ANDROID_APP && Number(ANDROID_APP[1]) * 10000 + Number(ANDROID_APP[2]) * 100 + Number(ANDROID_APP[3]) >= 11101;
let lockCfg = { ...LOCK_DEF };
let lockHasBg = false;
let lockAuto = false; // 지금 배경화면을 읽는 앱인지
let lockCanRead = false; // 배경화면 읽기 권한
let lockReadErr = false; // 읽어 보려다 못 읽음 (움직이는 배경화면 등) → 사진을 직접 고르게
let lockWantOn = false; // 권한을 받으러 갔다 오면 켜요
let lockImg = '';
let lockBusy = false;
let lockT = 0;
let lockPrevT = 0;
function lockSheetHTML() {
  const c = lockCfg;
  const seg = (k, opts) => `<div class="m-seg">${opts.map(([v, l]) => `<button class="${c[k] === v ? 'on' : ''}" data-a="lock-set" data-k="${k}" data-v="${JSON.stringify(v)}">${l}</button>`).join('')}</div>`;
  const range = (k, label, min, max, val, txt) => `<div class="m-set"><span>${label}</span><div class="m-range"><input type="range" min="${min}" max="${max}" step="1" value="${val}" data-lock="${k}" aria-label="${label}"><b data-lock-val="${k}">${txt}</b></div></div>`;
  const posTxt = (v) => (v <= 15 ? '위' : v >= 85 ? '아래' : '가운데');
  return `<div class="m-ddsheet m-lock">
    <h3>잠금화면 달력</h3>
    <div class="m-lock-prev" style="aspect-ratio:${LOCK2_APK ? `${Math.min(screen.width, screen.height) || 9} / ${Math.max(screen.width, screen.height) || 19.5}` : `${screen.width || 9} / ${screen.height || 19.5}`}${screen.width > screen.height ? ';width:min(60vw,300px)' : ''}">${lockPrevHTML()}</div>
    <div class="m-set"><span>잠금화면에 띄우기</span>${seg('on', [[true, '켜기'], [false, '끄기']])}</div>
    ${lockBgRow()}
    ${range('op', '불투명도', 20, 100, Math.round(c.op * 100), `${Math.round(c.op * 100)}%`)}
    ${LOCK2_APK ? range('area', '크기', 50, 100, c.area, `${c.area}%`) : range('size', '크기', 40, 85, c.size, `${c.size}%`)}
    ${range('pos', '위치', 0, 100, c.pos, posTxt(c.pos))}
    <div class="m-set"><span>글씨 색</span>${seg('ink', [[0, '자동'], [1, '어둡게'], [2, '밝게']])}</div>
    <div class="m-set"><span>사진 일기</span>${seg('photo', [[true, '보이기'], [false, '숨기기']])}</div>
    <div class="m-set col"><span>오늘 하트 색</span><div class="m-swatches">${LOCK_HEARTS.map((h) => `<button class="m-sw ${c.heart === h ? 'on' : ''}" style="--c:${h}" data-a="lock-set" data-k="heart" data-v='"${h}"' aria-label="${h}"></button>`).join('')}</div></div>
  </div>`;
}
// 배경 줄: 예전 앱은 사진 고르기, 새 앱은 권한이 없거나 배경화면을 못 읽었을 때만 보여요
function lockBgRow() {
  if (!lockAuto) return `<div class="m-set"><span>배경 사진</span><button class="m-btn m-btn-sm" data-a="lock-bg">${lockHasBg ? '바꾸기' : '고르기'}</button></div>`;
  if (!lockCanRead) return '<div class="m-set"><span>배경화면 읽기</span><button class="m-btn m-btn-sm" data-a="lock-perm">허용하기</button></div>';
  if (lockReadErr) return '<div class="m-set"><span>지금 배경화면을 읽지 못했어요</span><button class="m-btn m-btn-sm" data-a="lock-bg">사진 고르기</button></div>';
  return '';
}
function lockPrevHTML() {
  let empty = `<button class="m-lock-empty" data-a="lock-bg">${icon('calendar')}<span>배경 사진 고르기</span></button>`;
  if (lockAuto && !lockCanRead) empty = `<button class="m-lock-empty" data-a="lock-perm">${icon('calendar')}<span>지금 배경화면 위에 달력을 얹어요</span><small>배경화면을 읽을 수 있게 허용해 주세요</small></button>`;
  const body = lockImg ? `<img src="${lockImg}" alt="미리보기">` : lockHasBg ? '' : empty;
  return `${body}${lockBusy ? '<i class="m-lock-busy"></i>' : ''}`;
}
// 배경화면 읽기 권한: 안드로이드 13 부터는 설정 화면에서 "모든 파일 접근"을 켜고 돌아와요
async function lockAskPerm() {
  lockWantOn = true;
  try {
    const r = await HaruWidget.lockPerm();
    if (r && r.opened === false) { await lockReload(); return; } // 이미 있어요
    toast('"모든 파일에 접근 허용"을 켜고 돌아와 주세요', { timeout: 8000 });
    // 안드로이드 12 이하는 권한 창이 앱 위에 떠서 화면이 가려지지 않아요 → 잠깐 동안 직접 확인해요
    let n = 0;
    const poll = async () => {
      if (!lockWantOn || !lockSheet() || ++n > 40) return;
      const g = await HaruWidget.lockGet().catch(() => null);
      if (g && g.canRead) { lockReload(); return; }
      setTimeout(poll, 1500);
    };
    setTimeout(poll, 1500);
  } catch (_) { toast('설정 화면을 열지 못했어요'); }
}
// 권한 화면에서 돌아오면 다시 확인하고, 켜려던 거면 켜요
async function lockReload() {
  const r = await HaruWidget.lockGet().catch(() => null);
  if (!r) return;
  lockCanRead = !!r.canRead;
  lockReadErr = !!r.readErr;
  lockHasBg = !!r.hasBg;
  if (lockWantOn && lockCanRead) {
    lockWantOn = false;
    if (lockHasBg) { lockCfg.on = true; lockRerender(); lockSave({ force: true }); return; }
    if (lockReadErr) toast('지금 배경화면을 읽지 못했어요. 사진을 골라 주세요');
  }
  lockRerender();
  lockPreview();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && lockAuto && lockSheet()) lockReload(); });
function lockSheet() { const sh = topSheet(); return sh && sh.el.classList.contains('locksheet') ? sh : null; }
function lockRerender() { const sh = lockSheet(); if (sh) rerenderSheet(sh, lockSheetHTML()); }
// 미리보기만 바꿔요 (슬라이더를 잡고 있어도 끊기지 않게)
function lockPrevPaint() { const sh = lockSheet(); const box = sh && $('.m-lock-prev', sh.el); if (box) box.innerHTML = lockPrevHTML(); }
async function openLockSheet() {
  if (!HaruWidget || !LOCK_APK) return;
  try {
    const r = await HaruWidget.lockGet();
    if (r && r.supported === false) { toast('안드로이드 7 이상에서만 쓸 수 있어요'); return; }
    lockHasBg = !!(r && r.hasBg);
    lockAuto = !!(r && r.auto);
    lockCanRead = !!(r && r.canRead);
    lockReadErr = !!(r && r.readErr);
    lockWantOn = false;
    let saved = {};
    try { saved = JSON.parse((r && r.cfg) || '{}') || {}; } catch (_) { saved = {}; }
    lockCfg = { ...LOCK_DEF, ...saved };
  } catch (_) { toast('앱을 최신 버전으로 업데이트해 주세요'); return; }
  lockImg = '';
  openSheet(lockSheetHTML(), { cls: 'locksheet' });
  lockPreview();
}
async function lockPreview() {
  if (!lockHasBg) { lockImg = ''; lockPrevPaint(); return; }
  if (LOCKWEB_APK) { lockWebPreview(); return; }
  lockBusy = true; lockPrevPaint();
  try {
    const r = await HaruWidget.lockPreview({ width: Math.round(Math.min(720, 260 * (window.devicePixelRatio || 2))) });
    lockImg = (r && r.img) || '';
  } catch (_) { /* 무시 */ }
  lockBusy = false; lockPrevPaint();
}
// 바꾼 설정을 저장하고 (켜져 있으면) 잠금화면에 넣어요. 슬라이더는 손을 뗄 때까지 조금 기다려요
function lockSave({ wait = 0, force = false } = {}) {
  clearTimeout(lockT);
  lockT = setTimeout(async () => {
    try {
      // 새 앱: 켜져 있으면 설정만 저장하고 그림은 웹이 그려서 넘겨요
      if (LOCKWEB_APK && lockCfg.on) {
        await HaruWidget.lockSet({ json: JSON.stringify(lockCfg), apply: false });
        const r = await lockWebRun(force);
        if (r && r.err) toast(r.err);
        else if (r && r.ok) { if (force) toast('잠금화면에 넣었어요'); return; }
        if (r && r.err) return;
      }
      const r = await HaruWidget.lockSet({ json: JSON.stringify(lockCfg), apply: true, force });
      if (r && r.err) toast(r.err);
      else if (force && lockCfg.on) toast('잠금화면에 넣었어요');
    } catch (_) { toast('저장하지 못했어요'); }
  }, wait);
  clearTimeout(lockPrevT);
  lockPrevT = setTimeout(lockPreview, LOCKWEB_APK ? 0 : wait + 50); // 웹이 그리는 미리보기는 바로 바뀌어요
}

// ---- 잠금화면 달력: 웹이 그려서 앱에 넘겨요 (APK 1.12.0~) ----
// 오늘부터 며칠치(앱이 정해요)를 미리 그려 두면, 앱이 닫혀 있어도 자정에 그날 그림으로 바꿔 끼워요.
// 할 일 · 설정 · 배경화면이 바뀌었거나 그리는 코드가 새로 나오면 다시 그려요.
let lockWebBusy = false;
let lockWebAgain = 0; // 0 없음, 1 다시, 2 다시 + 바로 넣기
let lockWebAssets = { bgId: '', bg: null, photos: {} };
function lockCalData() {
  try { if (widgetLast) { const o = JSON.parse(widgetLast); if (o && o.cal) return o.cal; } } catch (_) { /* 아래로 */ }
  return state.data ? widgetPayload().cal : { ws: 0, hol: {}, ph: {}, t: [] };
}
async function lockWebLoad(k, cal, cfg, days) {
  if (lockWebAssets.bgId !== k.bgId || !lockWebAssets.bg) {
    const r = await HaruWidget.lockBgData();
    const img = r && r.img ? await LockDraw.loadImg(r.img) : null;
    if (!img) return null;
    lockWebAssets = { bgId: k.bgId, bg: img, photos: {} };
  }
  if (cfg.photo !== false) {
    const want = new Set();
    for (const d of days) for (const g of LockDraw.gridDays(d, cal.ws)) if (cal.ph && cal.ph[g]) want.add(cal.ph[g]);
    const need = [...want].filter((id) => !(id in lockWebAssets.photos));
    if (need.length) {
      let got = {};
      try { got = JSON.parse(((await HaruWidget.lockPhotos({ ids: JSON.stringify(need) })) || {}).photos || '{}'); } catch (_) { got = {}; }
      for (const id of need) lockWebAssets.photos[id] = got[id] ? await LockDraw.loadImg(got[id]) : null;
    }
  }
  try { await Promise.all([document.fonts.load(`16px ${LockDraw.FONT}`), document.fonts.load(`bold 16px ${LockDraw.FONT}`)]); } catch (_) { /* 기본 글꼴로 */ }
  return lockWebAssets;
}
// → { ok } 그렸거나 그릴 게 없음, { err } 못 넣음, null = 이 방법으로는 못 해요 (앱이 직접 그리게)
async function lockWebRun(force = false) {
  if (!LOCKWEB_APK || DEMO) return null;
  if (lockWebBusy) { lockWebAgain = Math.max(lockWebAgain, force ? 2 : 1); return { ok: true }; }
  lockWebBusy = true;
  try {
    for (let tries = 0; tries < 3; tries++) {
      const k = await HaruWidget.lockKit({ ver: LockDraw.ver });
      if (!k || !k.on) return { ok: true };
      if (!k.hasBg || !k.key) return null;
      const todo = (k.days || []).filter((d) => !(k.have || []).includes(d));
      if (!todo.length) {
        if (!force) return { ok: true };
        const r = await HaruWidget.lockSet({ json: k.cfg, apply: true, force: true });
        return r && r.err ? { err: r.err } : { ok: true };
      }
      todo.sort((a, b) => (a === k.today ? -1 : b === k.today ? 1 : a < b ? -1 : 1)); // 오늘 먼저 → 바로 잠금화면에
      let cfg = { ...LOCK_DEF };
      try { cfg = { ...LOCK_DEF, ...JSON.parse(k.cfg || '{}') }; } catch (_) { /* 기본값 */ }
      const cal = lockCalData();
      const a = await lockWebLoad(k, cal, cfg, todo);
      if (!a) return null;
      let stale = false;
      for (let i = 0; i < todo.length; i++) {
        const day = todo[i];
        const cv = LockDraw.render({ w: k.w, h: k.h, pw: k.pw, dens: k.dens, bgImg: a.bg, photos: a.photos }, cfg, cal, day);
        const data = cv.toDataURL('image/jpeg', 0.93).split(',')[1] || '';
        cv.width = cv.height = 0;
        const last = day === k.today || i === todo.length - 1;
        const r = await HaruWidget.lockPut({ key: k.key, day, data, last, force: force && day === k.today });
        if (r && r.err === 'stale') { stale = true; break; }
        if (r && r.err && day === k.today) return { err: r.err };
        await new Promise((ok) => setTimeout(ok, 30)); // 화면이 멈추지 않게 조금씩
      }
      if (!stale) return { ok: true };
    }
    return null;
  } catch (_) {
    return null;
  } finally {
    lockWebBusy = false;
    if (lockWebAgain) { const f = lockWebAgain === 2; lockWebAgain = 0; setTimeout(() => lockWebRun(f), 300); }
  }
}
// 설정 화면 미리보기: 앱이 그리지 않고 여기서 바로 그려요 (슬라이더를 움직이면 바로 바뀌어요)
let lockPrevSeq = 0;
async function lockWebPreview() {
  const seq = ++lockPrevSeq;
  try {
    const k = await HaruWidget.lockKit({ ver: LockDraw.ver, peek: true });
    if (!k || !k.hasBg || !k.w) { lockImg = ''; lockPrevPaint(); return; }
    const cal = lockCalData();
    const a = await lockWebLoad(k, cal, lockCfg, [k.today]);
    if (!a || seq !== lockPrevSeq) return;
    const maxW = Math.min(720, 260 * (window.devicePixelRatio || 2));
    const s = Math.min(1, maxW / k.pw);
    const w = Math.max(1, Math.round(k.w * s)), h = Math.max(1, Math.round(k.h * s));
    const pw = Math.max(1, Math.min(w, Math.round(k.pw * s)));
    let cv = LockDraw.render({ w, h, pw, dens: k.dens * s, bgImg: a.bg, photos: a.photos }, lockCfg, cal, k.today);
    if (pw < w) { // 태블릿: 세로 화면에 보이는 가운데만
      const c2 = document.createElement('canvas');
      c2.width = pw; c2.height = h;
      c2.getContext('2d').drawImage(cv, (w - pw) / 2, 0, pw, h, 0, 0, pw, h);
      cv = c2;
    }
    lockImg = cv.toDataURL('image/jpeg', 0.85);
  } catch (_) { /* 그대로 */ }
  if (seq === lockPrevSeq) lockPrevPaint();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && LOCKWEB_APK && state.data) setTimeout(() => lockWebRun(), 1500); });
function lockPickBg() {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    lockBusy = true; lockPrevPaint();
    try {
      const url = URL.createObjectURL(f);
      const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
      // 화면보다 너무 크지 않게 줄여서 넘겨요 (긴 쪽 2800px)
      const k = Math.min(1, 2800 / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k));
      cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      const data = cv.toDataURL('image/jpeg', 0.9).split(',')[1] || '';
      const r = await HaruWidget.lockBg({ data });
      if (!r || !r.ok) throw new Error('bad');
      lockHasBg = true;
      lockCfg.on = true; // 사진을 고르면 바로 켜요
      lockBusy = false;
      lockRerender();
      lockSave({ force: true });
    } catch (_) {
      lockBusy = false; lockPrevPaint();
      toast('사진을 읽지 못했어요');
    }
  };
  inp.click();
}
document.addEventListener('input', (e) => {
  const el = e.target;
  if (!el || !el.matches || !el.matches('input[data-lock]')) return;
  const k = el.dataset.lock;
  const v = Number(el.value);
  lockCfg[k] = k === 'op' ? v / 100 : v;
  const b = $(`[data-lock-val="${k}"]`);
  if (b) b.textContent = k === 'pos' ? (v <= 15 ? '위' : v >= 85 ? '아래' : '가운데') : `${v}%`;
  lockSave({ wait: 700 });
});
document.addEventListener('input', (e) => {
  const el = e.target;
  if (!el || !el.matches || !el.matches('input[data-wop]')) return;
  const kind = WIDGET_OP[el.dataset.wop] ? el.dataset.wop : 'cal';
  try { localStorage.setItem(WIDGET_OP[kind].key, String(Number(el.value))); } catch (_) { /* 무시 */ }
  const b = $(`[data-wop-val="${kind}"]`);
  if (b) b.textContent = `${el.value}%`;
  syncWidget(); // 0.5초 뒤 위젯에 반영
});
let widgetLast = '';
let widgetT = 0;
function widgetPayload() {
  const t = todayStr();
  const lim = addDays(t, 7);
  const v = themeVars(S().accent || DEFAULT_ACCENT, document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const hex = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : v.accent);
  const items = state.data.tasks
    .filter((x) => x.dueDate && x.dueDate <= lim && !(x.done && taskEnd(x) < t))
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0))
    .slice(0, 150)
    .map((x) => ({ id: x.id, title: x.title, date: x.dueDate, end: taskEnd(x), hm: x.dueTime || '', time: x.dueTime ? timeLabel(x.dueTime) : '', done: !!x.done, prio: x.priority || 0, color: hex(taskColor(x)) }));
  return { signedIn: true, items, cal: widgetCal(t, hex), notes: widgetNotes(), noteOp: widgetOp('note') / 100, theme: { panel: v.panel, text: v.text, sub: v['text-2'], faint: v['text-3'], accent: v.accent } };
}
// 포스트잇 위젯 (APK 1.8.3~): 최근에 고친 것부터 100장, 한 장에 글자 800자 · 60줄까지 (위젯에는 그만큼도 다 안 들어가요)
function widgetNotes() {
  if (typeof NoteDoc === 'undefined') return [];
  const at = (n) => n.updatedAt || n.createdAt || 0;
  return (state.data.notes || []).filter((n) => n && n.id).sort((a, b) => at(b) - at(a)).slice(0, 100).map((n) => {
    let left = 800;
    const d = [];
    for (const b of NoteDoc.docOf(n)) {
      if (d.length >= 60 || left <= 0) break;
      const r = [];
      for (const x of b.r) {
        if (left <= 0) break;
        const s = x.x.slice(0, left);
        left -= s.length;
        r.push({ ...x, x: s });
      }
      d.push(b.c ? { t: b.t, c: 1, r } : { t: b.t, r });
    }
    return { id: n.id, c: /^#[0-9a-f]{6}$/i.test(n.color || '') ? n.color : '#fff3a3', v: n.tone === 'vivid' ? 1 : 0, op: Number(n.opacity) || 100, fs: Number(n.fontSize) || 17, d };
  });
}
// 사진 일기: 지난달 ~ 석 달 뒤 날짜마다 첫 사진 id (사진 파일은 widgetPhotoSync 가 따로 넘겨요)
function widgetPhotoMap(t) {
  const [y, m] = t.split('-').map(Number);
  const ym = (k) => { const d = new Date(y, m - 1 + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; };
  const from = ym(-2);
  const to = ym(4);
  const ph = {};
  const firstAt = {};
  for (const p of state.data.photos || []) {
    if (!p || !p.id || !p.thumb || !p.date || p.date < from || p.date >= to) continue;
    if (!(p.date in firstAt) || (p.createdAt || 0) < firstAt[p.date]) { firstAt[p.date] = p.createdAt || 0; ph[p.date] = p.id; }
  }
  return ph;
}
// 달력 위젯 (APK 1.8.0~): 6달 전 ~ 12달 뒤 할 일 · 공휴일. 짧게 보내려고 [id, 제목, 시작, 끝, 완료, 색, 시각] 배열로 넘겨요
function widgetCal(t, hex) {
  const [y, m] = t.split('-').map(Number);
  const ym = (k) => { const d = new Date(y, m - 1 + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const from = `${ym(-6)}-01`;
  const to = `${ym(13)}-01`;
  const list = state.data.tasks
    .filter((x) => x.dueDate && x.dueDate < to && taskEnd(x) >= from)
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0));
  // 너무 많으면 오늘에 가까운 것부터 남겨요
  const picked = list.length > 2500 ? list.slice().sort((a, b) => Math.abs(diffDays(a.dueDate, t)) - Math.abs(diffDays(b.dueDate, t))).slice(0, 2500) : list;
  const hol = {};
  if (S().showHolidays) {
    for (let yy = Number(from.slice(0, 4)); yy <= Number(to.slice(0, 4)); yy++) {
      for (const [d, name] of holidaysOf(yy)) if (d >= from && d < to) hol[d] = name;
    }
  }
  return {
    ws: S().weekStart === 1 ? 1 : 0,
    op: widgetOp() / 100,
    ph: widgetPhotoMap(t),
    hol,
    t: picked.map((x) => [x.id, x.title, x.dueDate, taskEnd(x), x.done ? 1 : 0, hex(taskColor(x)), x.dueTime || '']),
  };
}
function syncWidget() {
  if (!HaruWidget || DEMO) return;
  clearTimeout(widgetT);
  widgetT = setTimeout(() => {
    if (!state.data) return;
    let json;
    try { json = JSON.stringify(widgetPayload()); } catch (_) { return; }
    if (json === widgetLast) return;
    widgetLast = json;
    HaruWidget.update({ json, lockWeb: LOCKWEB_APK }).then(() => { widgetPhotoSync(); lockWebRun(); }, () => { widgetLast = ''; });
  }, 500);
}
// 달력 위젯 사진: 위젯에 없는 사진만 잠깐 쓰는 주소로 넘겨서 받아 두게 해요 (예전 APK 는 그냥 넘어가요)
let widgetPhKey = '';
let widgetPhBusy = false;
async function widgetPhotoSync() {
  if (!HaruWidget || DEMO || !state.data || widgetPhBusy || typeof Photos === 'undefined') return;
  const ph = widgetPhotoMap(todayStr());
  const ids = [...new Set(Object.values(ph))];
  const key = ids.sort().join(',');
  if (key === widgetPhKey) return;
  widgetPhBusy = true;
  try {
    const r = await HaruWidget.syncPhotos({ ids: JSON.stringify(ids) });
    const missing = new Set(JSON.parse((r && r.missing) || '[]'));
    const list = (state.data.photos || []).filter((p) => missing.has(p.id) && p.thumb);
    let allOk = true;
    for (let i = 0; i < list.length; i += 20) {
      const part = list.slice(i, i + 20);
      await Photos.fetchUrls(part.map((p) => p.thumb));
      const items = part.map((p) => ({ id: p.id, url: Photos.cachedUrl(p.thumb) })).filter((x) => x.url);
      if (!items.length) { allOk = false; continue; }
      const s = await HaruWidget.savePhotos({ items: JSON.stringify(items) });
      if (JSON.parse((s && s.ok) || '[]').length < part.length) allOk = false;
    }
    if (list.length) lockWebRun(); // 새 사진이 들어왔으면 잠금화면 달력도 다시
    if (allOk) widgetPhKey = key; // 못 받은 게 있으면 다음에 다시 해 봐요
  } catch (_) {
    // 사진 기능이 없는 예전 APK 이거나 오프라인이에요
  } finally {
    widgetPhBusy = false;
  }
}
function widgetSignedOut() { // 로그아웃하면 위젯에서도 할 일을 지워요
  if (!HaruWidget) return;
  widgetLast = '';
  HaruWidget.update({ json: JSON.stringify({ signedIn: false, items: [] }) }).catch(() => {});
}
async function widgetInbox() {
  if (!HaruWidget || DEMO || !state.data || state.offline) return;
  let r;
  try { r = await HaruWidget.takePending(); } catch (_) { return; }
  let toggles = {};
  try { toggles = JSON.parse((r && r.toggles) || '{}'); } catch (_) { toggles = {}; }
  for (const [id, done] of Object.entries(toggles)) { const x = taskById(id); if (x && !!x.done !== !!done) toggleDone(id); }
  const a = (r && r.action) || '';
  const day = /^day:(\d{4}-\d{2}-\d{2})$/.exec(a); // 달력 위젯에서 날짜를 눌렀어요
  const mon = /^month:(\d{4}-\d{2})$/.exec(a); // 달력 위젯 제목(그 달)
  const note = /^note:(.+)$/.exec(a); // 포스트잇 위젯
  if (a) {
    if (note) while (topSheet()) closeSheet(); // 열려 있던 시트(다른 포스트잇 등)는 저장하고 닫아요
    state.tab = note || a === 'notes' ? 'notes' : a === 'calendar' || a === 'caladd' || day || mon ? 'calendar' : 'today';
    state.listView = null;
    if (day) { state.calSel = day[1]; state.calMonth = day[1].slice(0, 7); state.calPanel = BIG_CAL.matches; calPanelIn = state.calPanel; }
    else if (mon) { state.calMonth = mon[1]; state.calSel = todayStr().startsWith(mon[1]) ? todayStr() : `${mon[1]}-01`; state.calPanel = false; }
    render();
  }
  if (a === 'add' || a === 'caladd') openTaskSheet('add', { date: todayStr() });
  else if (a.startsWith('open:') && taskById(a.slice(5))) openTaskSheet('edit', { id: a.slice(5) });
  else if (note) MNotes.open(note[1]); // 지워진 포스트잇이면 목록만 보여요
  widgetLast = '';
  syncWidget();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(widgetInbox, 250); });

async function boot() {
  applyTheme();
  setupUpdates();
  if (DEMO) { state.data = normalize(demoData()); applyTheme(); render(); return; }
  const cfg = Cloud.config();
  if (!cfg) { $('#app').innerHTML = '<div class="m-loading"><p>클라우드 설정(config.js)이 없어요</p></div>'; return; }
  try { Cloud.connect(cfg.url, cfg.key); } catch (err) { $('#app').innerHTML = `<div class="m-loading"><p>${esc(err.message)}</p></div>`; return; }
  // 메일 링크(가입 인증 · 비밀번호 재설정)로 열렸을 때
  if (/[?&#]code=|error_description=|access_token=/.test(location.search + location.hash)) {
    const r = await Cloud.handleAuthUrl(location.href);
    history.replaceState(null, '', location.pathname);
    // 메일 인증은 끝났지만 가입한 곳(PC 앱 · 다른 브라우저)이 아니라 바로 로그인은 못 해요
    if (!r.ok && r.confirmed) { loginScreen({ info: '메일 인증이 끝났어요! 가입한 하루플래너 앱으로 돌아가서 로그인하거나, 여기서 로그인해 주세요.' }); return; }
    if (!r.ok) { loginScreen({ error: r.error }); return; }
    if (r.recovery) { loginScreen({ mode: 'newpw' }); return; }
    toast('메일 인증이 끝났어요');
  }
  loading('로그인 확인 중…');
  let user = null;
  try { user = await Cloud.currentUser(); } catch (_) { user = null; }
  if (!user) {
    const cached = loadCache();
    if (cached && !navigator.onLine) { state.data = cached; state.offline = true; applyTheme(); render(); return; }
    loginScreen();
    return;
  }
  await startCloud();
}

// ---------- 기기 상태 기록 (폰 캘린더 연동이 왜 안 되는지 서버에서 볼 수 있게, 내 기기 것만) ----------
const DIAG_DEV = (() => { try { let d = localStorage.getItem('haru-device-id'); if (!d) { d = Math.random().toString(36).slice(2, 10); localStorage.setItem('haru-device-id', d); } return d; } catch (_) { return 'unknown'; } })();
const diagExtra = {};
let diagT = 0;
let diagLast = '';
let diagLastAt = 0;
function diagData() {
  const d = typeof DevCal !== 'undefined' ? DevCal.status() : null;
  const c = typeof DevCal !== 'undefined' ? DevCal.config() : {};
  return {
    app: APP_VERSION, apk: ANDROID_APP ? ANDROID_APP.slice(1).join('.') : null, ua: navigator.userAgent.slice(0, 180), swCtl: !!(navigator.serviceWorker && navigator.serviceWorker.controller), bg: !!(typeof BG_DEVCAL !== 'undefined' && BG_DEVCAL),
    devcal: d && {
      available: d.available, granted: d.granted, on: !!c.on, busy: d.busy, error: d.error || null, warn: d.warn || null,
      lastAt: d.lastAt ? new Date(d.lastAt).toISOString() : null, changedAt: d.changedAt ? new Date(d.changedAt).toISOString() : null, changedN: d.changedN || 0,
      tasks: d.tasks || null, counts: d.counts || null, calIds: c.calIds || [], target: c.target || null, listId: c.listId || null,
      map: Object.keys(c.map || {}).length, tmap: Object.keys(c.tmap || {}).length,
      calendars: (d.calendars || []).map((x) => ({ id: x.id, name: x.name, type: x.accountType, w: x.writable, v: x.visible, g: x.google, h: x.holiday })),
    },
    ...diagExtra,
  };
}
async function diagNow() {
  if (DEMO || !Cloud.isActive() || !Cloud.user()) return;
  const data = diagData();
  const key = JSON.stringify(data);
  if (key === diagLast && Date.now() - diagLastAt < 5 * 60 * 1000) return;
  diagLast = key;
  diagLastAt = Date.now();
  try { await Cloud.client().from('device_diag').upsert({ user_id: Cloud.user().id, device: DIAG_DEV, data: { ...data, at: new Date().toISOString() }, updated_at: new Date().toISOString() }); } catch (_) { /* 표가 아직 없으면 그냥 넘어가요 */ }
}
function diagReport(extra) {
  Object.assign(diagExtra, extra || {});
  clearTimeout(diagT);
  diagT = setTimeout(diagNow, 4000);
}
if (typeof DevCal !== 'undefined' && DevCal.onStatus) DevCal.onStatus(() => diagReport());

// ---------- 안드로이드: 앱이 닫혀 있을 때 폰 캘린더가 바뀌면 (APK 1.6.0~) ----------
// 폰이 보이지 않는 화면으로 이 페이지를 "?bg=devcal" 로 열어요 → 화면은 그리지 않고
// 로그인 확인 → 서버에서 받기 → 폰 캘린더(삼성 일정 · 할 일) 맞추기 → 서버에 올리기 → 폰에 "끝났어요"
const BG_DEVCAL = /[?&]bg=devcal\b/.test(location.search) && !!window.HaruBg && !window.Capacitor;
async function bgDevcal() {
  const done = (msg) => { try { window.HaruBg.done(String(msg || 'ok')); } catch (_) { /* 폰이 이미 닫았어요 */ } };
  try {
    const cfg = Cloud.config();
    if (!cfg || typeof DevCal === 'undefined' || !DevCal.available) { done('unavailable'); return; }
    Cloud.connect(cfg.url, cfg.key);
    const user = await Cloud.currentUser().catch(() => null);
    if (!user) { done('no-user'); return; }
    const rows = await Cloud.fetchAll();
    state.offline = false;
    state.data = normalize(Cloud.buildData(rows, defaultData()));
    state.dataAt = Date.now();
    Cloud.start(rows, () => state.data, () => { state.dataAt = Date.now(); });
    const r = await DevCal.runOnce();
    if (Cloud.isActive()) await Cloud.flushNow(15000).catch(() => {});
    Object.assign(diagExtra, { lastBg: new Date().toISOString(), lastBgResult: r });
    diagLast = '';
    await diagNow();
    done(r && r.error ? `error:${r.error}` : 'ok');
  } catch (e) {
    done(`error:${(e && e.message) || e}`);
  }
}
if (BG_DEVCAL) bgDevcal(); else boot();
