import { doc, esc, icon, brandLockup, langSwitch } from './layout.js';
import { money, num, arDateTime, arWeekday, arClock, arDayMonth } from '../format.js';

function shell({ title, subtitle, body, tabs, user, logout = true }) {
  return doc({
    title: `${title} · Clinic OS`,
    description: subtitle,
    body: `<div class="mobile-stage">
  <div class="device">
    <div class="device-screen">
      <header class="m-head">
        <div class="m-head-row">${brandLockup({ size: 22 })}${langSwitch('/m/' + (tabs && tabs.langPath ? tabs.langPath : 'doctor'))}</div>
        <div class="s">${esc(subtitle)}</div>
      </header>
      <div class="m-body">
        ${body}
      </div>
      <nav class="m-tabs">
        ${tabs
          .map((t) => `<a href="${t.href}" class="${t.on ? 'on' : ''}" title="${esc(t.label)}">${t.icon}</a>`)
          .join('')}
      </nav>
    </div>
  </div>
</div>
${
  logout
    ? `<p class="m-note" style="margin-top:14px">${esc(user.name)} · ${esc(user.job_title)} · <a href="/logout" style="color:#0e6b5f">خروج</a></p>`
    : ''
}`,
  });
}

const TABS = (active, home) => [
  { href: home, icon: icon('home', 23), label: 'الرئيسية', on: active === 'home' },
  { href: home, icon: icon('clipboard', 23), label: 'المواعيد', on: active === 'list' },
  { href: home, icon: icon('bell', 23), label: 'التنبيهات', on: false },
  { href: home, icon: icon('user', 23), label: 'حسابي', on: false },
];

export function doctorAppPage({ user, portal, act = '', flash = '', error = '' }) {
  const note = flash
    ? `<div class="alert alert-ok" style="margin:0">${esc(flash)}</div>`
    : error
      ? `<div class="alert alert-error" style="margin:0">${esc(error)}</div>`
      : '';

  const list = portal.today.slice(0, 2);
  const allToday = portal.today;

  let body = '';
  if (act === 'note') {
    body = `${note}
      <form class="m-form" method="post" action="/m/doctor/visit">
        <div><label>المريض</label>
          <select name="appointment_id" required>
            ${allToday.map((a) => `<option value="${a.id}">${esc(a.time)} · ${esc(a.patient)}</option>`).join('')}
          </select>
        </div>
        <div><label>التشخيص</label><input name="diagnosis" required placeholder="مثال: التهاب حلق حاد" /></div>
        <div><label>الوصفة</label><textarea name="prescription" rows="3" required placeholder="اسم الدواء والجرعة"></textarea></div>
        <button class="m-btn" type="submit">حفظ الزيارة</button>
        <a class="m-note" href="/m/doctor">إلغاء</a>
      </form>`;
  } else if (act === 'lab') {
    body = `${note}
      <form class="m-form" method="post" action="/m/doctor/lab">
        <div><label>المريض</label>
          <select name="appointment_id" required>
            ${allToday.map((a) => `<option value="${a.id}">${esc(a.time)} · ${esc(a.patient)}</option>`).join('')}
          </select>
        </div>
        <div><label>التحليل المطلوب</label>
          <select name="test" required>
            <option>صورة دم كاملة</option><option>سكر صائم</option><option>وظائف كبد</option>
            <option>وظائف كلى</option><option>تحليل بول</option><option>فيتامين د</option>
            <option>هرمون الغدة</option><option>دهون ثلاثية</option>
          </select>
        </div>
        <button class="m-btn" type="submit">إرسال للمعمل</button>
        <a class="m-note" href="/m/doctor">إلغاء</a>
      </form>`;
  } else {
    body = `${note}
      ${list
        .map(
          (a) => `<div class="m-row"><span>${esc(a.patient)}</span><span style="color:#0e6b5f;font-weight:700">${esc(a.time)}</span></div>`
        )
        .join('')}
      <a class="m-row" href="/m/doctor?act=note"><span>التشخيص والوصفة</span></a>
      <a class="m-row" href="/m/doctor?act=lab"><span>طلب تحاليل</span></a>
      <a class="m-btn" href="/m/doctor?act=note">ابدأ الكشف</a>`;
  }

  return shell({
    title: 'تطبيق الطبيب',
    subtitle: 'الطبيب · عربي | EN',
    body,
    tabs: TABS('home', '/m/doctor'),
    user,
  });
}

