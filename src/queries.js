import { one, all } from './db.js';
import { todayIso } from './format.js';

export function todayKpis() {
  const day = todayIso();
  const todayAppointments = one('SELECT count(*) AS n FROM appointments WHERE day = ?', day).n;
  const waiting = one("SELECT count(*) AS n FROM appointments WHERE day = ? AND status = 'waiting'", day).n;
  const completedToday = one("SELECT count(*) AS n FROM appointments WHERE day = ? AND status = 'completed'", day).n;
  const finished = one(
    "SELECT count(*) AS n FROM appointments WHERE status IN ('completed','cancelled','no_show')"
  ).n;
  const completed = one("SELECT count(*) AS n FROM appointments WHERE status = 'completed'").n;
  const revenueToday = one(
    `SELECT coalesce(sum(total),0) AS v FROM invoices WHERE substr(created_at,1,10) = ?`,
    day
  ).v;
  return {
    todayAppointments,
    waiting,
    completedToday,
    attendance: finished ? Math.round((completed / finished) * 100) : 0,
    attendanceDone: completed,
    attendanceTotal: finished,
    revenueToday,
  };
}

export function dailySeries(days = 14) {
  const rows = all(
    `SELECT day, count(*) AS appointments,
            sum(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed
     FROM appointments
     WHERE day >= ? AND day <= ?
     GROUP BY day ORDER BY day`,
    todayIso(-(days - 1)),
    todayIso(0)
  );
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = todayIso(-i);
    const row = byDay.get(day);
    out.push({ day, total: row ? row.appointments : 0, completed: row ? row.completed : 0 });
  }
  return out;
}

// The four cards on the landing page and the dashboard activity feed.
export function featuredToday() {
  const day = todayIso();
  const cards = [];
  const doctors = all('SELECT * FROM doctors WHERE id IN (1,2) ORDER BY id');
  for (const d of doctors) {
    const first = one(
      'SELECT time FROM appointments WHERE doctor_id = ? AND day = ? ORDER BY time LIMIT 1',
      d.id,
      day
    );
    cards.push({
      kind: 'doctor',
      icon: d.icon,
      title: d.name,
      sub: `${d.specialty} ${first ? first.time : '—'}`,
      time: first ? first.time : '',
      img: d.photo,
      href: '/app/doctors',
    });
  }
  const dental = one(
    `SELECT a.time FROM appointments a JOIN doctors d ON d.id = a.doctor_id
     WHERE d.room = 'عيادة الأسنان' AND a.day = ? ORDER BY a.time LIMIT 1`,
    day
  );
  cards.push({
    kind: 'room',
    icon: 'tooth',
    title: 'عيادة الأسنان',
    sub: dental ? dental.time : '—',
    time: dental ? dental.time : '',
    img: '/img/clinic-dental.jpg',
    href: '/app/appointments',
  });
  const ready = one("SELECT count(*) AS n FROM lab_tests WHERE status = 'ready' AND substr(ready_at,1,10) = ?", day).n;
  cards.push({
    kind: 'lab',
    icon: 'flask',
    title: 'المعمل',
    sub: `${ready} نتائج جاهزة`,
    time: '',
    img: '/img/clinic-lab.jpg',
    href: '/app/lab',
  });
  return cards;
}

export function todaySchedule(limit = 12) {
  return all(
    `SELECT a.*, p.name AS patient, p.phone, d.name AS doctor, d.specialty, d.room
     FROM appointments a JOIN patients p ON p.id = a.patient_id JOIN doctors d ON d.id = a.doctor_id
     WHERE a.day = ? ORDER BY a.time LIMIT ?`,
    todayIso(),
    limit
  );
}

export function waitingQueue() {
  return all(
    `SELECT a.*, p.name AS patient, p.phone, d.name AS doctor, d.specialty
     FROM appointments a JOIN patients p ON p.id = a.patient_id JOIN doctors d ON d.id = a.doctor_id
     WHERE a.day = ? AND a.status = 'waiting' ORDER BY a.time`,
    todayIso()
  );
}

export function appointmentsFor(day) {
  return all(
    `SELECT a.*, p.name AS patient, p.phone, d.name AS doctor, d.specialty, d.room
     FROM appointments a JOIN patients p ON p.id = a.patient_id JOIN doctors d ON d.id = a.doctor_id
     WHERE a.day = ? ORDER BY a.time, a.queue_no`,
    day
  );
}

export function appointmentStats() {
  const day = todayIso();
  const today = one('SELECT count(*) AS n FROM appointments WHERE day = ?', day).n;
  const waiting = one("SELECT count(*) AS n FROM appointments WHERE day = ? AND status = 'waiting'", day).n;
  const week = one(
    'SELECT count(*) AS n FROM appointments WHERE day >= ? AND day <= ?',
    todayIso(0),
    todayIso(6)
  ).n;
  const cancelled = one("SELECT count(*) AS n FROM appointments WHERE status = 'cancelled'").n;
  return { today, waiting, week, cancelled };
}

