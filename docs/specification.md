# خطة التنفيذ، هيكل قاعدة البيانات، وتقسيم الشاشات — تطبيق شفاء كلينيك (ShifaClinic)

نظام طبي متكامل للموبايل يجمع ثلاث واجهات مستقلة بصلاحيات صارمة (RBAC): **المريض**، **الطبيب والعيادة**، و**السكرتارية / الاستقبال**، مع دعم كامل للغة العربية (RTL) والفرنسية (Bilingual AR/FR) والوضع الليلي (Dark Mode).

---

## أولاً: خطة التنفيذ المرحلية (Implementation Plan)

### المرحلة 1: التأسيس الأمني وقاعدة البيانات (الأسبوع 1–2)
1. **قاعدة البيانات والعزل الأمني:**
   - إعداد قاعدة بيانات **PostgreSQL** مع تفعيل **Row-Level Security (RLS)** على مستوى كل جدول لفصل بيانات المرضى والأطباء والسكرتارية.
   - تشفير الحقول الطبية الحساسة (التشخيص، الملاحظات الصوتية/النصية، نتائج التحاليل، الحساسيات) باستخدام **AES-256-GCM** على مستوى التطبيق.
2. **المصادقة والصلاحيات (RBAC):**
   - مصادقة متعددة العوامل (OTP عبر الهاتف/البريد + JWT قصير العمر).
   - 3 أدوار صارمة: `patient`، `doctor`، `receptionist`.
   - منع دور `receptionist` برمجياً وعلى مستوى RLS من قراءة جداول `consultations` أو تعديل `prescriptions`.
3. **سجل التدقيق (Audit Log):**
   - تسجيل تلقائي غير قابل للتعديل (Append-only) لكل عملية حساسة: تعديل وصفة، إلغاء موعد، إنشاء رابط مشاركة مؤقت، أو الاطلاع على ملف مريض.

### المرحلة 2: الخدمات الخلفية والتكاملات (الأسبوع 3–4)
1. **تتبع الدور المباشر (Live Queue):**
   - قناة **WebSockets / Server-Sent Events** لتحديث رقم الدور وعدد المنتظرين لحظة بلحظة في واجهة المريض والاستقبال والطبيب.
2. **توليد الوصفات والتقارير (PDF + QR Code):**
   - محرك توليد PDF بهوية العيادة وتوقيع الطبيب الرقمي، مرفق برمز **QR Code** مشفّر (HMAC-SHA256) يتيح للصيدلي التحقق من صحة الوصفة دون كشف بيانات غير مصرح بها.
3. **التواصل والإشعارات (WhatsApp + Push):**
   - ربط **WhatsApp Business API** وإشعارات التطبيق لتأكيد المواعيد، تذكيرات قبل الزيارة، تنبيهات مواعيد المراقبة (`Visite de contrôle`)، ومنبه الدواء.
4. **مشاركة الملف الطبي المؤقتة:**
   - توليد روابط مؤقتة (`signed_token` + تاريخ انتهاء صلاحية + عدد مرات فتح محدد) لمشاركة الملف مع طبيب آخر أو مختبر.

### المرحلة 3: بناء واجهات الموبايل (الأسبوع 5–7)
- تطبيق موبايل موحد يكيّف القوائم والشاشات حسب الدور المسجل، مع تبديل فوري بين العربية والفرنسية والوضعين النهاري والليلي.

### المرحلة 4: الاختبار الأمني والنشر (الأسبوع 8)
- اختبارات اختراق الصلاحيات (IDOR / Privilege Escalation)، مراجعة التوافق مع حماية المعطيات الشخصية، والنشر السحابي الآمن.

---

## ثانياً: هيكل قاعدة البيانات (Database Schema — PostgreSQL)

