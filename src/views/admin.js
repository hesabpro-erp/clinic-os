import { adminShell, esc, icon, pager } from './layout.js';
import { money, num, arDateTime, arDayMonth, arWeekday, arClock, ageFromYear, todayIso, arCount } from '../format.js';
import { englishOf, getLang } from '../i18n.js';
import { APPT_STATUS, APPT_KIND, INV_STATUS, INV_METHOD, LAB_STATUS, MSG_STATUS, MSG_CHANNEL, GENDER, label } from '../enums.js';

const GREEN = ['completed', 'ready', 'paid', 'replied'];
const AMBER = ['waiting', 'in_progress', 'partial', 'new'];
const NAVY = ['confirmed', 'requested', 'read'];
const RED = ['cancelled', 'no_show', 'unpaid'];

// A chip takes a stored code and shows its label; the colour follows the code.
function chip(code, map) {
  const cls = GREEN.includes(code) ? '' : AMBER.includes(code) ? 'amber' : NAVY.includes(code) ? 'navy' : RED.includes(code) ? 'red' : 'grey';
  return `<span class="chip ${cls}">${esc(map ? label(map, code) : code)}</span>`;
}

function kpi(label, value, hint = '', tone = '') {
  return `<div class="kpi"><div class="l">${esc(label)}</div><div class="v">${esc(value)}</div>${
    hint ? `<div class="hint ${tone}">${esc(hint)}</div>` : ''
  }</div>`;
}

// Three dated marks only: first, middle, last of the series, from the same helper the
// tooltip uses. No value printed on a bar unless that bar carries one of the marks.
function chart(series, { height = 300, captions = true } = {}) {
  const max = Math.max(...series.map((s) => s.total), 1);
  const mid = Math.floor((series.length - 1) / 2);
  const label = (s) => arDayMonth(s.day);
  return `<div class="chart" style="height:${height}px">
    ${series
      .map((s) => {
        const h = Math.max(6, Math.round((s.total / max) * 100));
        return `<div class="col">
          <div class="bar bar-teal" style="height:${h}%" title="${esc(label(s))} · ${esc(arCount(s.total, 'موعد واحد', 'موعدين', 'مواعيد', 'موعد'))}"></div>
        </div>`;
      })
      .join('\n    ')}
  </div>
  ${captions && series.length ? `<div class="mini-axis"><span>${esc(label(series[0]))}</span><span>${esc(label(series[mid]))}</span><span>${esc(label(series[series.length - 1]))}</span></div>` : ''}`;
}

const ICON_MARK = {
  room: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 21V9l8-5 8 5v12"/><path d="M9 21v-6h6v6"/></svg>',
  lab: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 3h6v5l4 9a2 2 0 0 1-1.8 3H6.8A2 2 0 0 1 5 17l4-9z"/><path d="M7.5 14h9"/></svg>',
};