export function patientAppPage({ user, portal, act = '', flash = '', error = '', visits = [], booked = null }) {
  const note = flash
    ? `<div class="alert alert-ok" style="margin:0">${esc(flash)}</div>`
    : error
      ? `<div class="alert alert-error" style="margin:0">${esc(error)}</div>`
      : '';

  const next = portal.next;
  let body = '';
  if (act === 'book') {
    body = `${note}
      <form class="m-form" method="post" action="/m/patient/book">
        <div><label>الطبيب</label>
          <select name="doctor_id" required>
            ${portal.doctors.map((d) => `<option value="${d.id}">${esc(d.name)} — ${esc(d.specialty)} — ${esc(money(d.fee))}</option>`).join('')}
          </select>
        </div>
        <div><label>اليوم</label><input type="date" name="day" required value="${esc(next ? next.day : '')}" /></div>
        <div><label>الوقت</label><input type="time" name="time" required value="17:00" /></div>
        <button class="m-btn" type="submit">احجز موعد</button>
        <a class="m-note" href="/m/patient">إلغاء</a>
      </form>`;
  } else if (act === 'rx') {
    body = `${note}
      ${visits
        .map(
          (v) => `<div class="m-row plain" style="background:#fff;border:1px solid #e3e9f1">
          <div style="font-weight:700">${esc(v.diagnosis)}</div>
          <div style="font-size:13px;color:#475569;margin-top:4px">${esc(v.prescription)}</div>
          <div style="font-size:12px;color:#64748b;margin-top:6px">${esc(v.doctor)} · ${esc(arDateTime(v.created_at))}</div>
        </div>`
        )
        .join('')}
      <a class="m-note" href="/m/patient">رجوع</a>`;
  } else if (act === 'lab') {
    const lab = portal.lastLab;
    body = `${note}
      ${
        lab
          ? `<div class="m-row plain" style="background:#fff;border:1px solid #e3e9f1">
        <div style="font-weight:700">${esc(lab.test)}</div>
        <div style="font-size:13px;color:#475569;margin-top:4px">${esc(lab.result || 'النتيجة لسه مجهزة')}</div>
        <div style="font-size:12px;color:#64748b;margin-top:6px">${esc(lab.doctor)} · ${esc(arDayMonth(lab.requested_at.slice(0, 10)))}</div>
      </div>`
          : '<div class="m-row">لا توجد تحاليل</div>'
      }
      <a class="m-note" href="/m/patient">رجوع</a>`;
  } else {
    body = `${note}
      ${
        next
          ? `<div class="m-row"><span>موعدك ${esc(arWeekday(next.day))} ${esc(arClock(next.time))}</span></div>
      <div class="m-row"><span>دورك رقم ${esc(num(next.queue_no))}</span></div>`
          : `<a class="m-row" href="/m/patient?act=book"><span>مفيش موعد قادم — احجز دلوقتي</span></a>`
      }
      <a class="m-row" href="/m/patient?act=rx"><span>الروشتة</span></a>
      <a class="m-row" href="/m/patient?act=lab"><span>نتيجة التحليل</span></a>
      <a class="m-btn" href="/m/patient?act=book">احجز موعد</a>`;
  }

  return shell({
    title: 'تطبيق المريض',
    subtitle: 'المريض · عربي | EN',
    body,
    tabs: TABS('home', '/m/patient'),
    user,
  });
}
