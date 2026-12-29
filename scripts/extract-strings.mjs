// Render every route in EN mode and report Arabic strings that still leak.
// Usage: node scripts/extract-strings.mjs [baseUrl]
const BASE = process.argv[2] || 'http://localhost:3000';

const ADMIN = ['/', '/login', '/app', '/app/patients', '/app/patients/new', '/app/appointments', '/app/reception',
  '/app/visits', '/app/visits/new', '/app/doctors', '/app/staff', '/app/invoices', '/app/lab', '/app/messages', '/app/reports', '/app/settings'];
const AGENT = ['/m/doctor'];
const CLIENT = ['/m/patient'];

async function session(role) {
  const res = await fetch(`${BASE}/login/demo/${role}`, { redirect: 'manual' });
  const cookie = (res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get('set-cookie')])
    .filter(Boolean).map((c) => c.split(';')[0]).join('; ');
  return `${cookie}; lang=en`;
}

async function grab(path, cookie) {
  const res = await fetch(`${BASE}${path}${path.includes('?') ? '&' : '?'}lang=en`, { headers: { cookie }, redirect: 'follow' });
  return res.text();
}

const found = new Map();
function scan(html, path) {
  const texts = [...html.matchAll(/>([^<]+)</g)].map((m) => m[1].trim()).filter((x) => x && /[\u0600-\u06FF]/.test(x));
  const attrs = [...html.matchAll(/\s(title|placeholder|alt|aria-label|data-label|value)="([^"]*)"/g)]
    .map((m) => `[${m[1]}] ${m[2].trim()}`).filter((x) => /[\u0600-\u06FF]/.test(x));
  for (const t of [...texts, ...attrs]) {
    if (!found.has(t)) found.set(t, new Set());
    found.get(t).add(path);
  }
}

const adminCookie = await session('admin');
const agentCookie = await session('agent');
const clientCookie = await session('client');

for (const p of ADMIN) scan(await grab(p, adminCookie), p);
for (const p of AGENT) scan(await grab(p, agentCookie), p);
for (const p of CLIENT) scan(await grab(p, clientCookie), p);

const rows = [...found.entries()].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]));
console.log(`untranslated strings: ${rows.length}`);
for (const [text, paths] of rows) console.log(`${[...paths].length}\t${text}\t${[...paths].join(',')}`);
