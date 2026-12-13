# شعاع — نظام مركز أشعة تشخيصية | Shuaa Radiology

تطبيق ويندوز (Electron + SQLite) لإدارة مركز أشعة: حجز الأجهزة على شبكة زمنية، طابور فحص،
تقارير أطباء الأشعة بقوالب وطباعة، أطباء محوّلون ونسبهم، تسليم الأفلام والتقارير، وفواتير.
عربي/إنجليزي مع RTL كامل، وتصدير PDF و CSV.

Windows desktop app (Electron + SQLite) for a diagnostic imaging centre: per-machine slot
booking, exam worklist, radiologist reports with templates and printing, referring doctors
and their commission, film/report delivery, and invoices. Arabic/English with full RTL,
PDF and CSV export.

---

## التشغيل | Run

```bash
npm install
npm start
```

بناء نسخة ويندوز | Build the Windows installers:

```bash
npm run dist:win     # → dist/Shuaa-Radiology-Setup-1.0.0-x64.exe + Shuaa-Radiology-Portable-1.0.0-x64.exe
```

قاعدة البيانات تُنشأ أول تشغيل في `%APPDATA%\Shuaa Radiology\shuaa.sqlite` مع بيانات تجريبية
(٦ أجهزة، ١٥ فحصًا، ١٤ مريضًا، جدول كامل لليوم). زر «فتح قاعدة البيانات» في الإعدادات يفتح مجلدها.

The database is created on first run at `%APPDATA%\Shuaa Radiology\shuaa.sqlite` with demo data
(6 machines, 15 exams, 14 patients, a full day of appointments). "Open database folder" in
Settings reveals it.

## الشاشات | Screens

| | |
|---|---|
| ![لوحة التشغيل](docs/screens/01-dashboard.png) | ![الحجز](docs/screens/02-schedule.png) |
| لوحة التشغيل — إشغال الأجهزة، الطابور الحالي، إيراد اليوم | شبكة زمنية لكل جهاز، فتحة كل ١٥–٣٠ دقيقة |
| ![منع التعارض](docs/screens/03-slot-conflict.png) | ![طابور الفحص](docs/screens/06-worklist.png) |
| محاولة حجز فوق موعد قائم: القاعدة ترفض الوقت | طابور الفحص بأربع حالات وزر إجراء لكل كارت |
| ![محرر التقرير](docs/screens/09-report-editor.png) | ![فاتورة](docs/screens/15-invoice-detail.png) |
| محرر التقرير مع القوالب والاعتماد والطباعة | فاتورة بتفاصيل ومدفوعات ومتبقي |
| ![ملف المريض](docs/screens/17-patient-file.png) | ![الأطباء المحوّلون](docs/screens/18-doctors.png) |
| ملف المريض: زيارات، تقارير، فواتير | نسب الأطباء المحوّلين والمستحق |
| ![التسليم](docs/screens/11-delivery.png) | ![الإعدادات](docs/screens/19-settings.png) |
| تسليم الأفلام والتقارير بسجل | بيانات المركز والأجهزة وقائمة الفحوصات |
| ![English](docs/screens/20-dashboard-en.png) | ![English schedule](docs/screens/21-schedule-en.png) |
| English / LTR | English / LTR grid |

مخرجات الطباعة | Printed output:

- [`docs/shuaa-report-sample.pdf`](docs/shuaa-report-sample.pdf) — تقرير أشعة معتمد
- [`docs/shuaa-invoice-sample.pdf`](docs/shuaa-invoice-sample.pdf) — فاتورة
- [`docs/shuaa-day-sheet-sample.pdf`](docs/shuaa-day-sheet-sample.pdf) — جدول فحوصات اليوم

## المميزات | What it does

- **الحجز على الأجهزة**: كل جهاز له مدة فتحة وفترة عمل (أشعة عادية ١٥ دقيقة، مقطعية ٢٠، رنين ٣٠، سونار ١٥).
  الضغط على فتحة فاضية يفتح حجزًا معبأ بالجهاز والوقت.
