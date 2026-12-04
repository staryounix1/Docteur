# Docteur — شفاء كلينيك (ShifaClinic)

نظام طبي متكامل للموبايل يجمع ثلاث واجهات مستقلة بصلاحيات صارمة (RBAC): **المريض**، **الطبيب والعيادة**، و**الاستقبال / السكرتارية** — مع دعم كامل للعربية (RTL) والفرنسية والوضع الليلي.

هذا المستودع يجمع حاليًا **المواصفة الكاملة** و**تصاميم الشاشات** الجاهزة للتنفيذ (HTML مستقل + لقطات من الهاتف بعرض 390px).

## بنية المستودع

```
docs/
  specification.md          الخطة المرحلية، مخطط قاعدة البيانات (PostgreSQL + RLS)، تقسيم الشاشات
designs/
  html/                     11 شاشة HTML قابلة للمعاينة مباشرة في المتصفح
  screenshots/              لقطة مطابقة لكل شاشة من هاتف حقيقي (390px)
```

## الشاشات

| # | الشاشة | الملف |
|---|--------|-------|
| 01 | المريض — الرئيسية والدور المباشر | `designs/html/01-patient-home-live-queue.html` |
| 02 | المريض — حجز موعد واستمارة ما قبل الزيارة | `designs/html/02-patient-booking-previsit.html` |
| 03 | المريض — الملف الطبي والبطاقة الطارئة | `designs/html/03-patient-medical-file-emergency.html` |
| 04 | المريض — الوصفة الطبية ومنبه الدواء | `designs/html/04-patient-prescription-reminder.html` |
| 05 | المريض — أرشيف التحاليل والأشعة | `designs/html/05-patient-labs-imaging.html` |
| 06 | الطبيب — لوحة المواعيد وتدفق المرضى | `designs/html/06-doctor-dashboard-schedule.html` |
| 07 | الطبيب — الكشف وتحرير الوصفة QR | `designs/html/07-doctor-consultation-qr.html` |
| 08 | الطبيب — الإدارة المالية والمخزون | `designs/html/08-doctor-finance-inventory.html` |
| 09 | الاستقبال — تنظيم الدور وتسجيل الحضور | `designs/html/09-reception-desk-queue.html` |
| 10 | التواصل — المتابعة وإشعارات واتساب | `designs/html/10-followup-whatsapp.html` |
| 11 | الأمان — سجل التعديلات، اللغة والوضع الليلي | `designs/html/11-security-settings-audit.html` |

## أهم القرارات في المواصفة

- **العزل الأمني**: Row-Level Security على كل جدول + تشفير AES-256-GCM للحقول الطبية الحساسة.
- **ثلاثة أدوار صارمة**: `patient` / `doctor` / `receptionist`، مع منع الاستقبال برمجيًا من التشخيص والوصفات.
- **سجل تدقيق Append-only** لكل عملية حساسة (وصفة، إلغاء موعد، رابط مشاركة مؤقت).
- **وصفات PDF + QR** موقّعة بـ HMAC-SHA256 لتحقق الصيدلي، وروابط مشاركة مؤقتة للملف الطبي.
- **دور مباشر (Live Queue)** عبر WebSockets/SSE، وتكامل WhatsApp Business API للتذكيرات.

## تطبيق الأندرويد (mobile/)

تطبيق أصلي بـ **React Native + Expo** (SDK 54) وليس صفحة ويب: 11 شاشة تعمل، تنقّل حقيقي، حفظ محلي للبيانات، عربية RTL وفرنسية، ووضع ليلي.

```
mobile/
  App.tsx                 الموجّه وحاجز الأخطاء الخلفي
  src/store.tsx           حالة العيادة + الحفظ على الجهاز (AsyncStorage)
  src/screens/            11 شاشة
  src/components.tsx      نظام التصميم (Material 3)
  src/supabase.ts         عميل REST للمصادقة والقراءة/الكتابة
  android/                مشروع Gradle (يُعاد توليده بـ npx expo prebuild)
supabase/
  migrations/0001_schema.sql   الجداول والفهارس
  migrations/0002_rls.sql      سياسات RLS لكل دور
  migrations/0003_access_codes.sql  شيفرات دخول المرضى (SHA-256 + دالة تحقق)
  seed.sql                     بيانات أولية
```

**دخول المريض:** أول ما يظهر عند فتح التطبيق هو حقل شيفرة الملف الطبي. الاستقبال ينشئ حساب المريض
ويعرض شيفرة من 8 خانات (مثل `K7QM-4T9R`) يسلّمها له ورقياً أو عبر واتساب، ثم يدخل بها المريض مرة
واحدة فتبقى جلسته محفوظة على هاتفه. إعادة توليد الشيفرة من الاستقبال تُبطل القديمة.

**دخول الطاقم:** من رابط «دخول الطاقم» أسفل شاشة الشيفرة (`mobile/src/screens/login.tsx`)،
ولا يوجد تبديل أدوار من داخل الواجهات.

| الحساب | البريد | كلمة المرور | الواجهة |
|---|---|---|---|
| الطبيب | `doctor@shifa.ma` | `Shifa2026` | `doctor-home` |
| السكرتيرة | `secretaire@shifa.ma` | `Shifa2026` | `reception` |

شيفرات المرضى التجريبية في `mobile/src/data.ts`: نادية `K7QM-4T9R`، كريم `P2XH-8WND`،
سلمى `B5RJ-3LFA`، عمر `T9GY-6MCE`.

بناء APK محليًا:
```bash
cd mobile
npm install
export SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY_3=...
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
# الملف: android/app/build/outputs/apk/release/app-release.apk
```
