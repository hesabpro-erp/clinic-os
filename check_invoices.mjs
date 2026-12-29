// The invoices list was capped at 40 with nothing on the page saying so. This checks
// the count line, the page cut, the pager's links and its ends, in both languages.
import { spawn } from 'node:child_process';

const PORT = Number(process.env.PORT || 3222);
const BASE = `http://127.0.0.1:${PORT}`;
const jar = new Map();
const results = [];
const record = (name, pass, detail = '') => results.push({ name, pass: !!pass, detail });

async function req(path, { method = 'GET', body, lang } = {}) {
  if (lang) jar.set('lang', lang);
  const headers = {};
  if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
  if (body) headers['content-type'] = 'application/x-www-form-urlencoded';
  const res = await fetch(BASE + path, { method, headers, body, redirect: 'manual' });
  for (const raw of res.headers.getSetCookie()) { const [p] = raw.split(';'); const i = p.indexOf('='); jar.set(p.slice(0, i), p.slice(i + 1)); }
  return { status: res.status, location: res.headers.get('location'), text: await res.text() };
}

const rowsOf = (html) => {
  const body = (/<tbody>([\s\S]*?)<\/tbody>/.exec(html) || ['', ''])[1];
  return [...body.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => (/class="cell-strong"[^>]*>([^<]*)</.exec(m[1]) || ['', ''])[1]);
};
const countLine = (html) => {
  const m = /(?:عرض|Showing) ([\d,]+) (?:من|of) ([\d,]+)/.exec(html);
  return m ? { shown: Number(m[1].replace(/,/g, '')), total: Number(m[2].replace(/,/g, '')) } : null;
};
const pagerOf = (html) => {
  const m = /<nav class="pager"[\s\S]*?<\/nav>/.exec(html);
  if (!m) return null;
  const page = /صفحة (\d+) من (\d+)|Page (\d+) of (\d+)/.exec(m[0]);
  return {
    html: m[0],
    page: page ? Number(page[1] || page[3]) : null,
    pages: page ? Number(page[2] || page[4]) : null,
    links: [...m[0].matchAll(/href="([^"]*)"/g)].map((x) => x[1].replace(/&amp;/g, '&')),
    prevOff: /page-step is-off[^>]*>السابق|page-step is-off[^>]*>Previous/.test(m[0]),
    nextOff: /page-step is-off[^>]*>التالي|page-step is-off[^>]*>Next/.test(m[0]),
  };
};

async function main() {
  const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'pipe'] });
  server.stderr.on('data', (d) => { const t = String(d); if (!/Experimental|trace-warnings/.test(t)) process.stderr.write(t); });
  await Promise.race([
    new Promise((r) => server.stdout.on('data', (d) => { if (/running|listen/i.test(String(d))) r(); })),
    new Promise((r) => setTimeout(r, 6000)),
  ]);

  try {
    const login = await req('/login', { method: 'POST', body: 'email=admin%40clinicos.app&password=admin1234' });
    record('login', login.status === 302, `${login.status} ${login.location}`);

    const first = await req('/app/invoices', { lang: 'ar' });
    const line = countLine(first.text);
    const rows = rowsOf(first.text);
    const pager = pagerOf(first.text);
    const total = line ? line.total : 0;
    const pages = Math.max(1, Math.ceil(total / 40));

    record('the page states a total', !!line, JSON.stringify(line));
    record('it says how many of that total it shows', line && line.shown === 40, JSON.stringify(line));
    record('the table holds the rows it claims', rows.length === (line ? line.shown : -1), `${rows.length} rows`);
    record('a pager is present', !!pager);
    record('the pager knows the page count', pager && pager.pages === pages, JSON.stringify(pager && { page: pager.page, pages: pager.pages }));
    record('previous is off on page 1', pager && pager.prevOff);
    record('pager links carry the language', pager && pager.links.every((l) => l.includes('lang=')), pager ? pager.links.join(' ') : '');

    const second = await req('/app/invoices?page=2', { lang: 'ar' });
    const rows2 = rowsOf(second.text);
    record('page 2 starts where page 1 stopped', rows2.length === 40 && !rows2.some((id) => rows.includes(id)), `${rows2.length} rows, overlap ${rows2.filter((id) => rows.includes(id)).length}`);
    record('page 2 says so', countLine(second.text) && countLine(second.text).shown === 40, JSON.stringify(countLine(second.text)));

    const last = await req(`/app/invoices?page=${pages}`, { lang: 'ar' });
    const lastRows = rowsOf(last.text);
    const lastPager = pagerOf(last.text);
    record('the last page holds the rest', lastRows.length === total - 40 * (pages - 1), `${lastRows.length} of ${total}`);
    record('next is off on the last page', lastPager && lastPager.nextOff);
    record('the last page says which page it is', lastPager && lastPager.page === pages, JSON.stringify(lastPager && lastPager.page));

    const past = await req('/app/invoices?page=999', { lang: 'ar' });
    record('page 999 clamps to the last page', pagerOf(past.text) && pagerOf(past.text).page === pages, JSON.stringify(pagerOf(past.text) && pagerOf(past.text).page));
    for (const zero of ['0', '-3', 'abc']) {
      const page = await req(`/app/invoices?page=${zero}`, { lang: 'ar' });
      record(`page=${zero} lands on page 1`, pagerOf(page.text) && pagerOf(page.text).page === 1, JSON.stringify(pagerOf(page.text) && pagerOf(page.text).page));
    }

    const en = await req('/app/invoices?lang=en', { lang: 'en' });
    const enLine = /Showing ([\d,]+) of ([\d,]+)/.exec(en.text);
    record('the count line is English in English', !!enLine, enLine ? enLine[0] : 'missing');
    record('the pager is English in English', /Page 1 of \d+/.test(en.text) && /Previous/.test(en.text) && /Next/.test(en.text), (en.text.match(/page-now[^>]*>([^<]*)</) || [])[1] || 'none');
    // the language switch names its language in its own script on purpose, and a
    // field's value is the record itself, so both are out of scope for this scan
    const stripped = en.text
      .replace(/<span class="lang-switch"[\s\S]*?<\/span>/g, '')
      .replace(/value="[^"]*"/g, '');
    const leaks = (stripped.match(/[\u0600-\u06FF]+/g) || []).slice(0, 5);
    record('no Arabic left on the English page', leaks.length === 0, leaks.join(' '));
  } finally {
    server.kill('SIGKILL');
  }

  const failed = results.filter((r) => !r.pass);
  if (process.env.VERBOSE) for (const r of results) console.log(`${r.pass ? 'ok  ' : 'FAIL'}  ${r.name}  ${r.detail}`);
  else for (const r of failed) console.log(`FAIL  ${r.name}  ${r.detail}`);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