- **منع التعارض من قاعدة البيانات**: مش من الشاشة. Trigger على `appointments` (insert و update) يرفض أي
  تداخل على نفس الجهاز برسالة `MACHINE_SLOT_CONFLICT`، ويرفض أيضًا `end_at <= start_at`. حتى لو نادى
  أحد الـ API مباشرة، القاعدة ترفض.
- **طابور الفحص**: وصل → جاري الفحص → تم الفحص → تم التقرير → تم التسليم، مع دقائق انتظار محسوبة،
  أولوية (عادي/مستعجل/طارئ) وأزرار إجراء مباشرة.
- **التقارير**: قوالب لكل نوع أشعة (تقنية/وصف/انطباع) بالعربي والإنجليزي، ملاحظات إكلينيكية، اعتماد
  نهائي مع تسجيل طبيب الأشعة، معاينة وطباعة، وتصدير PDF.
- **الأطباء المحوّلون**: نسبة لكل طبيب، عدد الفحوصات، إجمالي الإيراد، والمستحق (إجمالي × نسبة) — إجمالي
  وهذا الشهر.
- **التسليم**: تسجيل من استلم الأفلام (المريض/مرافق/ولي أمر)، عدد الأفلام، الوسيط (فيلم/CD/ورق)،
  وهل استلم نسخة التقرير.
- **الفواتير**: بند الفحص، خصم، مدفوعات متعددة (نقدي/كارت/تحويل)، وحالة تلقائية (غير مدفوع/جزئي/مدفوع).
- **تصدير**: CSV لكل شاشة، وPDF للتقرير والفاتورة وجدول اليوم، وطباعة مباشرة.
- **عربي/إنجليزي**: تبديل فوري مع RTL/LTR كامل، خط El Messiri مضمّن داخل التطبيق.

## البنية | Structure

```
src/main/       main.js (IPC + الاستعلامات) · db.js (sql.js + حفظ الملف) · schema.js · seed.js · print.js
src/preload/    preload.js — جسر آمن (contextIsolation، بدون nodeIntegration)
src/renderer/   index.html · app.css · app.js · util.js · i18n.js · views/*.js
build/          icon.ico
```

- **قاعدة البيانات**: SQLite حقيقي عبر `sql.js` (نفس محرك SQLite، بدون أي اعتماد أصلي/compilation)،
  يُحفظ في ملف `.sqlite` بعد كل عملية كتابة داخل transaction.
- **الأمان**: `contextIsolation: true`، `nodeIntegration: false`، كل الوصول للقاعدة عبر IPC
  بقائمة أوامر محددة، وCSP على الصفحة.
- **بدون اتصال**: لا يحتاج إنترنت ولا سيرفر.

## ملاحظات | Notes

- الملفات المصدّرة (PDF/CSV) تفتح نافذة حفظ النظام — تم اختبار مولّد الـ PDF نفسه، وفتح نافذة الحفظ
  لم يُضغط آليًا.
- الطباعة تستخدم طابعة النظام الافتراضية.
- التطبيق غير موقّع رقميًا، فهيظهر تحذير SmartScreen مرة واحدة (More info → Run).


## لقطات مختارة | Screenshots

الصور التالية مأخوذة من بيانات تجريبية.

![لوحة التشغيل](screenshots/01-dashboard.png)
*لوحة التشغيل ومؤشرات المركز.*

![جدول الأجهزة](screenshots/02-schedule.png)
*جدول حجز أجهزة الأشعة.*

![حجز موعد](screenshots/03-slot-conflict.png)
*حجز موعد على جهاز الأشعة.*

![طابور الفحوصات](screenshots/06-worklist.png)
*طابور الفحوصات ومراحلها.*

![تقارير الأشعة](screenshots/10-reports-after-final.png)
*قائمة التقارير بعد إتمام الفحوصات.*

![نموذج التسليم](screenshots/11-delivery.png)
*نموذج تسجيل تسليم الأفلام والتقارير.*

![الفواتير](screenshots/14-invoices.png)
*الفواتير والمدفوعات.*

![لوحة التحكم بالإنجليزية](screenshots/20-dashboard-en.png)
*لوحة التحكم باللغة الإنجليزية.*