export function patientsList() {
  return all(
    `SELECT p.*,
            (SELECT count(*) FROM visits v WHERE v.patient_id = p.id) AS visits,
            (SELECT max(created_at) FROM visits v WHERE v.patient_id = p.id) AS last_visit,
            (SELECT coalesce(sum(total - paid),0) FROM invoices i WHERE i.patient_id = p.id) AS due,
            (SELECT count(*) FROM invoices i WHERE i.patient_id = p.id) AS invoice_count
     FROM patients p WHERE coalesce(p.archived, 0) = 0 ORDER BY p.id DESC`
  );
}

export function patientById(id) {
  return one('SELECT * FROM patients WHERE id = ?', id);
}

export function patientStats() {
  const total = one('SELECT count(*) AS n FROM patients WHERE coalesce(archived, 0) = 0').n;
  const month = one(
    "SELECT count(*) AS n FROM patients WHERE substr(created_at,1,7) = ?",
    todayIso().slice(0, 7)
  ).n;
  const withDue = one('SELECT count(DISTINCT patient_id) AS n FROM invoices WHERE total > paid').n;
  return { total, month, withDue };
}

export function doctorsList() {
  const day = todayIso();
  return all(
    `SELECT d.*,
            (SELECT count(*) FROM appointments a WHERE a.doctor_id = d.id AND a.day = ?) AS today_count,
            (SELECT count(*) FROM appointments a WHERE a.doctor_id = d.id AND a.status = 'completed') AS total_visits,
            (SELECT coalesce(sum(total),0) FROM invoices i JOIN visits v ON v.id = i.visit_id WHERE v.doctor_id = d.id) AS revenue
     FROM doctors d ORDER BY d.id`,
    day
  );
}

export function doctorStats() {
  const active = one('SELECT count(*) AS n FROM doctors WHERE active = 1').n;
  const revenue = one(
    "SELECT coalesce(sum(total),0) AS v FROM invoices WHERE substr(created_at,1,10) = ?",
    todayIso()
  ).v;
  const rating = Number(one('SELECT avg(rating) AS r FROM doctors').r).toFixed(1);
  return { active, revenue, rating };
}

export function visitsList(limit = 30) {
  return all(
    `SELECT v.*, p.name AS patient, d.name AS doctor, d.specialty
     FROM visits v JOIN patients p ON p.id = v.patient_id JOIN doctors d ON d.id = v.doctor_id
     ORDER BY v.created_at DESC LIMIT ?`,
    limit
  );
}

export function visitsToday() {
  return all(
    `SELECT count(*) AS n FROM visits WHERE substr(created_at,1,10) = ?`,
    todayIso()
  )[0].n;
}

// The whole ledger, newest first. The page is cut from this same set in the view,
// so the count line, the table and the pager cannot disagree about how many
// invoices there are.
export function invoicesList() {
  return all(
    `SELECT i.*, p.name AS patient, d.name AS doctor
     FROM invoices i JOIN patients p ON p.id = i.patient_id
     LEFT JOIN visits v ON v.id = i.visit_id LEFT JOIN doctors d ON d.id = v.doctor_id
     ORDER BY i.created_at DESC`
  );
}

export function invoiceSummary() {
  const today = one(
    'SELECT coalesce(sum(total),0) AS total, coalesce(sum(paid),0) AS paid, count(*) AS n FROM invoices WHERE substr(created_at,1,10) = ?',
    todayIso()
  );
  const allRows = one('SELECT coalesce(sum(total),0) AS total, coalesce(sum(paid),0) AS paid FROM invoices');
  return {
    todayTotal: today.total,
    todayPaid: today.paid,
    todayCount: today.n,
    total: allRows.total,
    paid: allRows.paid,
    due: allRows.total - allRows.paid,
  };
}

export function labList(limit = 30) {
  return all(
    `SELECT l.*, p.name AS patient, d.name AS doctor
     FROM lab_tests l JOIN patients p ON p.id = l.patient_id JOIN doctors d ON d.id = l.doctor_id
     ORDER BY CASE l.status WHEN 'requested' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END, l.requested_at DESC
     LIMIT ?`,
    limit
  );
}

export function labSummary() {
  return one(
    `SELECT sum(CASE WHEN status = 'requested' THEN 1 ELSE 0 END) AS requested,
            sum(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS running,
            sum(CASE WHEN status = 'ready' THEN 1 ELSE 0 END) AS ready,
            count(*) AS total
     FROM lab_tests`
  );
}

export function messagesList(limit = 20) {
  return all(
    `SELECT m.*, p.name AS patient, p.phone
     FROM messages m JOIN patients p ON p.id = m.patient_id
     ORDER BY CASE m.status WHEN 'new' THEN 0 WHEN 'read' THEN 1 ELSE 2 END, m.created_at DESC
     LIMIT ?`,
    limit
  );
}

export function messageSummary() {
  return one(
    `SELECT sum(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS unread,
            sum(CASE WHEN status = 'replied' THEN 1 ELSE 0 END) AS answered,
            count(*) AS total
     FROM messages`
  );
}

