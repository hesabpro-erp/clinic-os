// One dictionary + one helper for both languages.
// Views stay single-source: every rendered page passes through localize().

import BASE_DICT from './i18n.dict.js';
import DATA from './i18n.data.js';

export const AR = 'ar';
export const EN = 'en';

let current = AR;

export function setLang(lang) {
  current = lang === EN ? EN : AR;
  return current;
}
export function getLang() { return current; }
export function isEn() { return current === EN; }

// Arabic source string -> English. Keys are the exact strings used in the views.
export const DICT = { ...BASE_DICT, ...DATA };

// Numeric / templated strings first, then exact phrases. No substring rewriting:
// a string either matches a pattern, matches the dictionary exactly, or stays as is.
const tr = (x) => DICT[String(x).trim()] || String(x).trim();
const MONTH_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const CHANNEL = { 'اتصال': 'Call', 'واتساب': 'WhatsApp', 'الموقع': 'Website' };
const HELD_EN = [
  [/^(\d+) فاتورة$/, (n) => `${n} invoices`],
  [/^(\d+) فواتير$/, (n) => `${n} invoices`],
  [/^فاتورة واحدة$/, () => '1 invoice'],
  [/^فاتورتين$/, () => '2 invoices'],
  [/^(\d+) تحليل معملي$/, (n) => `${n} lab tests`],
  [/^(\d+) تحاليل معملية$/, (n) => `${n} lab tests`],
  [/^تحليل معملي واحد$/, () => '1 lab test'],
  [/^تحليلين معمليين$/, () => '2 lab tests'],
];
function heldPhrase(text) {
  for (const [re, rep] of HELD_EN) {
    const m = text.trim().match(re);
    if (m) return rep(...m.slice(1));
  }
  return text;
}

const WHY_EN = {
  'الفواتير لازم تفضل محفوظة': 'invoices have to be kept',
  'التحاليل لازم تفضل في سجل المريض': 'lab tests have to stay in the patient record',
};
function whyPhrase(text) {
  const core = text.trim().replace(/^و/, '');
  return WHY_EN[core] || core;
}

const ARW = '[\u0600-\u06FF][\u0600-\u06FF ]*';

const NUM_UNITS = {
  'فاتورة': 'invoices',
  'فواتير': 'invoices',
  'موعد': 'appointments',
  'مواعيد': 'appointments',
  'زيارة': 'visits',
  'زيارات': 'visits',
  'طلب': 'requests',
  'طلبات': 'requests',
  'رسالة': 'messages',
  'رسائل': 'messages',
  'حساب': 'accounts',
  'حسابات': 'accounts',
  'حجز': 'bookings',
  'حجوزات': 'bookings',
  'تقييم': 'reviews',
  'تقييمات': 'reviews',
  'عميل مسجل': 'registered customers',
  'عملاء مسجلين': 'registered customers',
  'تحليل معملي': 'lab tests',
  'تحاليل معملية': 'lab tests',
};

