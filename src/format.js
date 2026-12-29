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

export function isoDate(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function arDate(input) {
  const d = new Date(input);
  return isEn()
    ? `${d.getDate()} ${MONTHS_EN[d.getMonth()]} ${d.getFullYear()}`
    : `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function arShortDate(input) {
  const d = new Date(input);
  return `${d.getDate()} ${isEn() ? MONTHS_EN[d.getMonth()] : MONTHS[d.getMonth()]}`;
}

export function arDay(input) {
  const i = new Date(input).getDay();
  return isEn() ? DAYS_EN[i] : DAYS[i];
}

export function arDateTime(input) {
  const d = new Date(input);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${arShortDate(d)} · ${hh}:${mm}`;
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