export function dashboardPage({ user, kpis, series, featured, flash }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('موعد اليوم', num(kpis.todayAppointments))}
    ${kpi('في الانتظار', num(kpis.waiting))}
    ${kpi('نسبة الحضور', `${kpis.attendance}%`)}
  </div>

  <div class="card">
    <div class="card-head">
      <h3>الأداء خلال 14 يوم</h3>
      <span class="muted">المواعيد المسجلة كل يوم</span>
    </div>
    ${chart(series, { captions: true })}
    <p class="chart-legend"><span class="dot"></span>المواعيد اليومية</p>
  </div>

  <div class="card">
    <div class="card-head"><h3>آخر النشاط</h3><a class="muted" href="/app/appointments">كل المواعيد</a></div>
    <div class="activity-row activity-head"><div>الغرفة</div><div>الوقت</div><div></div></div>
    ${featured
      .map(
        (f) => `<div class="activity-row">
        <div class="name"><span class="cell-icon">${
          f.kind === 'doctor'
            ? `<img class="thumb-av" src="${esc(f.img)}" alt="${esc(f.title)}" loading="lazy" />`
            : `<span class="thumb-mark">${ICON_MARK[f.kind] || ''}</span>`
        }</span>${esc(f.title)}</div>
        <div class="qty">${esc(f.sub)}</div>
        <div><a class="chip" href="${f.href}">عرض</a></div>
      </div>`
      )
      .join('\n    ')}
  </div>`;

  return adminShell({ user, title: 'لوحة التحكم', active: '/app', content, flash });
}

// The box searches what identifies a person: the name and the city in both scripts, and
// the phone with or without spaces. Age and gender are deliberately left out: a number in
// this box means a phone, and matching an age against it puts rows in the list that the
// manager did not ask for.
function searchableText(p) {
  const parts = [
    p.name, englishOf(p.name),
    p.city, englishOf(p.city),
    p.phone, String(p.phone).replace(/\s+/g, ''),
  ];
  return parts.filter(Boolean).join(' ').toLowerCase();
}

export function patientsPage({ user, patients, stats, query = '', page = 1, flash, error }) {
  const term = query.trim().toLowerCase();
  const matched = term
    ? patients.filter((p) => searchableText(p).includes(term) || String(p.phone).replace(/\s+/g, '').includes(term.replace(/\s+/g, '')))
    : patients;
  const perPage = 24;
  const total = matched.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, Number(page) || 1), pages);
  const rows = matched.slice((current - 1) * perPage, current * perPage);
  const lang = getLang();
  const hrefFor = (n) => {
    const q = new URLSearchParams();
    if (query) q.set('q', query);
    if (n > 1) q.set('page', String(n));
    q.set('lang', lang);
    return `/app/patients?${q.toString()}`;
  };
  const content = `
  <div class="kpi-grid">
    ${kpi('إجمالي المرضى', num(stats.total), 'في ملفات العيادة')}
    ${kpi('مرضى جدد هذا الشهر', num(stats.month), 'أول زيارة')}
    ${kpi('عليهم مستحقات', num(stats.withDue), 'فواتير غير مسددة', 'down')}
  </div>

  <div class="two-col">
    <div class="card">
      <div class="card-head">
        <h3>ملفات المرضى <span class="muted" style="font-weight:400;font-size:13px">· عرض ${esc(num(rows.length))} من ${esc(num(total))}</span></h3>
        <form class="inline-form" method="get" action="/app/patients">
          <div class="field"><input name="q" value="${esc(query)}" placeholder="ابحث بالاسم أو التليفون" /></div>
          <button class="btn btn-sm" type="submit">بحث</button>
        </form>
      </div>
      <div class="table-wrap">
        <table class="data patients-table">
          <thead><tr><th>المريض</th><th>العمر</th><th>المدينة</th><th>الزيارات</th><th>آخر زيارة</th><th>مستحق</th><th></th></tr></thead>
          <tbody>
            ${rows
              .map(
                (p) => `<tr>
                <td><div class="cell-strong">${esc(p.name)}</div><div class="cell-muted">${esc(p.phone)}</div></td>
                <td class="cell-muted">${esc(ageFromYear(p.birth_year))} · ${esc(label(GENDER, p.gender))}</td>
                <td class="cell-muted">${esc(p.city)}</td>
                <td>${esc(num(p.visits))}</td>
                <td class="cell-muted">${esc(p.last_visit ? arDateTime(p.last_visit) : '—')}</td>
                <td>${p.due > 0 ? `<span class="chip red">${esc(money(p.due))}</span>` : '<span class="cell-muted">—</span>'}</td>
                <td style="text-align:end;white-space:nowrap">
                  <a class="btn btn-sm btn-outline" href="/app/confirm?kind=patient&id=${p.id}&action=archive">أرشفة</a>
                  <a class="btn btn-sm btn-outline" href="/app/confirm?kind=patient&id=${p.id}">حذف</a>
                </td>
              </tr>`
              )
              .join('\n            ')}
          </tbody>
        </table>
      </div>
      ${pager({ page: current, pages, hrefFor })}
    </div>

    <div class="card">
      <div class="card-head"><h3>إضافة مريض جديد</h3></div>
      <form method="post" action="/app/patients/new" class="m-stack">
        <div class="field"><label for="pn">اسم المريض</label><input id="pn" name="name" required placeholder="الاسم الكامل" /></div>
        <div class="field"><label for="pp">التليفون</label><input id="pp" name="phone" required placeholder="0100 000 0000" dir="ltr" /></div>
        <div class="form-grid">
          <div class="field"><label for="pg">النوع</label>
            <select id="pg" name="gender"><option value="female">أنثى</option><option value="male">ذكر</option></select>
          </div>
          <div class="field"><label for="py">سنة الميلاد</label><input id="py" name="birth_year" type="number" min="1930" max="2026" value="1995" /></div>
        </div>
        <div class="form-grid">
          <div class="field"><label for="pc">المدينة</label>
            <select id="pc" name="city"><option>أسيوط</option><option>المنيا</option><option>سوهاج</option><option>قنا</option></select>
          </div>
          <div class="field"><label for="pb">فصيلة الدم</label>
            <select id="pb" name="blood"><option>O+</option><option>O-</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option></select>
          </div>
        </div>
        <div class="field"><label for="pnote">ملاحظات طبية</label><input id="pnote" name="notes" placeholder="حساسية، أمراض مزمنة..." /></div>
        <button class="btn btn-block" type="submit">حفظ المريض</button>
      </form>
    </div>
  </div>`;

  return adminShell({ user, title: 'المرضى', active: '/app/patients', content, flash, error });
}

export function appointmentsPage({ user, rows, stats, day, flash }) {
  const dayLabel = day === todayIso() ? 'اليوم' : day === todayIso(1) ? 'غدًا' : arWeekday(day) + ' ' + arDayMonth(day);
  const content = `
  <div class="kpi-grid">
    ${kpi('مواعيد اليوم', num(stats.today), 'كل الأطباء')}
    ${kpi('في الانتظار', num(stats.waiting), 'داخل الصالة')}
    ${kpi('مواعيد الأسبوع', num(stats.week), 'من اليوم لـ 7 أيام')}
  </div>

  <div class="card">
    <div class="card-head">
      <h3>جدول ${esc(dayLabel)} — ${esc(arCount(rows.length, 'موعد واحد', 'موعدين', 'مواعيد', 'موعد'))}</h3>
      <div class="filters">
        <a href="/app/appointments" class="${day === todayIso() ? 'on' : ''}">اليوم</a>
        <a href="/app/appointments?day=${todayIso(1)}" class="${day === todayIso(1) ? 'on' : ''}">غدًا</a>
        <a href="/app/appointments?day=${todayIso(2)}" class="${day === todayIso(2) ? 'on' : ''}">بعد غد</a>
      </div>
    </div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الوقت</th><th>الدور</th><th>المريض</th><th>الطبيب</th><th>النوع</th><th>الكشف</th><th>الحالة</th><th></th></tr></thead>
        <tbody>
          ${rows
            .map(
              (a) => `<tr>
              <td class="cell-strong">${esc(a.time)}</td>
              <td class="cell-muted">#${esc(num(a.queue_no))}</td>
              <td><div class="cell-strong">${esc(a.patient)}</div><div class="cell-muted">${esc(a.phone)}</div></td>
              <td class="cell-muted">${esc(a.doctor)} · ${esc(a.specialty)}</td>
              <td class="cell-muted">${esc(label(APPT_KIND, a.kind))}</td>
              <td class="money">${esc(money(a.fee))}</td>
              <td>${chip(a.status, APPT_STATUS)}</td>
              <td class="inline-actions">
                ${
                  a.status === 'confirmed'
                    ? `<form method="post" action="/app/appointments/status"><input type="hidden" name="id" value="${a.id}" /><input type="hidden" name="status" value="waiting" /><button class="btn btn-sm btn-outline" type="submit">تأكيد الحضور</button></form>`
                    : a.status === 'waiting'
                      ? `<a class="btn btn-sm" href="/app/visits">بدء الكشف</a>`
                      : ''
                }
                ${
                  a.status === 'confirmed' || a.status === 'waiting'
                    ? `<form method="post" action="/app/appointments/status"><input type="hidden" name="id" value="${a.id}" /><input type="hidden" name="status" value="cancelled" /><button class="btn btn-sm btn-outline" type="submit">إلغاء</button></form>`
                    : ''
                }
              </td>
            </tr>`
            )
            .join('\n          ')}
        </tbody>
      </table>
    </div>
  </div>`;

  return adminShell({ user, title: 'المواعيد', active: '/app/appointments', content, flash });
}

export function receptionPage({ user, queue, stats, patients, doctors, flash, error }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('في الانتظار الآن', num(queue.length), 'داخل صالة الانتظار')}
    ${kpi('مواعيد اليوم', num(stats.today), 'كل الأطباء')}
    ${kpi('ملغية', num(stats.cancelled), 'خلال 14 يوم', 'down')}
  </div>

  <div class="two-col">
    <div class="card">
      <div class="card-head"><h3>دور الانتظار</h3><span class="muted">مرتب حسب الوقت</span></div>
      ${queue
        .map(
          (a) => `<div class="queue-row">
          <div class="queue-no">${esc(num(a.queue_no))}</div>
          <div>
            <div class="who">${esc(a.patient)}</div>
            <div class="meta">${esc(a.doctor)} · ${esc(a.specialty)} · ${esc(a.time)}</div>
          </div>
          <div class="cell-muted">${esc(label(APPT_KIND, a.kind))} · ${esc(money(a.fee))}</div>
          <div class="inline-actions">
            <a class="btn btn-sm" href="/app/visits">دخل</a>
            <form method="post" action="/app/appointments/status"><input type="hidden" name="id" value="${a.id}" /><input type="hidden" name="status" value="no_show" /><button class="btn btn-sm btn-outline" type="submit">لم يحضر</button></form>
          </div>
        </div>`
        )
        .join('\n      ')}
      ${queue.length === 0 ? '<p class="cell-muted">مفيش حد في الانتظار دلوقتي.</p>' : ''}
    </div>

    <div class="card">
      <div class="card-head"><h3>حجز موعد سريع</h3></div>
      <form method="post" action="/app/reception/book" class="m-stack">
        <div class="field"><label for="rp">المريض</label>
          <select id="rp" name="patient_id" required>${patients.map((p) => `<option value="${p.id}">${esc(p.name)} — ${esc(p.phone)}</option>`).join('')}</select>
        </div>
        <div class="field"><label for="rd">الطبيب</label>
          <select id="rd" name="doctor_id" required>${doctors.map((d) => `<option value="${d.id}">${esc(d.name)} — ${esc(d.specialty)} — ${esc(money(d.fee))}</option>`).join('')}</select>
        </div>
        <div class="form-grid">
          <div class="field"><label for="rt">الوقت</label><input id="rt" name="time" type="time" value="17:00" required /></div>
          <div class="field"><label for="rk">النوع</label>
            <select id="rk" name="kind"><option>كشف</option><option>استشارة</option><option>متابعة</option></select>
          </div>
        </div>
        <button class="btn btn-block" type="submit">تسجيل الموعد</button>
        <p class="cell-muted">الموعد بيتسجل النهاردة، والدور بيتحدد تلقائيًا.</p>
      </form>
    </div>
  </div>`;

  return adminShell({ user, title: 'الاستقبال', active: '/app/reception', content, flash, error });
}