export const PATTERNS = [
  // a number next to a noun: Arabic picks the noun form from the number, English does not
  [/^(\d+) (تحاليل معملية|عملاء مسجلين|تحليل معملي|عميل مسجل|تقييمات|فاتورة|فواتير|مواعيد|زيارات|حسابات|حجوزات|زيارة|طلبات|رسالة|رسائل|تقييم|موعد|حساب|طلب|حجز)$/, (m, n, unit) => `${n} ${NUM_UNITS[unit]}`],
  // the pager's position line
  [/^صفحة (\d+) من (\d+)$/, (m, page, pages) => `Page ${page} of ${pages}`],
  // the list cap, read at the top of the card: "· عرض 24 من 31"
  [/^· عرض (\d+) من (\d+)$/, (m, shown, total) => `· Showing ${shown} of ${total}`],
  // The refusal lists everything holding the file; each count and each reason is
  // translated on its own so the sentence keeps its meaning in English.
  [/^مش ممكن نحذف ملف (.+): عليه (.+)، (.+)\. استخدم أرشفة الملف بدل الحذف\.$/, (m, name, held, why) =>
    `Cannot delete ${tr(name)}: the file has ${held.split(/ و(?=\d|فواتير|فاتورة|تحاليل|تحليل)/).map(heldPhrase).join(' and ')}, ${why.split(' و').map(whyPhrase).join(' and ')}. Archive the file instead.`],
  [/^تم أرشفة ملف (.+) — الفواتير والزيارات محفوظة$/, (m, name) => `Archived ${tr(name)} — invoices and visits are kept.`],
  [/^تم حذف ملف (.+)$/, (m, name) => `Deleted ${tr(name)}.`],
  [/^(\d+) · (ذكر|أنثى)$/, (m, n, g) => `${n} · ${g === 'ذكر' ? 'Male' : 'Female'}`],
  [/^(\d+) سنة خبرة$/, (m, n) => `${n} years experience`],
  [/^(\d+) (موعد|زيارة|فاتورة|مريض|طلب|رسالة|حساب)$/, (m, n, unit) =>
    `${n} ${{ موعد: 'appointments', زيارة: 'visits', فاتورة: 'invoices', مريض: 'patients', طلب: 'requests', رسالة: 'messages', حساب: 'accounts' }[unit]}`],
  [/^(\d+) نتائج جاهزة$/, (m, n) => `${n} results ready`],
  [/^(\d+) (يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر) · (\d+) موعد$/, (m, d, mon, n) =>
    `${d} ${MONTH_EN[AR_MONTHS.indexOf(mon)]} · ${n} appointments`],
  [/^(\d+) (January|February|March|April|May|June|July|August|September|October|November|December) · (\d+) موعد$/, (m, d, mon, n) =>
    `${d} ${mon} · ${n} appointments`],
  [/^([\d,]+) زيارة مكتملة من ([\d,]+) موعد$/, (m, a, b) => `${a} completed visits out of ${b} appointments`],
  [/^(السبت|الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة) - (السبت|الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة) · (\d+) ص إلى (\d+) م$/, (m, a, b, h1, h2) =>
    `${tr(a)} – ${tr(b)} · ${h1} am to ${h2} pm`],
  [/^(\d+) من (\d+) مريض$/, (m, a, b) => `${a} of ${b} patients`],
  [/^(\d+) من (\d+)$/, (m, a, b) => `${a} of ${b}`],
  [/^· (\d+) زيارة$/, (m, n) => `· ${n} visits`],
  [/^· (.+)$/, (m, x) => `· ${tr(x)}`],
  [/^([\d,]+) EGP · (\d+) فاتورة$/, (m, a, b) => `${a} EGP · ${b} invoices`],
  [/^إجمالي ([\d,]+) EGP · محصّل ([\d,]+) EGP$/, (m, a, b) => `Total ${a} EGP · collected ${b} EGP`],
  [/^إجمالي ([\d,]+)$/, (m, a) => `Total ${a}`],
  [/^(د\. [\u0600-\u06FF ]+) — ([\u0600-\u06FF ]+) — (\d+) EGP$/, (m, doc, sp, fee) => `${tr(doc)} — ${tr(sp)} — ${fee} EGP`],
  [/^(د\. [\u0600-\u06FF ]+) · ([\u0600-\u06FF ]+)$/, (m, doc, sp) => `${tr(doc)} · ${tr(sp)}`],
  [/^([\u0600-\u06FF ]+) · غرفة (\d+)$/, (m, sp, n) => `${tr(sp)} · Room ${n}`],
  [/^([\u0600-\u06FF ]+) · ([\u0600-\u06FF ]+)$/, (m, a, b) => `${tr(a)} · ${tr(b)}`],
  [/^([\u0600-\u06FF ]+) (\d{1,2}:\d{2})$/, (m, sp, t) => `${tr(sp)} ${t}`],
  [/^(اتصال|واتساب|الموقع) · (\d{4} \d{3} \d{4})$/, (m, ch, phone) => `${CHANNEL[ch]} · ${phone}`],
  [/^([\u0600-\u06FF ]+) — (\d{4} \d{3} \d{4})$/, (m, name, phone) => `${tr(name)} — ${phone}`],
  [/^عرض (\d+) من (\d+) مريض$/, (m, a, b) => `Showing ${a} of ${b} patients`],
  [/^(\d+) زيارة مكتملة من (\d+) موعد$/, (m, a, b) => `${a} completed visits out of ${b} appointments`],
];

function matchPattern(text) {
  for (const [re, rep] of PATTERNS) {
    const m = text.match(re);
    if (m) return text.replace(re, typeof rep === 'function' ? rep(...m) : rep);
  }
  return null;
}

const AR_RE = /[\u0600-\u06FF]/;