export function revenueByDoctor() {
  return all(
    `SELECT d.name, d.icon, d.specialty,
            count(v.id) AS visits, coalesce(sum(i.total),0) AS revenue
     FROM doctors d LEFT JOIN visits v ON v.doctor_id = d.id
     LEFT JOIN invoices i ON i.visit_id = v.id
     GROUP BY d.id ORDER BY revenue DESC`
  );
}

export function topDiagnoses(limit = 6) {
  return all(
    `SELECT diagnosis, count(*) AS n FROM visits GROUP BY diagnosis ORDER BY n DESC LIMIT ?`,
    limit
  );
}

export function paymentMix() {
  return all('SELECT method, count(*) AS n, coalesce(sum(paid),0) AS amount FROM invoices GROUP BY method ORDER BY amount DESC');
}

export function attendanceStats() {
  return all(
    `SELECT status, count(*) AS n FROM appointments GROUP BY status ORDER BY n DESC`
  );
}

// ---- patient portal ----
export function patientPortal(patientId) {
  const patient = patientById(patientId);
  if (!patient) return null;
  const next = one(
    `SELECT a.*, d.name AS doctor, d.specialty, d.room
     FROM appointments a JOIN doctors d ON d.id = a.doctor_id
     WHERE a.patient_id = ? AND a.day > ? AND a.status IN ('confirmed','waiting')
     ORDER BY a.day, a.time LIMIT 1`,
    patientId,
    todayIso()
  );
  const lastVisit = one(
    `SELECT v.*, d.name AS doctor FROM visits v JOIN doctors d ON d.id = v.doctor_id
     WHERE v.patient_id = ? ORDER BY v.created_at DESC LIMIT 1`,
    patientId
  );
  const lastLab = one(
    `SELECT l.*, d.name AS doctor FROM lab_tests l JOIN doctors d ON d.id = l.doctor_id
     WHERE l.patient_id = ? ORDER BY CASE l.status WHEN 'ready' THEN 0 ELSE 1 END, l.requested_at DESC LIMIT 1`,
    patientId
  );
  const due = one('SELECT coalesce(sum(total - paid),0) AS v FROM invoices WHERE patient_id = ?', patientId).v;
  const visitCount = one('SELECT count(*) AS n FROM visits WHERE patient_id = ?', patientId).n;
  const doctors = all('SELECT id, name, specialty, fee FROM doctors WHERE active = 1 ORDER BY id');
  return { patient, next, lastVisit, lastLab, due, visitCount, doctors };
}

export function patientVisits(patientId, limit = 6) {
  return all(
    `SELECT v.*, d.name AS doctor FROM visits v JOIN doctors d ON d.id = v.doctor_id
     WHERE v.patient_id = ? ORDER BY v.created_at DESC LIMIT ?`,
    patientId,
    limit
  );
}

// ---- doctor portal ----
export function doctorPortal(doctorId) {
  const doctor = one('SELECT * FROM doctors WHERE id = ?', doctorId);
  if (!doctor) return null;
  const today = all(
    `SELECT a.*, p.name AS patient, p.phone
     FROM appointments a JOIN patients p ON p.id = a.patient_id
     WHERE a.doctor_id = ? AND a.day = ? AND a.status != 'cancelled'
     ORDER BY a.time`,
    doctorId,
    todayIso()
  );
  const waiting = one(
    `SELECT count(*) AS n FROM appointments WHERE doctor_id = ? AND day = ? AND status = 'waiting'`,
    doctorId,
    todayIso()
  ).n;
  const earnings = one(
    `SELECT coalesce(sum(i.paid),0) AS v FROM invoices i JOIN visits v ON v.id = i.visit_id
     WHERE v.doctor_id = ? AND substr(i.created_at,1,7) = ?`,
    doctorId,
    todayIso().slice(0, 7)
  ).v;
  const patients = one('SELECT count(DISTINCT patient_id) AS n FROM appointments WHERE doctor_id = ?', doctorId).n;
  const labPending = one(
    `SELECT count(*) AS n FROM lab_tests WHERE doctor_id = ? AND status != 'ready'`,
    doctorId
  ).n;
  return { doctor, today, waiting, earnings, patients, labPending };
}

export function settingsAll() {
  const rows = all('SELECT key, value FROM settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export function usersList() {
  return all(
    `SELECT u.*, d.name AS doctor_name, p.name AS patient_name
     FROM users u LEFT JOIN doctors d ON d.id = u.doctor_id LEFT JOIN patients p ON p.id = u.patient_id
     ORDER BY u.id`
  );
}

export function staffList() {
  return all(`SELECT id, name, email, role, job_title FROM users ORDER BY CASE role WHEN 'admin' THEN 0 WHEN 'staff' THEN 1 ELSE 2 END, id`);
}
export function staffCounts() {
  return {
    total: one('SELECT count(*) AS n FROM users').n,
    admins: one("SELECT count(*) AS n FROM users WHERE role = 'admin'").n,
    staff: one("SELECT count(*) AS n FROM users WHERE role = 'staff'").n,
    patients: one("SELECT count(*) AS n FROM users WHERE role = 'patient'").n,
  };
}
