import { doc, publicNav, publicFooter, esc, icon } from './layout.js';
import { money, num, arDayMonth } from '../format.js';

function bars(series, cls = 'mini-bars') {
  const max = Math.max(...series.map((s) => s.total), 1);
  return `<div class="${cls}">
      ${series
        .map((s) => {
          const h = Math.max(10, Math.round((s.total / max) * 100));
          return `<span style="height:${h}%" title="${esc(arDayMonth(s.day))} · ${esc(num(s.total))} موعد"></span>`;
        })
        .join('\n      ')}
    </div>`;
}

export function landingPage({ kpis, series, featured }) {
  const body = `${publicNav({ active: 'الرئيسية' })}
<main id="top">
  <section class="hero">
    <div class="hero-inner">
      <div class="hero-copy">
        <h1>عيادتك منظمة من الحجز<br />حتى الروشتة</h1>
        <p>نظام سهل وسريع على الكمبيوتر والموبايل، بالعربي والإنجليزي.</p>
        <div class="hero-actions">
          <a class="btn" href="/login">جرب دلوقتي</a>
          <a class="btn btn-ghost" href="#appointments">شاهد العرض</a>
        </div>
      </div>
      <div class="hero-card">
        <div class="mini-grid">
          <div class="mini-kpi"><div class="v">${num(kpis.todayAppointments)}</div><div class="l">موعد اليوم</div></div>
          <div class="mini-kpi"><div class="v">${num(kpis.waiting)}</div><div class="l">في الانتظار</div></div>
          <div class="mini-kpi"><div class="v">${kpis.attendance}%</div><div class="l">نسبة الحضور</div></div>
        </div>
        ${bars(series.slice(-12))}
      </div>
    </div>
    <div class="hero-phone">
      <div class="phone-mock">
        <div class="phone-screen">
          <div class="phone-head">Today's schedule</div>
          <div class="phone-rows">
            ${featured
              .map(
                (f) => `<div class="phone-row"><span>${esc(f.title)}</span><img class="phone-av" src="${esc(f.img)}" alt="" loading="lazy" /></div>`
              )
              .join('\n            ')}
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="products-strip" id="doctors">
    <div class="strip-inner">
      <div></div>
      <div class="strip-cards">
        ${featured
          .map(
            (f) => `<div class="product-card doc-card">
          <div class="product-thumb"><img src="${esc(f.img)}" alt="${esc(f.title)}" loading="lazy" /></div>
          <h4>${esc(f.title)}</h4>
          <div class="sub">${esc(f.sub)}</div>
        </div>`
          )
          .join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section" id="patients">
    <div class="section-head">
      <h2>كل حاجة العيادة محتاجاها في نظام واحد</h2>
      <p>من حجز الموعد لحد نتيجة التحليل والفاتورة، الشغل كله ماشي في مكان واحد.</p>
    </div>
    <div class="feature-grid">
      <div class="feature"><div class="ico">${icon('calendar')}</div><h3>مواعيد ودور منظم</h3><p>المريض يحجز من الموقع أو الاستقبال يسجله، والدور بيتوزع على الأطباء لوحده.</p></div>
      <div class="feature"><div class="ico">${icon('stethoscope')}</div><h3>زيارة وروشتة</h3><p>الطبيب يكتب التشخيص والروشتة من الموبايل، وتتسجل في ملف المريض فورًا.</p></div>
      <div class="feature"><div class="ico">${icon('flask')}</div><h3>معمل وتحاليل</h3><p>اطلب التحليل من الزيارة، وتابع النتيجة لحد ما تبقى جاهزة للمريض.</p></div>
      <div class="feature"><div class="ico">${icon('receipt')}</div><h3>فواتير وإيرادات</h3><p>فاتورة لكل زيارة، مدفوع وآجل، وتقرير إيرادات لكل طبيب وكل شهر.</p></div>
    </div>
  </section>

  <section class="photo-strip">
    <div class="photo-strip-inner">
      <figure class="photo-tile">
        <img src="/img/clinic-reception.jpg" alt="استقبال العيادة" loading="lazy" />
        <figcaption>استقبال يسجل الحضور ويوزع الدور</figcaption>
      </figure>
      <figure class="photo-tile">
        <img src="/img/clinic-dental.jpg" alt="عيادة الأسنان" loading="lazy" />
        <figcaption>عيادة أسنان مجهزة بغرفة مستقلة</figcaption>
      </figure>
      <figure class="photo-tile">
        <img src="/img/clinic-microscope.jpg" alt="معمل التحاليل" loading="lazy" />
        <figcaption>معمل بيجهز النتيجة ويرفعها للمريض</figcaption>
      </figure>
    </div>
  </section>

  <section class="section" id="appointments" style="padding-top:0">
    <div class="section-head">
      <h2>من الحجز للروشتة في ثلاث خطوات</h2>
      <p>لوحة تحكم للعيادة، وتطبيقين للموبايل: تطبيق الطبيب وتطبيق المريض.</p>
    </div>
    <div class="steps">
      <div class="step"><div class="n">1</div><h3>أضف الأطباء والمواعيد</h3><p>كل طبيب بتخصصه وغرفته وسعر الكشف ومواعيد عمله في الأسبوع.</p></div>
      <div class="step"><div class="n">2</div><h3>سجّل الحضور والدور</h3><p>الاستقبال يأكد الحضور، والنظام يحدد دور كل مريض عند كل طبيب.</p></div>
      <div class="step"><div class="n">3</div><h3>اكتب الروشتة وحصّل</h3><p>الطبيب يكتب التشخيص والروشتة، والفاتورة تتولد تلقائيًا على الزيارة.</p></div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="card" style="padding:26px">
      <div class="card-head">
        <h3 style="font-size:20px">الأداء خلال 14 يوم</h3>
        <span class="muted">إجمالي ${esc(num(series.reduce((a, s) => a + s.total, 0)))} موعد</span>
      </div>
      <div class="chart" style="height:180px">
        ${series
          .map((s, i) => {
            const max = Math.max(...series.map((x) => x.total), 1);
            const h = Math.max(8, Math.round((s.total / max) * 100));
            return `<div class="col"><div class="val">${esc(num(s.total))}</div><div class="bar ${i % 2 === 0 ? 'bar-teal' : 'bar-blue'}" style="height:${h}%" title="${esc(arDayMonth(s.day))}"></div></div>`;
          })
          .join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section" id="pricing" style="padding-top:0">
    <div class="section-head">
      <h2>أسعار واضحة للعيادة الواحدة والمجمع</h2>
      <p>ابدأ مجانًا 14 يوم، وبعدها اختار الباقة اللي على قد شغلك.</p>
    </div>
    <div class="plans">
      <div class="plan">
        <h3>طبيب</h3>
        <div class="price">299 ج<small> / شهريًا</small></div>
        <ul><li>طبيب واحد ومواعيده</li><li>ملفات المرضى والروشتات</li><li>فواتير وتحصيل</li><li>تطبيق المريض</li></ul>
        <a class="btn btn-outline" href="/login">ابدأ الآن</a>
      </div>
      <div class="plan highlight">
        <h3>عيادة</h3>
        <div class="price">599 ج<small> / شهريًا</small></div>
        <ul><li>حتى 6 أطباء وغرف</li><li>استقبال ودور وانتظار</li><li>معمل وتحاليل</li><li>تطبيق الطبيب والمريض</li></ul>
        <a class="btn" href="/login">ابدأ الآن</a>
      </div>
      <div class="plan">
        <h3>مجمع طبي</h3>
        <div class="price">999 ج<small> / شهريًا</small></div>
        <ul><li>أطباء وفروع غير محدودة</li><li>تقارير موحدة لكل الفروع</li><li>ربط المعمل والأشعة</li><li>دعم أولوية</li></ul>
        <a class="btn btn-outline" href="/login">تواصل معنا</a>
      </div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="cta-band">
      <div>
        <h2>جاهز تنظم عيادتك؟</h2>
        <p>ثلاث حسابات تجريبية جاهزة: مدير العيادة، الطبيب، والمريض.</p>
      </div>
      <a class="btn" href="/login">دخول التجربة</a>
    </div>
  </section>
</main>
${publicFooter()}`;

  return doc({
    title: 'Clinic OS · عيادتك منظمة من الحجز حتى الروشتة',
    description:
      'نظام إدارة عيادات عربي: حجز مواعيد، دور وانتظار، ملفات مرضى، روشتات، معمل، فواتير وتقارير — مع تطبيق للطبيب وتطبيق للمريض.',
    body,
    bodyClass: 'public',
  });
}
