import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { one, all, run, getSetting, isSeeded, migrateEnumCodes, clearDemoCopy } from './src/db.js';
import { seed } from './src/seed.js';
import { verifyPassword, hashPassword, signSession, readSession } from './src/auth.js';
import * as q from './src/queries.js';
import { APPT_STATUS, label } from './src/enums.js';
import { landingPage } from './src/views/landing.js';
import { setLang } from './src/i18n.js';
import { loginPage } from './src/views/login.js';
import { doc } from './src/views/layout.js';
import * as admin from './src/views/admin.js';
import { doctorAppPage, patientAppPage } from './src/views/mobile.js';
import { todayIso } from './src/format.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);

if (!isSeeded()) {
  seed();
  console.log('seeded the database');
}

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
};


// Failures render a page, never a database string. The exception is logged here and
// the operator gets a sentence in the language of the page.
function failurePage(res, { status = 500, heading = 'حدث خطأ', sentence = 'حصل خطأ غير متوقع، ومفيش حاجة اتغيرت. جرّب تاني أو ارجع للصفحة الرئيسية.' } = {}) {
  sendHtml(
    res,
    doc({
      title: `${heading} · Clinic OS`,
      body: `<div style="min-height:100vh;display:grid;place-items:center;text-align:center;padding:30px">
        <div><h1 style="font-size:30px;margin-bottom:10px">${heading}</h1>
        <p style="color:#64748b;margin:0 0 18px;max-width:420px">${sentence}</p>
        <a class="btn" href="/">الرئيسية</a></div></div>`,
    }),
    status
  );
}

// Arabic counts a thing by its number: one, two, a few, many. The refusal names what is
// holding the record, so the number has to read as Arabic, not as a digit with a noun.
function arCount(n, one, two, few, many) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

function joinAr(parts) {
  if (parts.length <= 1) return parts[0] || '';
  return `${parts.slice(0, -1).join('، ')} و${parts[parts.length - 1]}`;
}

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function currentUser(req) {
  const token = parseCookies(req.headers.cookie || '').co_session;
  const session = readSession(token);
  if (!session) return null;
  return one('SELECT * FROM users WHERE id = ?', session.uid) || null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) req.destroy();
    });
    req.on('end', () => resolve(new URLSearchParams(raw)));
    req.on('error', reject);
  });
}

function redirect(res, location, headers = {}) {
  res.writeHead(302, { Location: location, ...headers });
  res.end();
}

function sendHtml(res, html, status = 200) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

function serveStatic(req, res, pathname) {
  const rel = pathname.replace(/^\/+/, '');
  const file = path.join(PUBLIC_DIR, rel);
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
  const ext = path.extname(file);
  const body = fs.readFileSync(file);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.woff2' ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
    'Content-Length': body.length,
  });
  res.end(body);
  return true;
}

function homeFor(user) {
  if (!user) return '/login';
  if (user.role === 'staff') return '/m/doctor';
  if (user.role === 'patient') return '/m/patient';
  return '/app';
}

function setSession(res, user) {
  const token = signSession({ uid: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 });
  return `co_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`;
}

function nextInvoiceNo() {
  const n = one('SELECT coalesce(max(id),0) AS m FROM invoices').m;
  return `INV-${1000 + n + 1}`;
}

function nextQueue(doctorId, day) {
  const n = one('SELECT coalesce(max(queue_no),0) AS m FROM appointments WHERE doctor_id = ? AND day = ?', doctorId, day).m;
  return n + 1;
}