```sql
-- 1. المستخدمون والأدوار
CREATE TYPE user_role AS ENUM ('patient', 'doctor', 'receptionist');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role user_role NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(150) UNIQUE,
  password_hash TEXT NOT NULL,
  preferred_lang VARCHAR(5) DEFAULT 'ar', -- 'ar' | 'fr'
  dark_mode BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ملفات المرضى والبطاقة الطارئة (Medical ID)
CREATE TABLE patients (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  national_id_encrypted TEXT,
  birth_date DATE NOT NULL,
  gender VARCHAR(10),
  blood_type VARCHAR(5), -- e.g. 'O+', 'A-'
  allergies_encrypted TEXT, -- مشفر AES-256
  chronic_conditions_encrypted TEXT, -- مشفر AES-256
  emergency_contact_name VARCHAR(120),
  emergency_contact_phone VARCHAR(20)
);

-- 3. ملفات الأطباء والسكرتارية
CREATE TABLE doctors (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  specialty VARCHAR(120) NOT NULL,
  license_number VARCHAR(60) NOT NULL,
  signature_url TEXT,
  clinic_name VARCHAR(150),
  consultation_fee NUMERIC(10,2) DEFAULT 0
);

-- 4. جدول العطل وأوقات العمل
CREATE TABLE clinic_holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID REFERENCES doctors(user_id),
  holiday_date DATE NOT NULL,
  reason VARCHAR(200)
);

-- 5. المواعيد واستمارة ما قبل الزيارة
CREATE TYPE appointment_status AS ENUM ('pending', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'rescheduled');

CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(user_id),
  doctor_id UUID REFERENCES doctors(user_id),
  scheduled_at TIMESTAMPTZ NOT NULL,
  is_walk_in BOOLEAN DEFAULT FALSE, -- للمرضى الحاضرين بدون حجز مسبق
  is_follow_up BOOLEAN DEFAULT FALSE, -- Visite de contrôle
  status appointment_status DEFAULT 'pending',
  whatsapp_reminder_sent BOOLEAN DEFAULT FALSE,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE pre_visit_questionnaires (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
  symptoms_encrypted TEXT NOT NULL,
  duration_text VARCHAR(100),
  current_medications_encrypted TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. تتبع الدور المباشر (Live Queue)
CREATE TABLE queue_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES doctors(user_id),
  queue_number INT NOT NULL,
  queue_date DATE DEFAULT CURRENT_DATE,
  status VARCHAR(20) DEFAULT 'waiting', -- 'waiting' | 'called' | 'done' | 'skipped'
  checked_in_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. الاستشارات الطبية والتشخيص (محظور على السكرتارية عبر RLS)
CREATE TABLE consultations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID UNIQUE REFERENCES appointments(id),
  patient_id UUID REFERENCES patients(user_id),
  doctor_id UUID REFERENCES doctors(user_id),
  diagnosis_encrypted TEXT NOT NULL,
  clinical_notes_encrypted TEXT,
  voice_note_url_encrypted TEXT, -- ملخص صوتي للطبيب
  next_control_date DATE, -- جدولة موعد المراقبة
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. قوالب التشخيص وقاعدة بيانات الأدوية
CREATE TABLE diagnosis_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID REFERENCES doctors(user_id),
  title VARCHAR(150) NOT NULL,
  default_diagnosis TEXT NOT NULL,
  default_items_json JSONB NOT NULL
);

CREATE TABLE medications_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name VARCHAR(150) NOT NULL,
  generic_name VARCHAR(150),
  default_dosage VARCHAR(80),
  form VARCHAR(60) -- قرص، شراب، حقنة...
);

-- 9. الوصفات الطبية الإلكترونية (Ordonnance + QR) وخطوط الدواء
CREATE TABLE prescriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id UUID REFERENCES consultations(id),
  patient_id UUID REFERENCES patients(user_id),
  doctor_id UUID REFERENCES doctors(user_id),
  qr_verification_hash VARCHAR(128) UNIQUE NOT NULL,
  pdf_url TEXT,
  is_chronic_renewable BOOLEAN DEFAULT FALSE,
  issued_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE prescription_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id UUID REFERENCES prescriptions(id) ON DELETE CASCADE,
  medication_id UUID REFERENCES medications_catalog(id),
  medication_name VARCHAR(150) NOT NULL,
  dosage VARCHAR(100) NOT NULL,
  frequency_per_day INT NOT NULL,
  duration_days INT NOT NULL,
  instructions TEXT
);

CREATE TABLE medication_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(user_id),
  prescription_item_id UUID REFERENCES prescription_items(id) ON DELETE CASCADE,
  reminder_times TIME[] NOT NULL,
  end_date DATE NOT NULL,
  is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE refill_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id UUID REFERENCES prescriptions(id),
  patient_id UUID REFERENCES patients(user_id),
  status VARCHAR(20) DEFAULT 'pending', -- 'pending' | 'approved' | 'visit_required'
  doctor_note TEXT,
  requested_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. أرشيف التحاليل والأشعة والمشاركة المؤقتة والتقييم
CREATE TABLE medical_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(user_id),
  category VARCHAR(40) NOT NULL, -- 'blood_test' | 'radiology' | 'echo' | 'other'
  title VARCHAR(150) NOT NULL,
  file_url_encrypted TEXT NOT NULL,
  exam_date DATE NOT NULL,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE temporary_share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(user_id),
  token_hash VARCHAR(128) UNIQUE NOT NULL,
  recipient_label VARCHAR(120),
  expires_at TIMESTAMPTZ NOT NULL,
  max_views INT DEFAULT 3,
  view_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE consultation_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id UUID UNIQUE REFERENCES consultations(id),
  patient_id UUID REFERENCES patients(user_id),
  rating SMALLINT CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. الإدارة المالية والمخزون
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID UNIQUE REFERENCES appointments(id),
  patient_id UUID REFERENCES patients(user_id),
  amount NUMERIC(10,2) NOT NULL,
  paid_amount NUMERIC(10,2) DEFAULT 0,
  payment_status VARCHAR(20) DEFAULT 'unpaid', -- 'paid' | 'partial' | 'unpaid'
  payment_method VARCHAR(30),
  issued_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_doctor_id UUID REFERENCES doctors(user_id),
  item_name VARCHAR(150) NOT NULL,
  category VARCHAR(60),
  quantity INT NOT NULL DEFAULT 0,
  min_threshold INT NOT NULL DEFAULT 10,
  unit VARCHAR(30),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. المتابعة بعد الكشف وسجل الأمان
CREATE TABLE follow_up_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id UUID REFERENCES consultations(id),
  sender_id UUID REFERENCES users(id),
  message_encrypted TEXT NOT NULL,
  channel_open BOOLEAN DEFAULT TRUE,
  sent_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_id UUID REFERENCES users(id),
  actor_role user_role NOT NULL,
  action_type VARCHAR(80) NOT NULL, -- 'CREATE_SHARE_LINK', 'CANCEL_APPT', 'UPDATE_RX', etc.
  target_table VARCHAR(60),
  target_id UUID,
  ip_address INET,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## ثالثاً: تقسيم الشاشات الرئيسية لكل دور (11 شاشة تغطي 27 خاصية)

### 1. واجهة المريض (5 شاشات — 12 خاصية)
1. **الرئيسية للمريض (`PatientHome`)**: تتبع الدور المباشر (Live Queue)، الموعد القادم، منبه الدواء اليومي، إجراءات سريعة، وتبديل اللغة والوضع الليلي.
2. **حجز المواعيد واستمارة ما قبل الزيارة (`BookAppointment`)**: الأوقات المتاحة، حجز/تعديل/إلغاء، تعبئة الأعراض والمدة والأدوية الحالية، وتذكير واتساب.
3. **الملف الطبي والبطاقة الطارئة (`MedicalRecord`)**: البطاقة الصحية الطارئة (فصيلة الدم، الحساسية، الأمراض المزمنة)، سجل الزيارات والتشخيص، تصدير التقرير الطبي الكامل، مشاركة الملف مؤقتاً، وتقييم جودة الخدمة.
4. **الوصفات الطبية ومنبه الدواء (`PrescriptionsAndMeds`)**: عرض الوصفة (`Ordonnance`) وتحميل PDF مع رمز QR للتحقق، منبه مواعيد الدواء، وطلب تجديد وصفة شهرية للأمراض المزمنة.
5. **أرشيف التحاليل والأشعة (`LabResultsArchive`)**: رفع صور أو PDF، التنظيم الزمني وحسب نوع الفحص (تحليل دم، راديو، إيكو)، ومقارنة النتائج.

### 2. لوحة الطبيب والعيادة (3 شاشات — 8 خصائص)
6. **لوحة الطبيب وجدول المواعيد (`DoctorDashboard`)**: قبول/تأجيل المواعيد، إغلاق أيام العطل، تنظيم تدفق المرضى اليومي، والوصول السريع للكشف والمتابعة.
7. **شاشة الكشف وتحرير الوصفة (`ConsultationEditor`)**: قوالب التشخيص والوصفات، الإكمال التلقائي للأدوية، ملاحظة سريعة/ملخص صوتي، جدولة موعد المراقبة (`Visite de contrôle`)، وتوليد وصفة PDF احترافية مع QR Code وتوقيع الطبيب.
8. **الإدارة المالية والمخزون (`FinanceAndInventory`)**: تتبع الفواتير والمدفوعات، إحصائيات يومية وشهرية (الزيارات، المداخيل، المواعيد الملغاة)، ومراقبة مخزون المستهلكات مع تنبيهات النفاد.

### 3. واجهة الاستقبال، التواصل والأمان (3 شاشات — 7 خصائص)
9. **واجهة السكرتارية والاستقبال (`ReceptionDesk`)**: إدارة المواعيد، تسجيل المرضى الحاضرين بدون حجز مسبق (`Walk-in`)، تنظيم الدور، مع إخفاء التشخيص السري ومنع تعديل الوصفات.
10. **المتابعة بعد الكشف وإشعارات واتساب (`FollowUpMessages`)**: قناة رسائل نصية محدودة يفتحها الطبيب، وحالة إرسال تأكيدات وتذكيرات واتساب والتطبيق.
11. **الحماية وسجل التعديلات والإعدادات (`SecurityAndSettings`)**: سجل التعديلات والأمان (`Audit Log`)، إعدادات الخصوصية والتشفير، تبديل اللغة (العربية / الفرنسية)، وتفعيل الوضع الليلي (`Dark Mode`).
