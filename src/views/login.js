import { doc, esc, globeIcon, brandLockup, langSwitch } from './layout.js';
import { num } from '../format.js';

const DEMO = [
  { role: 'مدير', name: 'د. أحمد سامي', email: 'admin@clinicos.app', password: 'admin1234', note: 'لوحة تحكم العيادة كاملة' },
  { role: 'طبيب', name: 'د. هالة سمير', email: 'staff@clinicos.app', password: 'staff1234', note: 'تطبيق الطبيب — قائمة اليوم' },
  { role: 'مريض', name: 'منى خالد', email: 'patient@clinicos.app', password: 'patient1234', note: 'تطبيق المريض — موعدي وروشتي' },
];

export function loginPage({ error = '', kpis, next = '' }) {
  const body = `<div class="auth-wrap">
  <section class="auth-side has-photo">
    <div class="auth-brand">${brandLockup({ size: 30 })}</div>
    <h2>عيادتك منظمة من الحجز<br />حتى الروشتة</h2>
    <p>نظام سهل وسريع على الكمبيوتر والموبايل، بالعربي والإنجليزي.</p>
    <div class="stats">
      <div><b>${esc(num(kpis.todayAppointments))}</b><span>موعد اليوم</span></div>
      <div><b>${esc(num(kpis.waiting))}</b><span>في الانتظار</span></div>
      <div><b>${kpis.attendance}%</b><span>نسبة الحضور</span></div>
    </div>
    <p style="font-size:13px;opacity:.85">${esc(num(kpis.attendanceDone))} زيارة مكتملة من ${esc(num(kpis.attendanceTotal))} موعد</p>
  </section>
  <section class="auth-main">
    <div class="auth-card">
      <div style="display:flex;justify-content:flex-end;margin-bottom:6px">${langSwitch('/login')}</div>
      <h1>تسجيل الدخول</h1>
      <p class="sub">ادخل بحسابك للوصول للوحة التحكم أو تطبيق الموبايل.</p>
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      <form method="post" action="/login">
        ${next ? `<input type="hidden" name="next" value="${esc(next)}" />` : ''}
        <div class="field">
          <label for="email">البريد الإلكتروني</label>
          <input id="email" name="email" type="email" required autocomplete="username" placeholder="admin@clinicos.app" dir="ltr" />
        </div>
        <div class="field">
          <label for="password">كلمة المرور</label>
          <input id="password" name="password" type="password" required autocomplete="current-password" placeholder="••••••••" dir="ltr" />
        </div>
        <button class="btn btn-block" type="submit">دخول</button>
      </form>
      <div class="demo-accounts">
        <h4>حسابات التجربة — اضغط لتعبئة البيانات</h4>
        ${DEMO.map(
          (d) => `<button class="demo-btn" type="button" data-email="${esc(d.email)}" data-pass="${esc(d.password)}">
          <span class="demo-line"><b>${esc(d.role)}</b> · ${esc(d.name)}</span>
          <span class="demo-line demo-cred" dir="ltr">${esc(d.email)} · ${esc(d.password)}</span>
          <span class="demo-note">${esc(d.note)}</span>
        </button>`
        ).join('\n        ')}
      </div>
      <p style="margin-top:14px;font-size:13px;color:#64748b;text-align:center"><a href="/" style="color:#0e6b5f"><span class="back-arrow">←</span> رجوع للصفحة الرئيسية</a></p>
    </div>
  </section>
</div>
<script>
  document.querySelectorAll('.demo-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.getElementById('email').value = btn.dataset.email;
      document.getElementById('password').value = btn.dataset.pass;
      document.getElementById('password').focus();
    });
  });
</script>`;

  return doc({
    title: 'تسجيل الدخول · Clinic OS',
    description: 'دخول Clinic OS بحساب المدير أو الطبيب أو المريض.',
    body,
  });
}
