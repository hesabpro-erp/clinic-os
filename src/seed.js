import { db, one, run, isSeeded } from './db.js';
import { hashPassword } from './auth.js';

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

export function isoDay(offsetDays) {
  const d = new Date();
  d.setHours(9, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function nextWeekdayIndex(target) {
  const today = new Date();
  const diff = (target - today.getDay() + 7) % 7 || 7;
  return diff;
}

const USERS = [
  { name: 'د. أحمد سامي', email: 'admin@clinicos.app', password: 'admin1234', role: 'admin', job_title: 'مدير العيادة', doctor_id: 1 },
  { name: 'د. هالة سمير', email: 'staff@clinicos.app', password: 'staff1234', role: 'staff', job_title: 'طبيبة جلدية', doctor_id: 5 },
  { name: 'منى خالد', email: 'patient@clinicos.app', password: 'patient1234', role: 'patient', job_title: 'مريض', patient_id: 1 },
];

// name, specialty, room, phone, icon, fee, rating, years, days
const DOCTORS = [
  ['د. أحمد سامي', 'باطنة', 'غرفة 1', '0100 221 4477', 'stethoscope', '/img/doc-1.jpg', 300, 4.8, 12, 'السبت - الخميس'],
  ['د. منى عادل', 'أطفال', 'غرفة 2', '0100 553 8812', 'stethoscope', '/img/doc-2.jpg', 250, 4.9, 9, 'السبت - الأربعاء'],
  ['د. سارة منير', 'أسنان', 'عيادة الأسنان', '0111 908 3320', 'tooth', '/img/doc-3.jpg', 400, 4.7, 7, 'الأحد - الخميس'],
  ['د. طارق عبد الله', 'عظام', 'غرفة 4', '0122 774 5510', 'bone', '/img/doc-4.jpg', 350, 4.6, 15, 'السبت - الثلاثاء'],
  ['د. هالة سمير', 'جلدية', 'غرفة 5', '0109 330 7712', 'sparkle', '/img/doc-5.jpg', 280, 4.8, 8, 'الأحد - الخميس'],
  ['د. يوسف كامل', 'أنف وأذن', 'غرفة 6', '0128 445 9901', 'ear', '/img/doc-6.jpg', 320, 4.5, 11, 'الاثنين - الخميس'],
];

// 30 patients: name, phone, gender, birth year, city, blood, note
const PATIENTS = [
  ['منى خالد', '0100 441 2299', 'female', 1991, 'أسيوط', 'O+', 'حساسية من البنسلين'],
  ['يوسف علي', '0111 220 8844', 'male', 1985, 'أسيوط', 'A+', ''],
  ['سلمى عبد الرحمن', '0122 771 9900', 'female', 1996, 'المنيا', 'B+', 'متابعة ضغط'],
  ['محمود فتحي', '0100 665 1122', 'male', 1978, 'أسيوط', 'O-', 'سكري نوع 2'],
  ['نور الهدى سمير', '0128 334 5566', 'female', 2001, 'سوهاج', 'AB+', ''],
  ['كريم مصطفى', '0111 889 2200', 'male', 1993, 'أسيوط', 'A-', ''],
  ['هند إبراهيم', '0106 552 7788', 'female', 1989, 'أسيوط', 'B-', 'ربو شعبي'],
  ['أحمد جمال', '0127 443 1188', 'male', 2015, 'أسيوط', 'O+', 'تطعيمات كاملة'],
  ['ملك حسن', '0101 773 4499', 'female', 2018, 'المنيا', 'A+', ''],
  ['عمر شريف', '0115 220 6633', 'male', 1966, 'أسيوط', 'AB-', 'متابعة قلب'],
  ['دعاء ماهر', '0122 998 3311', 'female', 1994, 'أسيوط', 'O+', ''],
  ['زياد ناصر', '0100 331 7722', 'male', 2012, 'قنا', 'B+', ''],
  ['فاطمة السيد', '0128 667 2244', 'female', 1959, 'أسيوط', 'A+', 'خشونة ركبة'],
  ['طارق منصور', '0114 552 9900', 'male', 1982, 'أسيوط', 'O+', ''],
  ['ريم عبد الله', '0100 909 1144', 'female', 1999, 'سوهاج', 'B+', ''],
  ['حسام الدين', '0122 331 8899', 'male', 1974, 'أسيوط', 'A-', 'ضغط مرتفع'],
  ['سارة ياسر', '0111 667 3322', 'female', 2004, 'أسيوط', 'O+', ''],
  ['بلال أشرف', '0106 442 7711', 'male', 2009, 'المنيا', 'B-', ''],
  ['إيمان صابر', '0127 883 4455', 'female', 1987, 'أسيوط', 'AB+', ''],
  ['محمد عاطف', '0100 774 2211', 'male', 1969, 'أسيوط', 'O+', 'كبد دهني'],
  ['أسماء رفعت', '0115 998 6644', 'female', 1992, 'قنا', 'A+', ''],
  ['خالد سعيد', '0122 110 7755', 'male', 2016, 'أسيوط', 'O+', ''],
  ['ياسمين فؤاد', '0101 552 3344', 'female', 1983, 'أسيوط', 'B+', ''],
  ['عمرو حمدي', '0128 220 9911', 'male', 1990, 'المنيا', 'A+', 'إصابة رياضية'],
  ['نجلاء رمضان', '0100 667 8811', 'female', 1971, 'أسيوط', 'O-', ''],
  ['سيف الدين', '0111 334 2266', 'male', 2007, 'أسيوط', 'B+', ''],
  ['مروة أنور', '0122 889 4477', 'female', 1997, 'سوهاج', 'A+', ''],
  ['إسلام ناصر', '0106 773 1122', 'male', 1986, 'أسيوط', 'O+', ''],
  ['شيماء علي', '0100 220 6688', 'female', 1995, 'أسيوط', 'AB+', ''],
  ['ياسر عبد الحميد', '0127 556 3344', 'male', 1963, 'أسيوط', 'A-', 'متابعة سكري'],
];

const KINDS = ['exam', 'consultation', 'follow_up'];
const DIAGNOSES = [
  'التهاب حلق حاد', 'نزلة معوية', 'ارتفاع ضغط الدم', 'التهاب الأذن الوسطى',
  'حساسية جلدية', 'نزلة برد فيروسية', 'تسوس ضرس علوي', 'خشونة مبكرة بالركبة',
  'التهاب شعبي', 'أنيميا نقص حديد', 'التهاب لوزتين', 'صداع نصفي',
];
const PRESCRIPTIONS = [
  'أوجمنتين 1 جم — قرص كل 12 ساعة لمدة 7 أيام',
  'بانادول 500 مجم — قرص كل 8 ساعات عند اللزوم',
  'كونجستال — قرص 3 مرات يوميًا لمدة 5 أيام',
  'أوميبرازول 20 مجم — كبسولة قبل الفطار 14 يوم',
  'فنتولين بخاخ — بختان عند اللزوم',
  'كلاريتين 10 مجم — قرص مساءً لمدة 10 أيام',
  'أموكسيل 500 مجم — كبسولة كل 8 ساعات 7 أيام',
  'فولتارين جيل — دهان موضعي مرتين يوميًا',
];
const LAB_TESTS = ['صورة دم كاملة', 'سكر صائم', 'وظائف كبد', 'وظائف كلى', 'تحليل بول', 'فيتامين د', 'هرمون الغدة', 'دهون ثلاثية'];
const LAB_RESULTS = [
  'Hb 12.8 — كرات الدم البيضاء 7.2 — الصفائح 240 ألف (طبيعي)',
  'سكر صائم 96 مجم/دل — ضمن المعدل الطبيعي',
  'ALT 28 — AST 24 — وظائف الكبد طبيعية',
  'كرياتينين 0.9 — يوريا 28 — وظائف الكلى طبيعية',
  'لا يوجد صديد أو دم بالبول',
  'فيتامين د 18 نانوجرام — أقل من المعدل، يحتاج مكملات',
  'TSH 2.4 — الغدة الدرقية طبيعية',
  'كوليسترول كلي 210 — LDL 132 — مرتفع قليلًا',
];

function lcg(seed) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const SLOTS = [];
for (let h = 9; h <= 20; h++) {
  for (const m of [0, 20, 40]) {
    if (h === 20 && m > 0) continue;
    SLOTS.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  }
}

export function seed() {
  const rand = lcg(20261228);
  const pick = (arr) => arr[Math.floor(rand() * arr.length) % arr.length];

  db.exec('BEGIN');
  for (const table of ['users', 'doctors', 'patients', 'appointments', 'visits', 'invoices', 'lab_tests', 'messages', 'settings']) {
    db.exec(`DELETE FROM ${table}`);
  }

  const insUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, role, job_title, doctor_id, patient_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const u of USERS) {
    insUser.run(u.name, u.email, hashPassword(u.password), u.role, u.job_title, u.doctor_id ?? null, u.patient_id ?? null);
  }

  const insDoctor = db.prepare(
    'INSERT INTO doctors (name, specialty, room, phone, icon, photo, fee, rating, years, days) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const d of DOCTORS) insDoctor.run(...d);

  const insPatient = db.prepare(
    'INSERT INTO patients (name, phone, gender, birth_year, city, blood, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  PATIENTS.forEach((p, i) => {
    const created = new Date();
    const fresh = [3, 8, 15, 21, 27].includes(i);
    created.setDate(created.getDate() - (fresh ? 3 + (i % 11) : 30 + ((i * 37) % 700)));
    insPatient.run(p[0], p[1], p[2], p[3], p[4], p[5], p[6], created.toISOString());
  });

  const insAppt = db.prepare(
    'INSERT INTO appointments (patient_id, doctor_id, day, time, kind, status, queue_no, fee, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const insVisit = db.prepare(
    'INSERT INTO visits (appointment_id, patient_id, doctor_id, diagnosis, prescription, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const insInvoice = db.prepare(
    'INSERT INTO invoices (invoice_no, patient_id, visit_id, total, paid, status, method, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );

  const PAST_COUNTS = [38, 35, 41, 36, 39, 33, 37, 40, 35, 38, 36, 39, 37];
  let apptId = 0;
  let invoiceSeq = 0;
  const completedIds = [];

  // --- past 13 days: 484 appointments, 28 of them cancelled or no-show ---
  const pastRows = [];
  for (let d = PAST_COUNTS.length; d >= 1; d--) {
    const day = isoDay(-d);
    const perDoctor = {};
    for (let i = 0; i < PAST_COUNTS[d - 1]; i++) {
      const doctorId = (i % 6) + 1;
      perDoctor[doctorId] = (perDoctor[doctorId] || 0) + 1;
      const slot = SLOTS[(perDoctor[doctorId] * 3 + d) % SLOTS.length];
      const patientId = ((i * 7 + d * 3) % PATIENTS.length) + 1;
      pastRows.push({ day, slot, doctorId, patientId, fee: DOCTORS[doctorId - 1][6], queue: perDoctor[doctorId], kind: KINDS[i % 3] });
    }
  }
  const missEvery = pastRows.length / 28;
  const missAt = new Set();
  for (let k = 0; k < 28; k++) missAt.add(Math.round(k * missEvery));
  pastRows.forEach((row, j) => {
    const status = missAt.has(j) ? (j % 5 === 0 ? 'no_show' : 'cancelled') : 'completed';
    const created = new Date(`${row.day}T${row.slot}:00`);
    const res = insAppt.run(row.patientId, row.doctorId, row.day, row.slot, row.kind, status, row.queue, row.fee, '', created.toISOString());
    if (status === 'completed') {
      completedIds.push({ id: Number(res.lastInsertRowid), day: row.day, slot: row.slot, doctorId: row.doctorId, patientId: row.patientId, fee: row.fee });
    }
  });

  // --- today: exactly 36 appointments, 8 waiting, 14 completed, 12 upcoming, 2 cancelled ---
  const today = isoDay(0);
  const todayPlan = [
    { doctor: 1, time: '10:30', patient: 1, kind: 'exam' },
    { doctor: 1, time: '11:00', patient: 2, kind: 'exam' },
    { doctor: 2, time: '11:00', patient: 3, kind: 'exam' },
    { doctor: 3, time: '12:15', patient: 4, kind: 'consultation' },
  ];
  const START = { 1: '10:30', 2: '11:00', 3: '12:15' };
  const used = new Set(todayPlan.map((r) => `${r.doctor}-${r.time}`));
  let counter = 0;
  while (todayPlan.length < 36) {
    const doctor = (counter % 6) + 1;
    const slot = SLOTS[(counter * 5 + 7) % SLOTS.length];
    counter++;
    const key = `${doctor}-${slot}`;
    if (used.has(key)) continue;
    if (START[doctor] && slot < START[doctor]) continue;
    used.add(key);
    todayPlan.push({ doctor, time: slot, patient: ((counter * 3) % PATIENTS.length) + 1, kind: KINDS[counter % 3] });
  }
  todayPlan.sort((a, b) => a.time.localeCompare(b.time));

  const todayStatus = (i) => (i < 14 ? 'completed' : i < 22 ? 'waiting' : i < 34 ? 'confirmed' : 'cancelled');
  const todayQueue = {};
  todayPlan.forEach((row, i) => {
    todayQueue[row.doctor] = (todayQueue[row.doctor] || 0) + 1;
    const fee = DOCTORS[row.doctor - 1][6];
    const status = todayStatus(i);
    const created = new Date(`${today}T${row.time}:00`);
    const res = insAppt.run(row.patient, row.doctor, today, row.time, row.kind, status, todayQueue[row.doctor], fee, '', created.toISOString());
    if (status === 'completed') completedIds.push({ id: Number(res.lastInsertRowid), day: today, slot: row.time, doctorId: row.doctor, patientId: row.patient, fee });
  });

  // --- visits + invoices for completed appointments ---
  for (const c of completedIds) {
    const diagnosis = pick(DIAGNOSES);
    const prescription = pick(PRESCRIPTIONS);
    const when = new Date(`${c.day}T${c.slot}:00`);
    when.setMinutes(when.getMinutes() + 25);
    const v = insVisit.run(c.id, c.patientId, c.doctorId, diagnosis, prescription, '', when.toISOString());
    const visitId = Number(v.lastInsertRowid);
    invoiceSeq += 1;
    const roll = rand();
    // arrears belong to a few files, not to the whole clinic: most invoices settle in full
    const canOwe = c.patientId % 7 === 0;
    const paid = canOwe ? (roll > 0.8 ? 0 : roll > 0.65 ? Math.round(c.fee / 2) : c.fee) : c.fee;
    const status = paid >= c.fee ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
    const method = paid > 0 ? (rand() > 0.55 ? 'cash' : 'card') : 'credit';
    insInvoice.run(`INV-${1000 + invoiceSeq}`, c.patientId, visitId, c.fee, paid, status, method, when.toISOString());
  }

  // --- upcoming appointments: tomorrow + the demo patient's Thursday 6 PM slot ---
  const tomorrow = isoDay(1);
  for (let i = 0; i < 9; i++) {
    const doctorId = (i % 6) + 1;
    const slot = SLOTS[(i * 4 + 11) % SLOTS.length];
    insAppt.run(((i * 5) % PATIENTS.length) + 2, doctorId, tomorrow, slot, KINDS[i % 3], 'confirmed', i + 1, DOCTORS[doctorId - 1][6], '', new Date(`${tomorrow}T${slot}:00`).toISOString());
  }
  const thursday = isoDay(nextWeekdayIndex(4));
  insAppt.run(1, 3, thursday, '18:00', 'follow_up', 'confirmed', 4, 400, 'متابعة حشو ضرس', new Date(`${thursday}T18:00:00`).toISOString());

  // --- lab tests: 4 ready today, rest earlier or pending ---
  const insLab = db.prepare(
    'INSERT INTO lab_tests (patient_id, doctor_id, test, status, result, requested_at, ready_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (let i = 0; i < 42; i++) {
    const patientId = ((i * 3) % PATIENTS.length) + 1;
    const doctorId = (i % 6) + 1;
    const requested = new Date();
    requested.setDate(requested.getDate() - (i < 4 ? 0 : 1 + (i % 11)));
    requested.setHours(9 + (i % 8), 15, 0, 0);
    const isToday = i < 4;
    const status = isToday ? 'ready' : i < 9 ? 'in_progress' : i < 14 ? 'requested' : 'ready';
    const ready = status === 'ready' ? new Date(requested.getTime() + 1000 * 60 * 95) : null;
    insLab.run(
      patientId,
      doctorId,
      LAB_TESTS[i % LAB_TESTS.length],
      status,
      status === 'ready' ? LAB_RESULTS[i % LAB_RESULTS.length] : '',
      requested.toISOString(),
      ready ? ready.toISOString() : null
    );
  }

  // A file that has a lab test and no invoice: the case the delete guard has to answer
  // for on its own, so it exists in the seeded data instead of only in a test.
  const labOnly = new Date();
  labOnly.setDate(labOnly.getDate() - 2);
  const labOnlyPatient = insPatient.run(
    'سلمى منصور',
    '0100 555 7788',
    'female',
    1994,
    'أسيوط',
    'B+',
    'متابعة تحاليل دورية',
    labOnly.toISOString()
  );
  const labOnlyId = Number(labOnlyPatient.lastInsertRowid);
  insLab.run(
    labOnlyId,
    2,
    'وظائف كلى',
    'ready',
    'الكرياتينين 0.9 — ضمن المعدل الطبيعي',
    labOnly.toISOString(),
    new Date(labOnly.getTime() + 1000 * 60 * 95).toISOString()
  );

  // --- messages ---
  const insMsg = db.prepare(
    'INSERT INTO messages (patient_id, channel, subject, body, status, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const MESSAGES = [
    [1, 'whatsapp', 'تأكيد موعد الخميس', 'مساء الخير، عايزة أأكد موعد الخميس الساعة 6 مع د. سارة.', 'new'],
    [3, 'call', 'استفسار عن سعر الكشف', 'اتصلت تسأل عن سعر كشف الأطفال وهل متاح يوم السبت.', 'new'],
    [7, 'whatsapp', 'نتيجة تحليل الدم', 'ممكن تبعتولي نتيجة تحليل صورة الدم على الواتساب؟', 'read'],
    [12, 'web', 'إعادة جدولة', 'محتاج أأجل موعد بكرة لآخر الأسبوع بسبب الشغل.', 'new'],
    [4, 'whatsapp', 'روشتة الضغط', 'الروشتة خلصت، محتاج أعيد الكشف ولا أقدر أجدد الدوا؟', 'replied'],
    [18, 'call', 'شكوى انتظار', 'الانتظار كان طويل يوم الأحد، يا ريت تنظمولنا المواعيد.', 'replied'],
    [9, 'web', 'حجز أول مرة', 'عايزة أحجز أول موعد لابني عند د. منى عادل.', 'new'],
    [22, 'whatsapp', 'تأكيد تحاليل', 'التحاليل المطلوبة صايمة ولا فطار؟', 'read'],
    [15, 'web', 'تأجيل زيارة', 'مش هقدر أجي النهاردة، أعمل إيه؟', 'replied'],
    [27, 'whatsapp', 'استفسار تأمين', 'هل العيادة بتتعامل مع تأمين مصر للتأمين؟', 'new'],
    [5, 'call', 'متابعة أطفال', 'عايزة أحجز متابعة للتطعيم الرباعي.', 'read'],
    [30, 'web', 'طلب تقرير', 'محتاج تقرير طبي للحصول على إجازة مرضية.', 'new'],
  ];
  MESSAGES.forEach((m, i) => {
    const at = new Date();
    at.setHours(at.getHours() - (i * 3 + 1));
    insMsg.run(m[0], m[1], m[2], m[3], m[4], at.toISOString());
  });

  const insSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  const SETTINGS = [
    ['clinic_name', 'عيادة النيل التخصصية'],
    ['phone', '088 234 7788'],
    ['address', 'شارع الجمهورية، أمام برج المحافظة، أسيوط'],
    ['hours', 'السبت - الخميس · 9 ص إلى 9 م'],
    ['currency', 'ج'],
    ['visit_fee', '300'],
    ['sms_sender', 'CLINIC-OS'],
    ['footer_note', 'بيانات تجريبية للعرض.'],
  ];
  for (const [k, v] of SETTINGS) insSetting.run(k, v);

  db.exec('COMMIT');

  const stats = one(
    `SELECT count(*) AS total,
            sum(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS done,
            sum(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
            sum(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) AS noShow
     FROM appointments`
  );
  console.log('seeded:', stats);
  return stats;
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  if (isSeeded()) {
    console.log('database already seeded');
  } else {
    seed();
  }
}
