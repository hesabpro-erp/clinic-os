import { getSetting } from '../db.js';
import { localize, isEn, t } from '../i18n.js';

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function doc({ title, description = '', body, bodyClass = '', head = '' }) {
  const en = isEn();
  const html = `<!doctype html>
<html lang="${en ? 'en' : 'ar'}" dir="${en ? 'ltr' : 'rtl'}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="preload" href="/fonts/Tajawal-700.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/styles.css" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
${head}
</head>
<body class="${esc(bodyClass)}${en ? ' lang-en' : ''}">
${body}
</body>
</html>`;
  return localize(html, en ? 'en' : 'ar');
}



const MARK = (size = 26) => `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
  <rect x="1.5" y="1.5" width="29" height="29" rx="9" fill="currentColor" opacity="0.12"/>
  <path d="M16 8.5v15M8.5 16h15" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>
  <path d="M22.5 22.5l4 4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" opacity="0.55"/>
</svg>`;

export function brandLockup({ size = 26, wordmark = true, href = '/' } = {}) {
  return `<a class="brand-lockup" href="${href}">${MARK(size)}${wordmark ? '<span class="wordmark">Clinic OS</span>' : ''}</a>`;
}

// The switch names the language it switches to, in that language, and nothing else:
// an English page shows «عربي», an Arabic page shows EN.
export function langSwitch(path = '/') {
  const en = isEn();
  const q = (code) => `/lang/${code}?next=${encodeURIComponent(path)}`;
  // numeric entities keep the label out of the dictionary pass: it must render in its
  // own script, never translated to "Arabic"
  const label = en ? '&#1593;&#1585;&#1576;&#1610;' : 'EN';
  const target = en ? 'ar' : 'en';
  return `<span class="lang-switch" role="group" aria-label="Language">
    <a class="on" href="${q(target)}" hreflang="${target}" title="${en ? 'العربية' : 'English'}">${label}</a>
  </span>`;
}

const ICONS = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  stethoscope:
    '<path d="M5 3v5a4 4 0 0 0 8 0V3"/><path d="M9 12v3a5 5 0 0 0 10 0v-2"/><circle cx="19" cy="10" r="2"/>',
  flask: '<path d="M9 3h6"/><path d="M10 3v6l-5 8.2A3 3 0 0 0 7.6 21h8.8a3 3 0 0 0 2.6-3.8L14 9V3"/><path d="M7 15h10"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10.5 20a2 2 0 0 0 3 0"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6"/>',
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  tooth: '<path d="M12 3c2.2 0 3.4 1.1 4.6 1.1 1.4 0 2.4.9 2.4 2.9 0 2.6-1 4-1.6 6.6-.4 1.9-.6 3.6-1 4.8-.3.9-.9 1.4-1.6 1.4-1 0-1.3-.9-1.5-2.4-.2-1.6-.5-3-1.3-3s-1.1 1.4-1.3 3c-.2 1.5-.5 2.4-1.5 2.4-.7 0-1.3-.5-1.6-1.4-.4-1.2-.6-2.9-1-4.8C6.6 11 5.6 9.6 5.6 7c0-2 1-2.9 2.4-2.9C9.2 4.1 9.8 3 12 3z"/>',
  bone: '<path d="M7 17l10-10"/><path d="M8.5 5.5a2.5 2.5 0 1 0-3 3 2.5 2.5 0 1 0 3 3"/><path d="M15.5 18.5a2.5 2.5 0 1 0 3-3 2.5 2.5 0 1 0-3-3"/>',
  ear: '<path d="M7 8a5 5 0 0 1 10 0c0 2.5-1.6 3.4-2.8 4.4-1 .9-1.7 1.6-1.7 3.1a2.5 2.5 0 0 1-5 0"/><path d="M11 8a1.5 1.5 0 0 1 3 0"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18 16l.9 2.1 2.1.9-2.1.9L18 22l-.9-2.1-2.1-.9 2.1-.9z"/>',
  pill: '<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)"/><path d="M9 15l6-6"/>',
};

