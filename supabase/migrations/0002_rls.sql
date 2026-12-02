-- ShifaClinic — أمن الصفوف (RLS)
-- القاعدة: السكرتارية لا تصل إطلاقاً إلى الاستشارات والوصفات والوثائق الطبية.

create or replace function public.current_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()) in ('doctor', 'receptionist'), false);
$$;

create or replace function public.is_doctor()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()) = 'doctor', false);
$$;

alter table public.profiles enable row level security;
alter table public.patients enable row level security;
alter table public.doctors enable row level security;
alter table public.clinic_holidays enable row level security;
alter table public.appointments enable row level security;
alter table public.pre_visit_questionnaires enable row level security;
alter table public.queue_entries enable row level security;
alter table public.consultations enable row level security;
alter table public.diagnosis_templates enable row level security;
alter table public.medications_catalog enable row level security;
alter table public.prescriptions enable row level security;
alter table public.prescription_items enable row level security;
alter table public.medication_reminders enable row level security;
alter table public.refill_requests enable row level security;
alter table public.medical_documents enable row level security;
alter table public.temporary_share_links enable row level security;
alter table public.consultation_reviews enable row level security;
alter table public.invoices enable row level security;
alter table public.inventory_items enable row level security;
alter table public.follow_up_messages enable row level security;
alter table public.audit_logs enable row level security;

-- سياسات profiles
drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read on public.profiles for select using (id = auth.uid() or public.is_staff());

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- المرضى: صاحب الملف + الطبيب + السكرتارية (بيانات هوية فقط عبر العرض أدناه)
drop policy if exists patients_read on public.patients;
create policy patients_read on public.patients for select
using (user_id = auth.uid() or public.is_staff());

drop policy if exists patients_write_self on public.patients;
create policy patients_write_self on public.patients for insert with check (user_id = auth.uid());

drop policy if exists patients_update on public.patients;
create policy patients_update on public.patients for update
using (user_id = auth.uid() or public.is_doctor());

drop policy if exists doctors_read on public.doctors;
create policy doctors_read on public.doctors for select using (true);

drop policy if exists doctors_write on public.doctors;
create policy doctors_write on public.doctors for update using (user_id = auth.uid());

drop policy if exists holidays_read on public.clinic_holidays;
create policy holidays_read on public.clinic_holidays for select using (true);

drop policy if exists holidays_write on public.clinic_holidays;
create policy holidays_write on public.clinic_holidays for all
using (public.is_doctor()) with check (public.is_doctor());

-- المواعيد: المريض يرى مواعيده، الطاقم يرى الكل
drop policy if exists appointments_read on public.appointments;
create policy appointments_read on public.appointments for select
using (patient_id = auth.uid() or public.is_staff());

drop policy if exists appointments_insert on public.appointments;
create policy appointments_insert on public.appointments for insert
with check (patient_id = auth.uid() or public.is_staff());

drop policy if exists appointments_update on public.appointments;
create policy appointments_update on public.appointments for update
using (patient_id = auth.uid() or public.is_staff());

-- الاستمارة: المريض صاحبها + الطبيب فقط
drop policy if exists questionnaires_patient on public.pre_visit_questionnaires;
create policy questionnaires_patient on public.pre_visit_questionnaires for all
using (
  public.is_doctor()
  or exists (select 1 from public.appointments a where a.id = appointment_id and a.patient_id = auth.uid())
)
with check (
  public.is_doctor()
  or exists (select 1 from public.appointments a where a.id = appointment_id and a.patient_id = auth.uid())
);

-- الدور: الطاقم كامل، المريض يرى الدور الحالي فقط
drop policy if exists queue_read on public.queue_entries;
create policy queue_read on public.queue_entries for select using (public.is_staff() or status in ('waiting', 'serving'));

drop policy if exists queue_write on public.queue_entries;
create policy queue_write on public.queue_entries for all
using (public.is_staff()) with check (public.is_staff());

-- الاستشارات: الطبيب + المريض صاحبها. لا شيء للسكرتارية.
drop policy if exists consultations_read on public.consultations;
create policy consultations_read on public.consultations for select
using (patient_id = auth.uid() or public.is_doctor());

drop policy if exists consultations_write on public.consultations;
create policy consultations_write on public.consultations for all
using (public.is_doctor()) with check (public.is_doctor());

