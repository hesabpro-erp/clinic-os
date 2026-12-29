import { isEn } from './i18n.js';

const MONTHS_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS_EN = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// A money value is one unit: number and currency are joined by a non-breaking space
// so a tight column can never wrap between them.
export function money(value, currency) {
  const n = Number(value || 0);
  return `${nf.format(n)}\u00a0${currency || (isEn() ? 'EGP' : 'ج')}`;
}

export function money2(value, currency = 'ج') {
  const n = Number(value || 0);
  return `${nf2.format(n)}\u00a0${currency}`;
}

export function num(value) {
  return nf.format(Number(value || 0));
}

export function pct(value) {
  return `${nf.format(Number(value || 0))}%`;
}


// Every stored timestamp is UTC. Render it in the clinic's timezone explicitly,
// never in whatever timezone the host process happens to run in.
export const TZ = 'Africa/Cairo';
const TZ_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short',
});
export function parts(input) {
  const d = input instanceof Date ? input : new Date(input);
  const out = { y: 0, m: 1, d: 1, hh: 0, mm: 0, wd: 0 };
  for (const p of TZ_FMT.formatToParts(d)) {
    if (p.type === 'year') out.y = Number(p.value);
    else if (p.type === 'month') out.m = Number(p.value);
    else if (p.type === 'day') out.d = Number(p.value);
    else if (p.type === 'hour') out.hh = Number(p.value) % 24;
    else if (p.type === 'minute') out.mm = Number(p.value);
    else if (p.type === 'weekday') out.wd = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.value);
  }
  return out;
}

export function isoDate(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function arDate(input) {
  const p = parts(input);
  return isEn()
    ? `${p.d} ${MONTHS_EN[p.m - 1]} ${p.y}`
    : `${p.d} ${MONTHS[p.m - 1]} ${p.y}`;
}

export function arShortDate(input) {
  const p = parts(input);
  return `${p.d} ${isEn() ? MONTHS_EN[p.m - 1] : MONTHS[p.m - 1]}`;
}

export function arDay(input) {
  const i = parts(input).wd;
  return isEn() ? DAYS_EN[i] : DAYS[i];
}

export function arDateTime(input) {
  const p = parts(input);
  const hh = String(p.hh).padStart(2, '0');
  const mm = String(p.mm).padStart(2, '0');
  return `${arShortDate(input)} · ${hh}:${mm}`;
}

export function daysAgo(n) {
  const d = new Date();
  d.setHours(9, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}

export { MONTHS, DAYS };

export function todayIso(offset = 0) {
  const d = new Date();
  d.setHours(9, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function arDayMonth(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return `${d} ${isEn() ? MONTHS_EN[m - 1] : MONTHS[m - 1]}`;
}

export function arWeekday(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  const i = new Date(y, m - 1, d).getDay();
  return isEn() ? DAYS_EN[i] : DAYS[i];
}

// 18:00 -> "6 م"
export function arClock(time) {
  const [h, mm] = String(time).split(':').map(Number);
  const suffix = isEn() ? (h < 12 ? 'AM' : 'PM') : (h < 12 ? 'ص' : 'م');
  const hour = h % 12 === 0 ? 12 : h % 12;
  return mm === 0 ? `${hour} ${suffix}` : `${hour}:${String(mm).padStart(2, '0')} ${suffix}`;
}

export function ageFromYear(year) {
  return new Date().getFullYear() - Number(year);
}

// Arabic counts a noun by its number: one, two, a few (3-10), many (11 and up). A count
// line that prints "2 صف" instead of "صفّان" is wrong to a reader even though both words
// are spelled right, so every number that sits next to a noun goes through here.
export function arCount(n, one, two, few, many) {
  const v = Number(n) || 0;
  if (v === 1) return one;
  if (v === 2) return two;
  if (v >= 3 && v <= 10) return `${v} ${few}`;
  return `${v} ${many}`;
}
