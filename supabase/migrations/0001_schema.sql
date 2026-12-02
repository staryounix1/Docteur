-- ShifaClinic — المخطط الأساسي (Supabase / PostgreSQL)
-- يعتمد على auth.users في Supabase بدل جدول users محلي.

create extension if not exists pgcrypto;

do $$ begin
  create type public.user_role as enum ('patient', 'doctor', 'receptionist');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.appointment_status as enum ('pending', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'rescheduled');
exception when duplicate_object then null; end $$;

-- 1. الملفات الشخصية والأدوار
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'patient',
  full_name varchar(150) not null,
  phone varchar(20) unique,
  email varchar(150) unique,
  preferred_lang varchar(5) default 'ar',
  dark_mode boolean default false,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- 2. ملفات المرضى (البطاقة الطارئة)
create table if not exists public.patients (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  national_id_encrypted text,
  birth_date date,
  gender varchar(10),
  blood_type varchar(5),
  allergies_encrypted text,
  chronic_conditions_encrypted text,
  emergency_contact_name varchar(120),
  emergency_contact_phone varchar(20),
  city varchar(80)
);

-- 3. الأطباء
create table if not exists public.doctors (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  specialty varchar(120) not null,
  license_number varchar(60) not null,
  signature_url text,
  clinic_name varchar(150),
  consultation_fee numeric(10, 2) default 0
);

-- 4. العطل
create table if not exists public.clinic_holidays (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid references public.doctors (user_id) on delete cascade,
  holiday_date date not null,
  reason varchar(200)
);

-- 5. المواعيد والاستمارة
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references public.patients (user_id) on delete cascade,
  doctor_id uuid references public.doctors (user_id),
  scheduled_at timestamptz not null,
  is_walk_in boolean default false,
  is_follow_up boolean default false,
  status public.appointment_status default 'pending',
  whatsapp_reminder_sent boolean default false,
  created_by uuid references public.profiles (id),
  created_at timestamptz default now()
);

create table if not exists public.pre_visit_questionnaires (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid unique references public.appointments (id) on delete cascade,
  symptoms_encrypted text not null,
  duration_text varchar(100),
  current_medications_encrypted text,
  submitted_at timestamptz default now()
);

-- 6. الدور المباشر
create table if not exists public.queue_entries (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid unique references public.appointments (id) on delete cascade,
  doctor_id uuid references public.doctors (user_id),
  queue_number int not null,
  queue_date date default current_date,
  status varchar(20) default 'waiting',
  checked_in_at timestamptz default now()
);

-- 7. الاستشارات
create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid unique references public.appointments (id),
  patient_id uuid references public.patients (user_id),
  doctor_id uuid references public.doctors (user_id),
  diagnosis_encrypted text not null,
  clinical_notes_encrypted text,
  voice_note_url_encrypted text,
  next_control_date date,
  created_at timestamptz default now()
);

create table if not exists public.diagnosis_templates (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid references public.doctors (user_id) on delete cascade,
  title varchar(150) not null,
  default_diagnosis text not null,
  default_items_json jsonb not null default '[]'::jsonb
);

create table if not exists public.medications_catalog (
  id uuid primary key default gen_random_uuid(),
  brand_name varchar(150) not null,
  generic_name varchar(150),
  default_dosage varchar(80),
  form varchar(60)
);

-- 8. الوصفات
create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid references public.consultations (id),
  patient_id uuid references public.patients (user_id),
  doctor_id uuid references public.doctors (user_id),
  qr_verification_hash varchar(128) unique not null,
  pdf_url text,
  is_chronic_renewable boolean default false,
  issued_at timestamptz default now()
);

create table if not exists public.prescription_items (
  id uuid primary key default gen_random_uuid(),
  prescription_id uuid references public.prescriptions (id) on delete cascade,
  medication_id uuid references public.medications_catalog (id),
  medication_name varchar(150) not null,
  dosage varchar(100) not null,
  frequency_per_day int not null,
  duration_days int not null,
  instructions text
);

create table if not exists public.medication_reminders (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references public.patients (user_id) on delete cascade,
  prescription_item_id uuid references public.prescription_items (id) on delete cascade,
  reminder_times time[] not null,
  end_date date not null,
  is_active boolean default true
);