export function visitsPage({ user, visits, queue, todayCount, flash, error }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('زيارات اليوم', num(todayCount), 'مكتملة')}
    ${kpi('في الانتظار', num(queue.length), 'جاهزين للكشف')}
    ${kpi('إجمالي الزيارات', num(visits.total), 'في السجل')}
  </div>

  <div class="two-col">
    <div class="card">
      <div class="card-head"><h3>سجل الزيارات</h3><span class="muted">آخر 20 زيارة</span></div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>المريض</th><th>الطبيب</th><th>التشخيص</th><th>الروشتة</th><th>التاريخ</th></tr></thead>
          <tbody>
            ${visits.rows
              .map(
                (v) => `<tr>
                <td class="cell-strong">${esc(v.patient)}</td>
                <td class="cell-muted">${esc(v.doctor)}</td>
                <td>${esc(v.diagnosis)}</td>
                <td class="cell-muted">${esc(v.prescription)}</td>
                <td class="cell-muted">${esc(arDateTime(v.created_at))}</td>
              </tr>`
              )
              .join('\n            ')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h3>تسجيل زيارة</h3></div>
      ${
        queue.length
          ? `<form method="post" action="/app/visits/new" class="m-stack">
        <div class="field"><label for="vp">المريض في الانتظار</label>
          <select id="vp" name="appointment_id" required>
            ${queue.map((a) => `<option value="${a.id}">${esc(a.time)} · ${esc(a.patient)} · ${esc(a.doctor)}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label for="vd">التشخيص</label><input id="vd" name="diagnosis" required placeholder="مثال: التهاب حلق حاد" /></div>
        <div class="field"><label for="vr">الروشتة</label><textarea id="vr" name="prescription" rows="3" required placeholder="اسم الدواء والجرعة ومدة الاستخدام"></textarea></div>
        <button class="btn btn-block" type="submit">إنهاء الزيارة وإصدار الفاتورة</button>
        <p class="cell-muted">إنهاء الزيارة بيحوّل الموعد لمكتمل وبيصدر فاتورة بسعر الكشف.</p>
      </form>`
          : `<p class="cell-muted">مفيش مرضى في الانتظار دلوقتي. سجّل حضور من صفحة <a href="/app/reception" style="color:#0e6b5f">الاستقبال</a>.</p>`
      }
    </div>
  </div>`;

  return adminShell({ user, title: 'الزيارة الطبية', active: '/app/visits', content, flash, error });
}

export function doctorsPage({ user, doctors, stats, flash }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('أطباء العيادة', num(stats.active), 'على الجدول')}
    ${kpi('إيراد اليوم', money(stats.revenue), 'كل التخصصات')}
    ${kpi('متوسط التقييم', num(stats.rating), 'من تقييمات المرضى')}
  </div>

  <div class="grid-3">
    ${doctors
      .map(
        (d) => `<div class="card doc-card-lg">
        <div class="doc-photo"><img src="${esc(d.photo)}" alt="${esc(d.name)}" loading="lazy" /></div>
        <div class="doc-head">
          <div>
            <div style="font-weight:700;font-size:16px">${esc(d.name)}</div>
            <div class="cell-muted">${esc(d.specialty)} · ${esc(d.room)}</div>
          </div>
          <span class="badge-soft">${esc(d.rating)} ★</span>
        </div>
        <div class="stat-line" style="margin-top:14px"><span>سعر الكشف</span><b>${esc(money(d.fee))}</b></div>
        <div class="stat-line"><span>مواعيد اليوم</span><b>${esc(num(d.today_count))}</b></div>
        <div class="stat-line"><span>إجمالي الزيارات</span><b>${esc(num(d.total_visits))}</b></div>
        <div class="stat-line"><span>الإيراد</span><b>${esc(money(d.revenue))}</b></div>
        <div class="stat-line"><span>أيام العمل</span><b>${esc(d.days)}</b></div>
        <div style="display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap">
          <span class="badge-soft">${esc(num(d.years))} سنة خبرة</span>
          <span class="badge-soft">${esc(d.phone)}</span>
        </div>
      </div>`
      )
      .join('\n    ')}
  </div>`;

  return adminShell({ user, title: 'الأطباء', active: '/app/doctors', content, flash });
}

export function invoicesPage({ user, invoices, summary, page = 1, flash }) {
  const perPage = 40;
  const total = invoices.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, Number(page) || 1), pages);
  const rows = invoices.slice((current - 1) * perPage, current * perPage);
  const lang = getLang();
  const hrefFor = (n) => {
    const q = new URLSearchParams();
    if (n > 1) q.set('page', String(n));
    q.set('lang', lang);
    return `/app/invoices?${q.toString()}`;
  };
  const content = `
  <div class="kpi-grid">
    ${kpi('فواتير اليوم', money(summary.todayTotal), `${arCount(summary.todayCount, 'فاتورة واحدة', 'فاتورتين', 'فواتير', 'فاتورة')}`)}
    ${kpi('محصّل اليوم', money(summary.todayPaid), 'كاش وفيزا', 'up')}
    ${kpi('مستحق على المرضى', money(summary.due), 'من كل الفواتير', 'down')}
  </div>

  <div class="card">
    <div class="card-head">
      <h3>الفواتير <span class="muted" style="font-weight:400;font-size:13px">· عرض ${esc(num(rows.length))} من ${esc(num(total))}</span></h3>
      <span class="muted">إجمالي ${esc(money(summary.total))} · محصّل ${esc(money(summary.paid))}</span>
    </div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الفاتورة</th><th>المريض</th><th>الطبيب</th><th>التاريخ</th><th>الإجمالي</th><th>المدفوع</th><th>الطريقة</th><th>الحالة</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (i) => `<tr>
              <td class="cell-strong">${esc(i.invoice_no)}</td>
              <td>${esc(i.patient)}</td>
              <td class="cell-muted">${esc(i.doctor || '—')}</td>
              <td class="cell-muted">${esc(arDateTime(i.created_at))}</td>
              <td class="money cell-strong">${esc(money(i.total))}</td>
              <td class="money">${esc(money(i.paid))}</td>
              <td class="cell-muted">${esc(label(INV_METHOD, i.method))}</td>
              <td>${chip(i.status, INV_STATUS)}</td>
            </tr>`
            )
            .join('\n          ')}
        </tbody>
      </table>
    </div>
    ${pager({ page: current, pages, hrefFor })}
  </div>`;

  return adminShell({ user, title: 'الفواتير', active: '/app/invoices', content, flash });
}

export function labPage({ user, tests, summary, flash }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('تحاليل مطلوبة', num(summary.requested), 'مستنية سحب العينة')}
    ${kpi('قيد التنفيذ', num(summary.running), 'داخل المعمل')}
    ${kpi('نتائج جاهزة', num(summary.ready), 'اتسلمت للمريض', 'up')}
  </div>

  <div class="card">
    <div class="card-head">
      <h3>طلبات المعمل</h3>
      <span class="muted">${esc(arCount(summary.total, 'طلب واحد', 'طلبين', 'طلبات', 'طلب'))}</span>
    </div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>المريض</th><th>الطبيب</th><th>التحليل</th><th>وقت الطلب</th><th>الحالة</th><th>النتيجة</th><th></th></tr></thead>
        <tbody>
          ${tests
            .map(
              (t) => `<tr>
              <td class="cell-strong">${esc(t.patient)}</td>
              <td class="cell-muted">${esc(t.doctor)}</td>
              <td>${esc(t.test)}</td>
              <td class="cell-muted">${esc(arDateTime(t.requested_at))}</td>
              <td>${chip(t.status, LAB_STATUS)}</td>
              <td class="cell-muted">${esc(t.result || '—')}</td>
              <td>
                ${
                  t.status !== 'ready'
                    ? `<form method="post" action="/app/lab/ready"><input type="hidden" name="id" value="${t.id}" /><button class="btn btn-sm btn-outline" type="submit">تحديث النتيجة</button></form>`
                    : `<span class="cell-muted">${esc(t.ready_at ? arDayMonth(t.ready_at.slice(0, 10)) : '')}</span>`
                }
              </td>
            </tr>`
            )
            .join('\n          ')}
        </tbody>
      </table>
    </div>
  </div>`;

  return adminShell({ user, title: 'المعمل', active: '/app/lab', content, flash });
}