function translateText(text) {
  if (!text || !AR_RE.test(text)) return text;
  const lead = (text.match(/^\s*/) || [''])[0];
  const trail = (text.match(/\s*$/) || [''])[0];
  const core = text.trim().replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');
  if (!core) return text;
  if (DICT[core]) return lead + DICT[core] + trail;
  const pat = matchPattern(core);
  if (pat) return lead + pat + trail;
  return text;
}

const ATTRS = ['title', 'placeholder', 'alt', 'aria-label', 'data-label', 'value', 'content'];

function translateAttrs(tag) {
  return tag.replace(/\s(title|placeholder|alt|aria-label|data-label|value|content)="([^"]*)"/g, (m, name, val) => {
    if (!AR_RE.test(val)) return m;
    return ` ${name}="${translateText(val)}"`;
  });
}

// Add data-label to every td so tables can become stacked cards on phones.
function labelTables(html) {
  return html.replace(/<table\b[^>]*>[\s\S]*?<\/table>/g, (table) => {
    const heads = [...table.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((m) =>
      m[1].replace(/<[^>]+>/g, '').trim());
    if (!heads.length) return table;
    let rowIndex = 0;
    return table.replace(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/g, (body, inner) => {
      const rows = inner.replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g, (tr, cells) => {
        let i = 0;
        const newCells = cells.replace(/<td\b([^>]*)>/g, (m, attrs) => {
          const label = heads[i++] || '';
          if (!label || /data-label=/.test(attrs)) return m;
          return `<td${attrs} data-label="${label}">`;
        });
        rowIndex++;
        return `<tr${tr.match(/^<tr\b([^>]*)>/)[1]}>${newCells}</tr>`;
      });
      return `<tbody${body.match(/^<tbody\b([^>]*)>/)[1]}>${rows}</tbody>`;
    });
  });
}

// Translate every text node and the user-facing attributes; leaves markup intact.
export function localize(html, lang = current) {
  if (lang !== EN) return labelTables(html);
  const out = html
    .replace(/<script\b[\s\S]*?<\/script>/g, (m) => m)
    .replace(/>([^<]+)</g, (m, text) => `>${translateText(text)}<`)
    .replace(/<[^>]+>/g, (tag) => translateAttrs(tag));
  return labelTables(out);
}

// The English form of a stored string, exactly as the page would print it in English.
// Search uses it so a name read off the screen can be found by typing it.
export function englishOf(text) {
  if (!text) return '';
  const core = String(text).trim();
  if (!core) return '';
  if (DICT[core]) return DICT[core];
  return matchPattern(core) || core;
}

export function t(key) {
  if (current === EN) return DICT[key] ?? key;
  return key;
}

// Reverse map for the audit script: every Arabic string still visible in EN mode.
export function untranslated(html) {
  const found = new Set();
  html.replace(/>([^<]+)</g, (m, text) => {
    if (AR_RE.test(text)) found.add(text.trim().slice(0, 80));
    return m;
  });
  html.replace(/\s(title|placeholder|alt|aria-label|data-label)="([^"]*)"/g, (m, name, val) => {
    if (AR_RE.test(val)) found.add(`[${name}] ${val.slice(0, 60)}`);
    return m;
  });
  return [...found];
}

// Extra patterns for seeded data combinations (time · patient · doctor, room, fee).
PATTERNS.unshift(
  [/^هتحذف (المستخدم|ملف المريض) (.+)؟$/, (m, kind, label) => `Delete ${kind === 'المستخدم' ? 'the user' : 'the patient record'} ${tr(label)}?`],
  [/^(\d{1,2}) (يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)$/, (m, d, mon) => `${d} ${MONTH_EN[AR_MONTHS.indexOf(mon)]}`],
  [/^(د\. [\u0600-\u06FF ]+) · ([\u0600-\u06FF ]+) · (\d{1,2}:\d{2})$/, (m, d, sp, t) => `${tr(d)} · ${tr(sp)} · ${t}`],
  [/^(\d{1,2}:\d{2}) · ([\u0600-\u06FF ]+) · (د\. [\u0600-\u06FF ]+)$/, (m, t, n, d) => `${t} · ${tr(n)} · ${tr(d)}`],
  [/^جدول اليوم — (\d+) موعد$/, (m, n) => `Today’s schedule — ${n} appointments`],
  [/^إجمالي ([\d,]+) موعد$/, (m, n) => `Total ${n} appointments`],
  [/^([\u0600-\u06FF ]+) · (\d+) EGP$/, (m, k, fee) => `${tr(k)} · ${fee} EGP`],
  [/^غرفة (\d+)$/, (m, n) => `Room ${n}`],
);