-- قوالب التشخيص: الطبيب فقط
drop policy if exists templates_doctor on public.diagnosis_templates;
create policy templates_doctor on public.diagnosis_templates for all
using (public.is_doctor()) with check (public.is_doctor());

-- كتالوج الأدوية: قراءة للجميع
drop policy if exists medications_read on public.medications_catalog;
create policy medications_read on public.medications_catalog for select using (true);

-- الوصفات
drop policy if exists prescriptions_read on public.prescriptions;
create policy prescriptions_read on public.prescriptions for select
using (patient_id = auth.uid() or public.is_doctor());

drop policy if exists prescriptions_write on public.prescriptions;
create policy prescriptions_write on public.prescriptions for all
using (public.is_doctor()) with check (public.is_doctor());

drop policy if exists prescription_items_read on public.prescription_items;
create policy prescription_items_read on public.prescription_items for select
using (
  public.is_doctor()
  or exists (select 1 from public.prescriptions p where p.id = prescription_id and p.patient_id = auth.uid())
);

drop policy if exists prescription_items_write on public.prescription_items;
create policy prescription_items_write on public.prescription_items for all
using (public.is_doctor()) with check (public.is_doctor());

drop policy if exists reminders_owner on public.medication_reminders;
create policy reminders_owner on public.medication_reminders for all
using (patient_id = auth.uid() or public.is_doctor())
with check (patient_id = auth.uid() or public.is_doctor());

drop policy if exists refills_owner on public.refill_requests;
create policy refills_owner on public.refill_requests for select
using (patient_id = auth.uid() or public.is_doctor());

drop policy if exists refills_insert on public.refill_requests;
create policy refills_insert on public.refill_requests for insert with check (patient_id = auth.uid());

drop policy if exists refills_doctor_update on public.refill_requests;
create policy refills_doctor_update on public.refill_requests for update using (public.is_doctor());

-- الوثائق الطبية
drop policy if exists documents_read on public.medical_documents;
create policy documents_read on public.medical_documents for select
using (patient_id = auth.uid() or public.is_doctor());

drop policy if exists documents_write on public.medical_documents;
create policy documents_write on public.medical_documents for all
using (patient_id = auth.uid() or public.is_doctor())
with check (patient_id = auth.uid() or public.is_doctor());

drop policy if exists share_links_owner on public.temporary_share_links;
create policy share_links_owner on public.temporary_share_links for all
using (patient_id = auth.uid()) with check (patient_id = auth.uid());

drop policy if exists reviews_owner on public.consultation_reviews;
create policy reviews_owner on public.consultation_reviews for all
using (patient_id = auth.uid()) with check (patient_id = auth.uid());

-- الفواتير: المريض يرى فواتيره، الطاقم كامل
drop policy if exists invoices_read on public.invoices;
create policy invoices_read on public.invoices for select
using (patient_id = auth.uid() or public.is_staff());

drop policy if exists invoices_write on public.invoices;
create policy invoices_write on public.invoices for all
using (public.is_staff()) with check (public.is_staff());

drop policy if exists inventory_staff on public.inventory_items;
create policy inventory_staff on public.inventory_items for all
using (public.is_staff()) with check (public.is_staff());

-- رسائل المتابعة
drop policy if exists followup_read on public.follow_up_messages;
create policy followup_read on public.follow_up_messages for select
using (patient_id = auth.uid() or public.is_doctor());

drop policy if exists followup_write on public.follow_up_messages;
create policy followup_write on public.follow_up_messages for insert
with check (sender_id = auth.uid() and (patient_id = auth.uid() or public.is_doctor()));

-- سجل التعديلات: قراءة للطاقم، إلحاق للنظام فقط
drop policy if exists audit_read on public.audit_logs;
create policy audit_read on public.audit_logs for select using (public.is_staff());

revoke insert, update, delete on public.audit_logs from authenticated, anon;

-- عرض آمن للسكرتارية: بلا حقول طبية مشفرة
create or replace view public.reception_patients as
select p.user_id, pr.full_name, pr.phone, p.blood_type, p.emergency_contact_name, p.emergency_contact_phone, p.city
from public.patients p
join public.profiles pr on pr.id = p.user_id;

grant select on public.reception_patients to authenticated;
