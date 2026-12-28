# Clinic OS · كلينك أو إس

نظام إدارة عيادات عربي (RTL) من الحجز لحد الروشتة: صفحة تعريفية، لوحة تحكم للعيادة، وتطبيقين للموبايل — تطبيق الطبيب وتطبيق المريض — مع قاعدة بيانات حقيقية وبيانات تجريبية جاهزة.

An Arabic-first (RTL) clinic management system: landing page, clinic dashboard, doctor app and patient app, backed by a real SQLite database seeded with demo data.

![Landing page](docs/screenshots/01-landing.png)

## الشاشات · Screens

| Route | Screen |
| --- | --- |
| `/` | صفحة تعريفية: هيرو، كروت KPI، رسم بياني، كروت الأطباء، مميزات، أسعار |
| `/login` | تسجيل الدخول + ثلاثة حسابات تجريبية بضغطة واحدة |
| `/app` | لوحة التحكم: موعد اليوم، في الانتظار، نسبة الحضور، أداء 14 يوم، آخر النشاط |
| `/app/patients` | ملفات المرضى + إضافة مريض جديد |
| `/app/appointments` | جدول اليوم/غدًا/بعد غد مع تأكيد الحضور والإلغاء |
| `/app/reception` | دور الانتظار + حجز موعد سريع |
| `/app/visits` | الزيارة الطبية: تشخيص وروشتة وإصدار فاتورة |
| `/app/doctors` | الأطباء: التخصص، الغرفة، سعر الكشف، عدد المواعيد، الإيراد، التقييم |
| `/app/invoices` | الفواتير: إجمالي، مدفوع، طريقة الدفع، الحالة |
| `/app/lab` | المعمل: طلبات التحاليل وتحديث النتيجة |
| `/app/messages` | التواصل: رسائل واتساب واتصال والموقع |
| `/app/reports` | تقارير: المواعيد 14 يوم، الإيراد حسب الطبيب، التشخيصات، حالات المواعيد، طرق الدفع |
| `/app/settings` | بيانات العيادة والمستخدمون والصلاحيات |
| `/m/doctor` | تطبيق الطبيب: مواعيد اليوم، التشخيص والوصفة، طلب تحاليل |
| `/m/patient` | تطبيق المريض: موعدي، دوري، الروشتة، نتيجة التحليل، حجز موعد |

## حسابات التجربة · Demo accounts

| الدور | البريد | كلمة المرور | يفتح |
| --- | --- | --- | --- |
| مدير | `admin@clinicos.app` | `admin1234` | لوحة التحكم الكاملة `/app` |
| طبيب | `staff@clinicos.app` | `staff1234` | تطبيق الطبيب `/m/doctor` |
| مريض | `patient@clinicos.app` | `patient1234` | تطبيق المريض `/m/patient` |

من صفحة الدخول اضغط أي حساب لتعبئة البيانات، أو استخدم روابط الدخول السريع `/login/demo/admin` و `/login/demo/staff` و `/login/demo/patient`.

## التشغيل · Run

يتطلب Node.js 22.5 أو أحدث (يستخدم `node:sqlite` المدمج). لا توجد أي حزم خارجية — لا `npm install`.

```bash
git clone <repo-url> clinic-os && cd clinic-os
npm start                 # http://localhost:3000
```

قاعدة البيانات تُنشأ وتُزرع تلقائيًا في `data/clinic.db` عند أول تشغيل.

```bash
npm run seed              # زرع البيانات يدويًا (إذا كانت القاعدة فاضية)
npm run reset             # حذف القاعدة وإعادة الزرع من جديد
PORT=4000 npm start       # منفذ مختلف
```

## المكدس · Stack

