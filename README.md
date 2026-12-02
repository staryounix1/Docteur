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

## التالي

تحويل هذه التصاميم إلى تطبيق فعلي (Next.js + Supabase) وفق المراحل في `docs/specification.md`.