export function icon(name, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

export function globeIcon() {
  return `<svg class="globe" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/></svg>`;
}

export function publicNav({ active = '' } = {}) {
  const links = [
    ['/', 'الرئيسية'],
    ['/#appointments', 'المواعيد'],
    ['/#doctors', 'الأطباء'],
    ['/#patients', 'المرضى'],
    ['/#contact', 'تواصل معنا'],
  ];
  return `<header class="nav">
  <div class="nav-inner">
    ${brandLockup({ size: 28 })}
    <nav class="nav-links">
      ${links
        .map(([href, label]) => `<a href="${href}"${active === label ? ' style="color:#0e6b5f;font-weight:700"' : ''}>${label}</a>`)
        .join('\n      ')}
    </nav>
    <div class="nav-actions">
      ${langSwitch('/')}
      <a class="btn" href="/login">دخول</a>
    </div>
  </div>
</header>`;
}

export function publicFooter() {
  const clinic = getSetting('clinic_name', 'عيادة النيل التخصصية');
  return `<footer class="footer">
  <div class="footer-inner">
    <div>
      <div style="margin:0 0 8px">${brandLockup({ size: 26 })}</div>
      <p style="color:#64748b;font-size:13.5px;max-width:290px">نظام إدارة عيادات: مواعيد، مرضى، زيارات، فواتير ومعمل — كله في مكان واحد، على الكمبيوتر والموبايل.</p>
    </div>
    <div>
      <h4>النظام</h4>
      <ul><li><a href="/#features">المميزات</a></li><li><a href="/#departments">الأقسام</a></li><li><a href="/login">تسجيل الدخول</a></li></ul>
    </div>
    <div>
      <h4>العيادة</h4>
      <ul><li>${esc(clinic)}</li><li>${esc(getSetting('address', 'أسيوط - شارع الجمهورية'))}</li><li>${esc(getSetting('phone', '088 234 7788'))}</li></ul>
    </div>
    <div>
      <h4>الدعم</h4>
      <ul><li>دليل الاستخدام</li><li>الأسئلة الشائعة</li><li>سياسة الخصوصية</li></ul>
    </div>
  </div>
  <div class="note">© 2026 Clinic OS</div>
</footer>`;
}

const NAV = [
  ['/app', 'الرئيسية'],
  ['/app/patients', 'المرضى'],
  ['/app/appointments', 'المواعيد'],
  ['/app/reception', 'الاستقبال'],
  ['/app/visits', 'الزيارة الطبية'],
  ['/app/doctors', 'الأطباء'],
  ['/app/invoices', 'الفواتير'],
  ['/app/lab', 'المعمل'],
  ['/app/messages', 'التواصل'],
  ['/app/reports', 'التقارير'],
  ['/app/settings', 'الإعدادات'],
  ['/app/staff', 'المستخدمون'],
];

// A pager for any list that can outgrow its page. The caller supplies the link builder,
// so every current filter and the language travel with the page number.
export function pager({ page, pages, hrefFor }) {
  if (pages <= 1) return '';
  const link = (n, label, disabled) =>
    disabled
      ? `<span class="page-step is-off">${esc(label)}</span>`
      : `<a class="page-step" href="${esc(hrefFor(n))}">${esc(label)}</a>`;
  return `<nav class="pager" aria-label="pagination">
    ${link(page - 1, 'السابق', page <= 1)}
    <span class="page-now">صفحة ${page} من ${pages}</span>
    ${link(page + 1, 'التالي', page >= pages)}
  </nav>`;
}

export function adminShell({ user, title, active, content, flash = '', error = '' }) {
  const shell = `<div class="shell">
  <aside class="sidebar">
    <div class="side-brand">${brandLockup({ size: 24 })}</div>
    <nav class="side-nav">
      ${NAV.map(
        ([href, label]) => `<a href="${href}"${href === active ? ' class="active"' : ''}>${label}</a>`
      ).join('\n      ')}
    </nav>
    <div class="side-foot">
      <div class="who">${esc(user.name)}</div>
      <div>${esc(user.job_title)}</div>
      <form method="post" action="/logout" style="margin-top:8px">
        <button class="btn btn-sm btn-outline" type="submit" style="width:100%">تسجيل الخروج</button>
      </form>
    </div>
  </aside>
  <div class="backdrop" onclick="document.body.classList.remove('nav-open')"></div>
  <div class="main">
    <header class="topbar">
      <button class="nav-toggle" type="button" aria-label="القائمة" onclick="document.body.classList.toggle('nav-open')">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
      <h1>${esc(title)}</h1>
      <button class="icon-btn" type="button" title="التنبيهات">${icon('bell', 18)}<span class="dot">3</span></button>
      ${langSwitch('/app')}
      <span class="user-chip"><span class="avatar">${icon('user', 15)}</span>${esc(user.name)}</span>
    </header>
    <div class="content">
      ${flash ? `<div class="alert alert-ok">${esc(flash)}</div>` : ''}
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      ${content}
    </div>
  </div>
</div>`;
  return doc({ title: `${title} · Clinic OS`, description: title, body: shell });
}