export function messagesPage({ user, messages, summary, flash }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('رسائل جديدة', num(summary.unread), 'محتاجة رد')}
    ${kpi('تم الرد', num(summary.answered), 'اتقفلت')}
    ${kpi('إجمالي الرسائل', num(summary.total), 'واتساب واتصال والموقع')}
  </div>

  <div class="card">
    <div class="card-head"><h3>صندوق التواصل</h3><span class="muted">${esc('آخر')} ${esc(arCount(messages.length, 'رسالة واحدة', 'رسالتين', 'رسائل', 'رسالة'))}</span></div>
    ${messages
      .map(
        (m) => `<div class="msg-row">
        <div>
          <div style="font-weight:700">${esc(m.subject)} — ${esc(m.patient)}</div>
          <div class="body">${esc(m.body)}</div>
        </div>
        <div class="cell-muted">${esc(label(MSG_CHANNEL, m.channel))} · ${esc(m.phone)}<br />${esc(arDateTime(m.created_at))}</div>
        <div class="inline-actions">
          ${chip(m.status, MSG_STATUS)}
          ${
            m.status !== 'replied'
              ? `<form method="post" action="/app/messages/reply"><input type="hidden" name="id" value="${m.id}" /><button class="btn btn-sm btn-outline" type="submit">تم الرد</button></form>`
              : ''
          }
        </div>
      </div>`
      )
      .join('\n    ')}
  </div>`;

  return adminShell({ user, title: 'التواصل', active: '/app/messages', content, flash });
}

export function reportsPage({ user, series, byDoctor, diagnoses, paymentMix, attendance, kpis }) {
  const maxRevenue = Math.max(...byDoctor.map((d) => d.revenue), 1);
  const totalVisits = attendance.reduce((a, r) => a + r.n, 0);
  const content = `
  <div class="kpi-grid">
    ${kpi('مواعيد 14 يوم', num(series.reduce((a, s) => a + s.total, 0)), 'كل الأطباء')}
    ${kpi('زيارات مكتملة', num(kpis.attendanceDone), `نسبة الحضور ${kpis.attendance}%`, 'up')}
    ${kpi('إيراد اليوم', money(kpis.revenueToday), 'محصّل وغير محصّل')}
  </div>

  <div class="card">
    <div class="card-head"><h3>المواعيد خلال 14 يوم</h3><span class="muted">إجمالي ${esc(num(series.reduce((a, s) => a + s.total, 0)))}</span></div>
    ${chart(series, { height: 240, captions: true })}
  </div>

  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>الإيراد حسب الطبيب</h3></div>
      ${byDoctor
        .map(
          (d) => `<div style="padding:10px 0;border-bottom:1px solid #f1f5f9">
          <div style="display:flex;justify-content:space-between;font-size:14px">
            <span class="cell-icon"><span class="emoji">${icon(d.icon, 17)}</span>${esc(d.name)} <span class="cell-muted">· ${esc(num(d.visits))} زيارة</span></span>
            <b>${esc(money(d.revenue))}</b>
          </div>
          <div class="progress" style="margin-top:7px"><i style="width:${Math.round((d.revenue / maxRevenue) * 100)}%"></i></div>
        </div>`
        )
        .join('\n      ')}
    </div>

    <div class="card">
      <div class="card-head"><h3>أكثر التشخيصات</h3></div>
      ${diagnoses
        .map(
          (d) => `<div class="stat-line"><span>${esc(d.diagnosis)}</span><b>${esc(arCount(d.n, 'زيارة واحدة', 'زيارتين', 'زيارات', 'زيارة'))}</b></div>`
        )
        .join('\n      ')}
      <div class="card-head" style="margin-top:18px"><h3>حالات المواعيد</h3></div>
      ${attendance
        .map((a) => `<div class="stat-line"><span>${chip(a.status, APPT_STATUS)}</span><b>${esc(num(a.n))} · ${esc(Math.round((a.n / totalVisits) * 100))}%</b></div>`)
        .join('\n      ')}
      <div class="card-head" style="margin-top:18px"><h3>طرق الدفع</h3></div>
      ${paymentMix
        .map((p) => `<div class="stat-line"><span>${esc(label(INV_METHOD, p.method))}</span><b>${esc(money(p.amount))} · ${esc(num(p.n))} فاتورة</b></div>`)
        .join('\n      ')}
    </div>
  </div>`;

  return adminShell({ user, title: 'التقارير', active: '/app/reports', content });
}

export function settingsPage({ user, settings, users, flash }) {
  const content = `
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>بيانات العيادة</h3></div>
      <form method="post" action="/app/settings" class="m-stack">
        <div class="field"><label for="cn">اسم العيادة</label><input id="cn" name="clinic_name" value="${esc(settings.clinic_name || '')}" /></div>
        <div class="form-grid">
          <div class="field"><label for="cp">التليفون</label><input id="cp" name="phone" value="${esc(settings.phone || '')}" dir="ltr" /></div>
          <div class="field"><label for="cf">سعر الكشف الافتراضي</label><input id="cf" name="visit_fee" type="number" value="${esc(settings.visit_fee || '300')}" /></div>
        </div>
        <div class="field"><label for="ca">العنوان</label><input id="ca" name="address" value="${esc(settings.address || '')}" /></div>
        <div class="form-grid">
          <div class="field"><label for="ch">مواعيد العمل</label><input id="ch" name="hours" value="${esc(settings.hours || '')}" /></div>
          <div class="field"><label for="cs">اسم مرسل الرسائل</label><input id="cs" name="sms_sender" value="${esc(settings.sms_sender || '')}" dir="ltr" /></div>
        </div>
        <button class="btn btn-block" type="submit">حفظ الإعدادات</button>
      </form>
    </div>

    <div class="card">
      <div class="card-head"><h3>المستخدمون والصلاحيات</h3><span class="muted">${esc(arCount(users.length, 'حساب واحد', 'حسابين', 'حسابات', 'حساب'))}</span></div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>المستخدم</th><th>البريد</th><th>الدور</th><th>يفتح</th></tr></thead>
          <tbody>
            ${users
              .map(
                (u) => `<tr>
                <td class="cell-strong">${esc(u.name)}</td>
                <td class="cell-muted" dir="ltr">${esc(u.email)}</td>
                <td><span class="chip ${u.role === 'admin' ? '' : u.role === 'staff' ? 'navy' : 'grey'}">${esc(u.role === 'admin' ? 'مدير' : u.role === 'staff' ? 'طبيب' : 'مريض')}</span><div class="cell-muted" style="margin-top:3px">${esc(u.job_title)}</div></td>
                <td class="cell-muted">${esc(u.role === 'admin' ? 'لوحة التحكم /app' : u.role === 'staff' ? 'تطبيق الطبيب /m/doctor' : 'تطبيق المريض /m/patient')}</td>
              </tr>`
              )
              .join('\n            ')}
          </tbody>
        </table>
      </div>
      <p class="cell-muted" style="margin-top:10px">كل حد بيشوف اللي يخصه بس: المريض بيدخل ملفه ومواعيده، والطبيب بيدخل مرضاه، والإدارة بتشوف العيادة كلها.</p>
    </div>
  </div>`;

  return adminShell({ user, title: 'الإعدادات', active: '/app/settings', content, flash });
}

export function staffPage({ user, staff, counts, flash, error }) {
  const roleLabel = { admin: 'مدير العيادة', staff: 'طبيب', patient: 'مريض' };
  const content = `
  <div class="kpi-grid">
    ${kpi('إجمالي المستخدمين', num(counts.total), 'على النظام')}
    ${kpi('مديرو العيادة', num(counts.admins), 'صلاحية كاملة')}
    ${kpi('أطباء وفريق', num(counts.staff), 'دخول لوحة التحكم والتطبيق')}
    ${kpi('مرضى', num(counts.patients), 'تطبيق المريض فقط', '')}
  </div>
  <div class="staff-stack">
    <div class="card">
      <div class="card-head"><h3>المستخدمون والصلاحيات</h3><span class="muted">${esc(arCount(counts.total, 'حساب واحد', 'حسابين', 'حسابات', 'حساب'))}</span></div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>الاسم</th><th>البريد</th><th>الصلاحية</th><th>الوصول</th><th></th></tr></thead>
          <tbody>
            ${staff.map((u) => `<tr>
              <td><div class="cell-strong">${esc(u.name)}</div><div class="cell-muted">${esc(u.job_title)}</div></td>
              <td class="cell-muted">${esc(u.email)}</td>
              <td><span class="chip">${esc(roleLabel[u.role] || u.role)}</span></td>
              <td class="cell-muted">${u.role === 'admin' ? 'لوحة التحكم + التطبيقات' : u.role === 'staff' ? 'لوحة التحكم + تطبيق الطبيب' : 'تطبيق المريض'}</td>
              <td style="text-align:end">
                ${u.id === user.id
                  ? '<span class="cell-muted">حسابك</span>'
                  : `<a class="btn btn-sm btn-outline" href="/app/confirm?kind=user&id=${u.id}">حذف</a>`}
              </td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <p class="cell-muted" style="margin-top:10px">مش ممكن تحذف حسابك الحالي، ولا آخر مدير على النظام.</p>
    </div>
    <div class="card add-user">
      <div class="card-head"><h3>إضافة مستخدم</h3></div>
      <form method="post" action="/app/staff" class="m-stack">
        <div class="field"><label for="sn">الاسم</label><input id="sn" name="name" required placeholder="اسم المستخدم" /></div>
        <div class="field"><label for="se">البريد الإلكتروني</label><input id="se" name="email" type="email" required dir="ltr" placeholder="name@clinicos.app" /></div>
        <div class="field"><label for="sp">كلمة المرور</label><input id="sp" name="password" type="text" required minlength="6" dir="ltr" placeholder="6 أحرف على الأقل" /></div>
        <div class="form-grid">
          <div class="field"><label for="sr">الصلاحية</label>
            <select id="sr" name="role"><option value="staff">طبيب / فريق</option><option value="admin">مدير العيادة</option><option value="patient">مريض</option></select>
          </div>
          <div class="field"><label for="sj">المسمى</label><input id="sj" name="job_title" placeholder="طبيب باطنة" /></div>
        </div>
        <button class="btn" type="submit">إضافة المستخدم</button>
      </form>
      <p class="cell-muted" style="margin-top:10px">الحساب بيشتغل فورًا بنفس كلمة المرور اللي بتكتبها.</p>
    </div>
  </div>`;
  return adminShell({ user, title: 'المستخدمون والصلاحيات', active: '/app/staff', content, flash, error });
}

export function confirmDeletePage({ user, kind, row, action = 'delete' }) {
  const isUser = kind === 'user';
  const isArchive = action === 'archive';
  const label = isUser ? row.name : row.name;
  const detail = isUser ? `${row.email} · ${row.role}` : `${row.phone} · ${row.city}`;
  const content = `
  <div class="card" style="max-width:560px;margin:40px auto">
    <div class="card-head"><h3>${isArchive ? 'تأكيد الأرشفة' : 'تأكيد الحذف'}</h3></div>
    <div class="card-body">
      <p style="font-size:15px;margin-bottom:6px">${isUser ? 'حذف حساب المستخدم نهائيًا؟' : isArchive ? 'أرشفة ملف المريض؟' : 'حذف ملف المريض نهائيًا؟'}</p>
      <p style="font-size:15px;margin-bottom:6px"><b>${esc(label)}</b></p>
      <p class="cell-muted" style="margin-bottom:16px">${esc(detail)}</p>
      <p class="cell-muted" style="margin-bottom:18px">${isUser
        ? 'الحساب هيتقفل فورًا ومش هيقدر يدخل تاني. البيانات المرتبطة بيه مش هتتحذف.'
        : isArchive
          ? 'الملف هيختفي من قائمة المرضى، والمواعيد والزيارات والفواتير بتفضل محفوظة زي ما هي.'
          : 'الملف هيتحذف نهائيًا. لو عليه فواتير، النظام هيرفض الحذف ويطلب الأرشفة بدلها.'}</p>
      <div style="display:flex;gap:10px">
        <form method="post" action="${isUser ? '/app/staff/delete' : isArchive ? '/app/patients/archive' : '/app/patients/delete'}">
          <input type="hidden" name="id" value="${row.id}" />
          <button class="btn" type="submit" style="background:${isArchive ? '#0e6b5f' : '#b91c1c'};border-color:${isArchive ? '#0e6b5f' : '#b91c1c'}">${isArchive ? 'أرشف الملف' : 'احذف نهائيًا'}</button>
        </form>
        <a class="btn btn-outline" href="${isUser ? '/app/staff' : '/app/patients'}">إلغاء</a>
      </div>
    </div>
  </div>`;
  return adminShell({ user, title: 'تأكيد الحذف', active: isUser ? '/app/staff' : '/app/patients', content });
}