function completeVisit({ appointmentId, diagnosis, prescription }) {
  const appt = one('SELECT * FROM appointments WHERE id = ?', appointmentId);
  if (!appt) return { ok: false, error: 'الموعد غير موجود' };
  if (!diagnosis || !prescription) return { ok: false, error: 'اكتب التشخيص والوصفة' };
  const now = new Date().toISOString();
  const v = run(
    'INSERT INTO visits (appointment_id, patient_id, doctor_id, diagnosis, prescription, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    appt.id,
    appt.patient_id,
    appt.doctor_id,
    diagnosis,
    prescription,
    '',
    now
  );
  const visitId = Number(v.lastInsertRowid);
  run(
    'INSERT INTO invoices (invoice_no, patient_id, visit_id, total, paid, status, method, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    nextInvoiceNo(),
    appt.patient_id,
    visitId,
    appt.fee,
    0,
    'unpaid',
    'credit',
    now
  );
  run("UPDATE appointments SET status = 'completed' WHERE id = ?", appt.id);
  const patient = one('SELECT name FROM patients WHERE id = ?', appt.patient_id);
  return { ok: true, patient: patient.name };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  // A mangled link must land on the 404 page, not throw before the handler can answer.
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    pathname = url.pathname;
  }
  const msg = url.searchParams.get('msg') || '';
  const err = url.searchParams.get('err') || '';

  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, appointments: one('SELECT count(*) AS n FROM appointments').n }));
    return;
  }

  if (serveStatic(req, res, pathname)) return;

  const cookies = parseCookies(req.headers.cookie || '');
  const langParam = url.searchParams.get('lang');
  const lang = langParam === 'en' || langParam === 'ar' ? langParam : cookies.lang === 'en' ? 'en' : 'ar';
  setLang(lang);

  if (pathname.startsWith('/lang/')) {
    const code = pathname.split('/')[2] === 'en' ? 'en' : 'ar';
    const next = url.searchParams.get('next') || '/';
    redirect(res, next.startsWith('/') ? next : '/', { 'Set-Cookie': `lang=${code}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 365}` });
    return;
  }

  const user = currentUser(req);

  try {
    if (pathname === '/' && req.method === 'GET') {
      sendHtml(
        res,
        landingPage({ kpis: q.todayKpis(), series: q.dailySeries(14), featured: q.featuredToday() })
      );
      return;
    }

    if (pathname === '/login' && req.method === 'GET') {
      if (user) return redirect(res, homeFor(user));
      sendHtml(res, loginPage({ kpis: q.todayKpis(), next: url.searchParams.get('next') || '' }));
      return;
    }

    if (pathname === '/login' && req.method === 'POST') {
      const body = await readBody(req);
      const email = String(body.get('email') || '').trim().toLowerCase();
      const password = String(body.get('password') || '');
      const found = one('SELECT * FROM users WHERE lower(email) = ?', email);
      if (!found || !verifyPassword(password, found.password_hash)) {
        sendHtml(res, loginPage({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', kpis: q.todayKpis() }), 401);
        return;
      }
      const target = body.get('next') || homeFor(found);
      redirect(res, target, { 'Set-Cookie': setSession(res, found) });
      return;
    }

    if (pathname.startsWith('/login/demo/') && req.method === 'GET') {
      if (process.env.DISABLE_QUICK_LOGIN === '1') return redirect(res, '/login');
      const role = pathname.split('/').pop();
      const target = one('SELECT * FROM users WHERE role = ?', role);
      if (!target) return redirect(res, '/login');
      const nextPath = url.searchParams.get('next');
      const dest = nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : homeFor(target);
      redirect(res, dest, { 'Set-Cookie': setSession(res, target) });
      return;
    }

    if (pathname === '/logout') {
      redirect(res, '/', { 'Set-Cookie': 'co_session=; Path=/; HttpOnly; Max-Age=0' });
      return;
    }

    // ---------------- Clinic dashboard ----------------
    if (pathname.startsWith('/app')) {
      if (!user) return redirect(res, `/login?next=${encodeURIComponent(pathname)}`);
      if (user.role !== 'admin') return redirect(res, homeFor(user));

      if (pathname === '/app') {
        sendHtml(
          res,
          admin.dashboardPage({
            user,
            kpis: q.todayKpis(),
            series: q.dailySeries(14),
            featured: q.featuredToday(),
            flash: msg,
          })
        );
        return;
      }

      if (pathname === '/app/patients') {
        sendHtml(
          res,
          admin.patientsPage({
            user,
            patients: q.patientsList(),
            stats: q.patientStats(),
            query: url.searchParams.get('q') || '',
            page: Number(url.searchParams.get('page') || 1),
            flash: msg,
            error: err,
          })
        );
        return;
      }

      if (pathname === '/app/confirm' && req.method === 'GET') {
        const kind = url.searchParams.get('kind') === 'user' ? 'user' : 'patient';
        const id = Number(url.searchParams.get('id') || 0);
        const row = kind === 'user' ? one('SELECT * FROM users WHERE id = ?', id) : one('SELECT * FROM patients WHERE id = ?', id);
        if (!row) { redirect(res, kind === 'user' ? '/app/staff' : '/app/patients'); return; }
        const action = url.searchParams.get('action') === 'archive' ? 'archive' : 'delete';
        sendHtml(res, admin.confirmDeletePage({ user, kind, row, action }));
        return;
      }
      if (pathname === '/app/staff' && req.method === 'GET') {
        sendHtml(res, admin.staffPage({ user, staff: q.staffList(), counts: q.staffCounts(), flash: msg, error: err }));
        return;
      }
      if (pathname === '/app/staff' && req.method === 'POST') {
        const b = await readBody(req);
        const name = String(b.get('name') || '').trim();
        const email = String(b.get('email') || '').trim().toLowerCase();
        const password = String(b.get('password') || '');
        const role = ['admin', 'staff', 'patient'].includes(String(b.get('role'))) ? String(b.get('role')) : 'staff';
        if (!name || !email || password.length < 6) {
          redirect(res, '/app/staff?err=' + encodeURIComponent('الاسم والبريد وكلمة مرور 6 أحرف مطلوبين'));
          return;
        }
        if (one('SELECT id FROM users WHERE lower(email) = ?', email)) {
          redirect(res, '/app/staff?err=' + encodeURIComponent('البريد مستخدم بالفعل'));
          return;
        }
        run('INSERT INTO users (name, email, password_hash, role, job_title) VALUES (?, ?, ?, ?, ?)',
          name, email, hashPassword(password), role, String(b.get('job_title') || 'فريق العيادة'));
        redirect(res, '/app/staff?msg=' + encodeURIComponent(`تمت إضافة ${name} — يقدر يدخل بكلمة المرور دي فورًا`));
        return;
      }
      if (pathname === '/app/staff/delete' && req.method === 'POST') {
        const b = await readBody(req);
        const id = Number(b.get('id') || 0);
        const target = one('SELECT * FROM users WHERE id = ?', id);
        if (!target) { redirect(res, '/app/staff?err=' + encodeURIComponent('المستخدم غير موجود')); return; }
        const reasons = [];
        if (target.id === user.id) reasons.push('ده حسابك الحالي اللي داخل بيه دلوقتي');
        if (target.role === 'admin' && one("SELECT count(*) AS n FROM users WHERE role = 'admin'").n <= 1) {
          reasons.push('ولازم يفضل مدير واحد على الأقل');
        }
        if (reasons.length) {
          redirect(res, '/app/staff?err=' + encodeURIComponent(`مش ممكن نحذف ${target.name}: ${joinAr(reasons)}.`));
          return;
        }
        run('DELETE FROM users WHERE id = ?', id);
        redirect(res, '/app/staff?msg=' + encodeURIComponent(`تم حذف ${target.name}`));
        return;
      }
      if (pathname === '/app/patients/delete' && req.method === 'POST') {
        const b = await readBody(req);
        const id = Number(b.get('id') || 0);
        const target = one('SELECT * FROM patients WHERE id = ?', id);
        if (!target) {
          redirect(res, '/app/patients?err=' + encodeURIComponent('الملف غير موجود'));
          return;
        }
        // Everything that holds this file is counted before the refusal is written, so the
        // operator hears about all of it once instead of discovering a second blocker after
        // fixing the first.
        const inv = one('SELECT count(*) AS n FROM invoices WHERE patient_id = ?', id).n;
        const lab = one('SELECT count(*) AS n FROM lab_tests WHERE patient_id = ?', id).n;
        const held = [];
        const why = [];
        if (inv > 0) {
          held.push(arCount(inv, 'فاتورة واحدة', 'فاتورتين', 'فواتير', 'فاتورة'));
          why.push('الفواتير لازم تفضل محفوظة');
        }
        if (lab > 0) {
          held.push(arCount(lab, 'تحليل معملي واحد', 'تحليلين معمليين', 'تحاليل معملية', 'تحليل معملي'));
          why.push('التحاليل لازم تفضل في سجل المريض');
        }
        if (held.length) {
          const whyText = why.length > 1 ? joinAr(why) : `و${why[0]}`;
          redirect(res, '/app/patients?err=' + encodeURIComponent(`مش ممكن نحذف ملف ${target.name}: عليه ${joinAr(held)}، ${whyText}. استخدم أرشفة الملف بدل الحذف.`));
          return;
        }
        run('DELETE FROM appointments WHERE patient_id = ?', id);
        run('DELETE FROM visits WHERE patient_id = ?', id);
        run('DELETE FROM patients WHERE id = ?', id);
        redirect(res, '/app/patients?msg=' + encodeURIComponent(`تم حذف ملف ${target.name}`));
        return;
      }

      if (pathname === '/app/patients/archive' && req.method === 'POST') {
        const b = await readBody(req);
        const id = Number(b.get('id') || 0);
        const target = one('SELECT * FROM patients WHERE id = ?', id);
        if (!target) {
          redirect(res, '/app/patients?err=' + encodeURIComponent('الملف غير موجود'));
          return;
        }
        run('UPDATE patients SET archived = 1 WHERE id = ?', id);
        redirect(res, '/app/patients?msg=' + encodeURIComponent(`تم أرشفة ملف ${target.name} — الفواتير والزيارات محفوظة`));
        return;
      }
      if (pathname === '/app/patients/new' && req.method === 'POST') {
        const body = await readBody(req);
        const name = String(body.get('name') || '').trim();
        const phone = String(body.get('phone') || '').trim();
        if (!name || !phone) {
          redirect(res, `/app/patients?err=${encodeURIComponent('الاسم والتليفون مطلوبين')}`);
          return;
        }
        run(
          'INSERT INTO patients (name, phone, gender, birth_year, city, blood, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          name,
          phone,
          String(body.get('gender')) === 'female' ? 'female' : 'male',
          Number(body.get('birth_year') || 1995),
          String(body.get('city') || 'أسيوط'),
          String(body.get('blood') || 'O+'),
          String(body.get('notes') || ''),
          new Date().toISOString()
        );
        redirect(res, `/app/patients?msg=${encodeURIComponent(`تم إضافة ${name} لملفات المرضى`)}`);
        return;
      }

      if (pathname === '/app/appointments') {
        const day = url.searchParams.get('day') || todayIso();
        sendHtml(
          res,
          admin.appointmentsPage({
            user,
            rows: q.appointmentsFor(day),
            stats: q.appointmentStats(),
            day,
            flash: msg,
          })
        );
        return;
      }

      if (pathname === '/app/appointments/status' && req.method === 'POST') {
        const body = await readBody(req);
        const status = String(body.get('status') || '');
        if (!['confirmed', 'waiting', 'completed', 'cancelled', 'no_show'].includes(status)) {
          redirect(res, '/app/appointments');
          return;
        }
        run('UPDATE appointments SET status = ? WHERE id = ?', status, Number(body.get('id')));
        redirect(res, `/app/appointments?msg=${encodeURIComponent(`تم تحديث حالة الموعد إلى ${label(APPT_STATUS, status)}`)}`);
        return;
      }

      if (pathname === '/app/reception') {
        sendHtml(
          res,
          admin.receptionPage({
            user,
            queue: q.waitingQueue(),
            stats: q.appointmentStats(),
            patients: q.patientsList(),
            doctors: q.doctorsList(),
            flash: msg,
            error: err,
          })
        );
        return;
      }

      if (pathname === '/app/reception/book' && req.method === 'POST') {
        const body = await readBody(req);
        const doctorId = Number(body.get('doctor_id'));
        const patientId = Number(body.get('patient_id'));
        const time = String(body.get('time') || '17:00');
        const doctor = one('SELECT * FROM doctors WHERE id = ?', doctorId);
        if (!doctor || !patientId) {
          redirect(res, `/app/reception?err=${encodeURIComponent('اختر المريض والطبيب')}`);
          return;
        }
        const day = todayIso();
        run(
          'INSERT INTO appointments (patient_id, doctor_id, day, time, kind, status, queue_no, fee, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          patientId,
          doctorId,
          day,
          time,
          String(body.get('kind') || 'exam'),
          'confirmed',
          nextQueue(doctorId, day),
          doctor.fee,
          '',
          new Date().toISOString()
        );
        const patient = one('SELECT name FROM patients WHERE id = ?', patientId);
        redirect(res, `/app/reception?msg=${encodeURIComponent(`تم حجز موعد لـ ${patient.name} الساعة ${time} مع ${doctor.name}`)}`);
        return;
      }

      if (pathname === '/app/visits') {
        sendHtml(
          res,
          admin.visitsPage({
            user,
            visits: { rows: q.visitsList(20), total: one('SELECT count(*) AS n FROM visits').n },
            queue: q.waitingQueue(),
            todayCount: q.visitsToday(),
            flash: msg,
            error: err,
          })
        );
        return;
      }

      if (pathname === '/app/visits/new' && req.method === 'POST') {
        const body = await readBody(req);
        const result = completeVisit({
          appointmentId: Number(body.get('appointment_id')),
          diagnosis: String(body.get('diagnosis') || '').trim(),
          prescription: String(body.get('prescription') || '').trim(),
        });
        redirect(
          res,
          result.ok
            ? `/app/visits?msg=${encodeURIComponent(`تم حفظ زيارة ${result.patient} وإصدار الفاتورة`)}`
            : `/app/visits?err=${encodeURIComponent(result.error)}`
        );
        return;
      }

      if (pathname === '/app/doctors') {
        sendHtml(res, admin.doctorsPage({ user, doctors: q.doctorsList(), stats: q.doctorStats(), flash: msg }));
        return;
      }

      if (pathname === '/app/invoices') {
        sendHtml(
          res,
          admin.invoicesPage({
            user,
            invoices: q.invoicesList(),
            summary: q.invoiceSummary(),
            page: Number(url.searchParams.get('page') || 1),
            flash: msg,
          })
        );
        return;
      }

      if (pathname === '/app/lab') {
        sendHtml(res, admin.labPage({ user, tests: q.labList(30), summary: q.labSummary(), flash: msg }));
        return;
      }

      if (pathname === '/app/lab/ready' && req.method === 'POST') {
        const body = await readBody(req);
        const id = Number(body.get('id'));
        const test = one('SELECT * FROM lab_tests WHERE id = ?', id);
        if (test) {
          run(
            "UPDATE lab_tests SET status = 'ready', result = ?, ready_at = ? WHERE id = ?",
            `تم رفع نتيجة ${test.test} — ضمن المعدل الطبيعي`,
            new Date().toISOString(),
            id
          );
        }
        redirect(res, `/app/lab?msg=${encodeURIComponent('تم تحديث حالة التحليل إلى جاهز')}`);
        return;
      }

      if (pathname === '/app/messages') {
        sendHtml(res, admin.messagesPage({ user, messages: q.messagesList(12), summary: q.messageSummary(), flash: msg }));
        return;
      }

      if (pathname === '/app/messages/reply' && req.method === 'POST') {
        const body = await readBody(req);
        run("UPDATE messages SET status = 'replied' WHERE id = ?", Number(body.get('id')));
        redirect(res, `/app/messages?msg=${encodeURIComponent('تم تسجيل الرد على الرسالة')}`);
        return;
      }

      if (pathname === '/app/reports') {
        sendHtml(
          res,
          admin.reportsPage({
            user,
            series: q.dailySeries(14),
            byDoctor: q.revenueByDoctor(),
            diagnoses: q.topDiagnoses(6),
            paymentMix: q.paymentMix(),
            attendance: q.attendanceStats(),
            kpis: q.todayKpis(),
          })
        );
        return;
      }

      if (pathname === '/app/settings' && req.method === 'GET') {
        sendHtml(res, admin.settingsPage({ user, settings: q.settingsAll(), users: q.usersList(), flash: msg }));
        return;
      }

      if (pathname === '/app/settings' && req.method === 'POST') {
        const body = await readBody(req);
        for (const key of ['clinic_name', 'phone', 'address', 'hours', 'visit_fee', 'sms_sender']) {
          const value = String(body.get(key) || '').trim();
          if (value) {
            run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
          }
        }
        redirect(res, `/app/settings?msg=${encodeURIComponent('تم حفظ إعدادات العيادة')}`);
        return;
      }

      failurePage(res, { status: 404, heading: 'الصفحة غير موجودة', sentence: 'الرابط اللي فتحته مش موجود في النظام.' });
      return;
    }

    // ---------------- Doctor app ----------------
    if (pathname === '/m/doctor') {
      if (!user) return redirect(res, '/login?next=/m/doctor');
      if (!['admin', 'staff'].includes(user.role)) return redirect(res, homeFor(user));
      const portal = q.doctorPortal(user.doctor_id || 1);
      sendHtml(
        res,
        doctorAppPage({
          user,
          portal,
          act: url.searchParams.get('act') || '',
          flash: msg,
          error: err,
        })
      );
      return;
    }

    if (pathname === '/m/doctor/visit' && req.method === 'POST') {
      if (!user) return redirect(res, '/login');
      if (!['admin', 'staff'].includes(user.role)) return redirect(res, homeFor(user));
      const body = await readBody(req);
      const result = completeVisit({
        appointmentId: Number(body.get('appointment_id')),
        diagnosis: String(body.get('diagnosis') || '').trim(),
        prescription: String(body.get('prescription') || '').trim(),
      });
      redirect(
        res,
        result.ok
          ? `/m/doctor?msg=${encodeURIComponent(`تم حفظ زيارة ${result.patient}`)}`
          : `/m/doctor?act=note&err=${encodeURIComponent(result.error)}`
      );
      return;
    }

    if (pathname === '/m/doctor/lab' && req.method === 'POST') {
      if (!user) return redirect(res, '/login');
      if (!['admin', 'staff'].includes(user.role)) return redirect(res, homeFor(user));
      const body = await readBody(req);
      const appt = one('SELECT * FROM appointments WHERE id = ?', Number(body.get('appointment_id')));
      if (!appt) return redirect(res, `/m/doctor?err=${encodeURIComponent('الموعد غير موجود')}`);
      run(
        "INSERT INTO lab_tests (patient_id, doctor_id, test, status, result, requested_at) VALUES (?, ?, ?, 'requested', '', ?)",
        appt.patient_id,
        appt.doctor_id,
        String(body.get('test') || 'صورة دم كاملة'),
        new Date().toISOString()
      );
      redirect(res, `/m/doctor?msg=${encodeURIComponent('تم إرسال طلب التحليل للمعمل')}`);
      return;
    }

    // ---------------- Patient app ----------------
    if (pathname === '/m/patient') {
      if (!user) return redirect(res, '/login?next=/m/patient');
      if (!['admin', 'patient'].includes(user.role)) return redirect(res, homeFor(user));
      const pid = user.patient_id || 1;
      sendHtml(
        res,
        patientAppPage({
          user,
          portal: q.patientPortal(pid),
          visits: q.patientVisits(pid, 4),
          act: url.searchParams.get('act') || '',
          flash: msg,
          error: err,
        })
      );
      return;
    }

    if (pathname === '/m/patient/book' && req.method === 'POST') {
      if (!user) return redirect(res, '/login');
      if (!['admin', 'patient'].includes(user.role)) return redirect(res, homeFor(user));
      const body = await readBody(req);
      const doctorId = Number(body.get('doctor_id'));
      const day = String(body.get('day') || todayIso(1));
      const time = String(body.get('time') || '17:00');
      const doctor = one('SELECT * FROM doctors WHERE id = ?', doctorId);
      if (!doctor) return redirect(res, `/m/patient?act=book&err=${encodeURIComponent('اختر طبيب')}`);
      run(
        'INSERT INTO appointments (patient_id, doctor_id, day, time, kind, status, queue_no, fee, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        user.patient_id,
        doctorId,
        day,
        time,
        'exam',
        'confirmed',
        nextQueue(doctorId, day),
        doctor.fee,
        'حجز من تطبيق المريض',
        new Date().toISOString()
      );
      redirect(res, `/m/patient?msg=${encodeURIComponent(`تم حجز موعد مع ${doctor.name} الساعة ${time}`)}`);
      return;
    }

    failurePage(res, { status: 404, heading: 'الصفحة غير موجودة', sentence: 'الرابط اللي فتحته مش موجود في النظام.' });
  } catch (error) {
    console.error('[clinic-os]', error);
    const msg = String(error && error.message ? error.message : error);
    if (/FOREIGN KEY constraint/i.test(msg)) {
      failurePage(res, {
        status: 409,
        heading: 'السجل مرتبط بسجلات تانية',
        sentence: 'مش ممكن نحذف السجل ده لأنه لسه مرتبط بسجلات تانية في النظام. احذف أو أرشف السجلات المرتبطة الأول.',
      });
      return;
    }
    if (/UNIQUE constraint/i.test(msg)) {
      failurePage(res, {
        status: 409,
        heading: 'السجل موجود بالفعل',
        sentence: 'فيه سجل تاني بنفس القيمة دي في النظام، فمفيش حاجة اتغيرت. غيّر القيمة وجرّب تاني.',
      });
      return;
    }
    if (/CHECK constraint/i.test(msg)) {
      failurePage(res, {
        status: 409,
        heading: 'قيمة غير مسموح بها',
        sentence: 'القيمة اللي اتبعتت مش من القيم المسموح بها في النظام، ومفيش حاجة اتغيرت.',
      });
      return;
    }
    failurePage(res, { status: 500 });
  }
});

// Old demo wording is removed from an existing database before the server answers.
try {
  const demo = clearDemoCopy();
  if (demo.cleared) console.log('[copy migration] removed the demo-data line from settings');
} catch (error) {
  console.error('[copy migration] failed', error);
}

// The boot migration runs before the server takes a request: any Arabic label still
// stored in an enumerated column is mapped to its code, and anything unrecognised is
// left alone and logged.
try {
  const result = migrateEnumCodes();
  if (result.migrated) {
    console.log('[enum migration] labels mapped to codes; unrecognised values:', result.log.length);
  }
} catch (error) {
  console.error('[enum migration] failed', error);
}

server.listen(PORT, () => {
  console.log(`Clinic OS running on http://localhost:${PORT}`);
});