create table if not exists public.refill_requests (
  id uuid primary key default gen_random_uuid(),
  prescription_id uuid references public.prescriptions (id),
  patient_id uuid references public.patients (user_id),
  status varchar(20) default 'pending',
  doctor_note text,
  requested_at timestamptz default now()
);

-- 9. الأرشيف والمشاركة والتقييم
create table if not exists public.medical_documents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references public.patients (user_id) on delete cascade,
  category varchar(40) not null,
  title varchar(150) not null,
  file_url_encrypted text not null,
  exam_date date not null,
  uploaded_at timestamptz default now()
);

create table if not exists public.temporary_share_links (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references public.patients (user_id) on delete cascade,
  token_hash varchar(128) unique not null,
  recipient_label varchar(120),
  expires_at timestamptz not null,
  max_views int default 3,
  view_count int default 0,
  created_at timestamptz default now()
);

create table if not exists public.consultation_reviews (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid unique references public.consultations (id),
  patient_id uuid references public.patients (user_id),
  rating smallint check (rating between 1 and 5),
  comment text,
  created_at timestamptz default now()
);

-- 10. المالية والمخزون
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid unique references public.appointments (id),
  patient_id uuid references public.patients (user_id),
  amount numeric(10, 2) not null,
  paid_amount numeric(10, 2) default 0,
  payment_status varchar(20) default 'unpaid',
  payment_method varchar(30),
  issued_at timestamptz default now()
);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  clinic_doctor_id uuid references public.doctors (user_id) on delete cascade,
  item_name varchar(150) not null,
  category varchar(60),
  quantity int not null default 0,
  min_threshold int not null default 10,
  unit varchar(30),
  price numeric(10, 2) default 0,
  updated_at timestamptz default now()
);

-- 11. المتابعة والسجل
create table if not exists public.follow_up_messages (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid references public.consultations (id),
  patient_id uuid references public.patients (user_id),
  sender_id uuid references public.profiles (id),
  message_encrypted text not null,
  channel varchar(20) default 'app',
  direction varchar(10) default 'out',
  sent_at timestamptz default now()
);

create table if not exists public.audit_logs (
  id bigserial primary key,
  actor_id uuid references public.profiles (id),
  actor_role public.user_role not null,
  action_type varchar(80) not null,
  target_table varchar(60),
  target_id text,
  ip_address inet,
  created_at timestamptz default now()
);

-- فهارس
create index if not exists idx_appointments_scheduled on public.appointments (scheduled_at);
create index if not exists idx_appointments_patient on public.appointments (patient_id);
create index if not exists idx_queue_date on public.queue_entries (queue_date, status);
create index if not exists idx_consultations_patient on public.consultations (patient_id);
create index if not exists idx_prescriptions_patient on public.prescriptions (patient_id);
create index if not exists idx_documents_patient on public.medical_documents (patient_id);
create index if not exists idx_invoices_patient on public.invoices (patient_id);
create index if not exists idx_audit_created on public.audit_logs (created_at desc);

-- تحديث updated_at تلقائياً
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists trg_inventory_touch on public.inventory_items;
create trigger trg_inventory_touch before update on public.inventory_items
for each row execute function public.touch_updated_at();

-- سجل تعديلات إلحاقي
create or replace function public.write_audit()
returns trigger language plpgsql security definer as $$
declare
  v_role public.user_role;
begin
  select role into v_role from public.profiles where id = auth.uid();
  insert into public.audit_logs (actor_id, actor_role, action_type, target_table, target_id)
  values (auth.uid(), coalesce(v_role, 'patient'), lower(tg_op), tg_table_name, coalesce(new.id::text, old.id::text));
  return coalesce(new, old);
end $$;

drop trigger if exists trg_audit_consultations on public.consultations;
create trigger trg_audit_consultations after insert or update or delete on public.consultations
for each row execute function public.write_audit();

drop trigger if exists trg_audit_prescriptions on public.prescriptions;
create trigger trg_audit_prescriptions after insert or update or delete on public.prescriptions
for each row execute function public.write_audit();

drop trigger if exists trg_audit_appointments on public.appointments;
create trigger trg_audit_appointments after insert or update or delete on public.appointments
for each row execute function public.write_audit();