- **Node.js 22** built-in HTTP server (no Express, no framework) — server-side rendered HTML on every request.
- **SQLite** via the built-in `node:sqlite` module (`DatabaseSync`), file at `data/clinic.db`.
- **Zero runtime dependencies** — nothing to install, nothing to build.
- Sessions: HMAC-signed cookie, passwords hashed with `scrypt` (`node:crypto`).
- Styling: one hand-written CSS file (`public/styles.css`), CSS grid/flex, RTL-first, responsive at 1080px and 760px.
- Fonts: Tajawal (Arabic + Latin) and Noto Color Emoji, self-hosted in `public/fonts`.
- Roles enforced server-side: `admin` → `/app`, `staff` → `/m/doctor`, `patient` → `/m/patient`. A patient hitting `/app` is redirected to the patient app, and a doctor cannot open another doctor's queue.

## البنية · Project structure

```
server.js              routing, sessions, form handlers, static files
src/db.js              SQLite connection + schema
src/seed.js            demo data (doctors, patients, appointments, visits, invoices, lab, messages)
src/queries.js         dashboard/report/portal SQL
src/auth.js            scrypt hashing + signed session cookies
src/format.js          Arabic money/date/time formatting
src/views/layout.js    HTML document, public nav, dashboard shell
src/views/landing.js   landing page
src/views/login.js     sign-in page
src/views/admin.js     dashboard + 10 dashboard screens
src/views/mobile.js    doctor app + patient app
public/styles.css      design system (teal #0e6b5f / blue #2563eb)
scripts/screenshot.sh  captures docs screenshots with headless Chrome
```

## البيانات · Data

الجداول: `users`, `doctors`, `patients`, `appointments`, `visits`, `invoices`, `lab_tests`, `messages`, `settings`.

البيانات التجريبية: 6 أطباء، 30 مريض، 530 موعد على 14 يوم (36 منهم اليوم)، 470 زيارة مع روشتة وفاتورة، 42 طلب تحليل، و12 رسالة.

كل الأرقام على الشاشات محسوبة من القاعدة نفسها:

- **موعد اليوم 36** — عدد مواعيد النهاردة.
- **في الانتظار 8** — مواعيد النهاردة بحالة «في الانتظار».
- **نسبة الحضور 94%** — 470 زيارة مكتملة من 500 موعد محسوم (مكتمل + ملغي + لم يحضر).

Mutations are real: تسجيل زيارة بيكتب في `visits` وبينشئ فاتورة في `invoices` وبيحوّل الموعد لمكتمل، وحجز موعد من الاستقبال أو من تطبيق المريض بيدخل في `appointments` بدور جديد، وتحديث نتيجة التحليل والرد على الرسائل وإضافة مريض كلها بتتحفظ في القاعدة.

## الصور · Photography

كل الصور محفوظة جوه الريبو في `public/img` (إجمالي ~510 كيلوبايت) بصيغة JPEG مضغوطة، ومفيش أي hotlink لموقع خارجي.

مصدر الصور: [Pexels](https://www.pexels.com) بترخيص الاستخدام المجاني (بدون إسناد إلزامي). أرقام الصور المستخدمة:
`7108329` (استقبال العيادة)، `39192382` (استشارة)، `38618417`، `32254667`، `37458147`، `32205061`، `35914331`، `37407202` (بورتريهات الأطباء)، `7108399` (عيادة الأسنان)، `8442094` و `4031415` (المعمل).

الصور مستخدمة كبورتريهات وأماكن في عرض تجريبي، والأسماء والأرقام كلها خيالية.

## الاستجابة · Responsive

اتفحصت الشاشات على 360 و390 و768 و1024 و1440 و1920 بكسل: القائمة بتتحول لشريط أفقي تحت 760، كروت الـ KPI بتستدير لعمود واحد، والجداول الواسعة بتعمل scroll أفقي جوه الكارت بدل ما تتضغط.

## ملاحظات · Notes

- بيانات العرض تجريبية، وصفحة الهبوط بتنتهي بعبارة «بيانات تجريبية للعرض.»
- الدخول السريع `/login/demo/<role>` مخصص للعرض فقط؛ عطّله بـ `DISABLE_QUICK_LOGIN=1`.
- غيّر `SESSION_SECRET` في بيئة الإنتاج.
