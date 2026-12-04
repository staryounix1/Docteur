-- ShifaClinic — بيانات أولية (بعد إنشاء حسابات auth.users)
-- الطريقة: أنشئ المستخدمين من Supabase Auth بنفس هذه الإيميلات، ثم شغّل هذا الملف.
-- ملاحظة: SUPABASE_SECRET_KEY يُستخدم من طرف الخادم فقط لإنشاء الحسابات، لا يُخزَّن هنا.

do $$
declare
  v_doctor uuid;
  v_reception uuid;
  v_nadia uuid;
  v_karim uuid;
  v_appt_today uuid;
  v_consult uuid;
  v_rx uuid;
begin
  select id into v_doctor from auth.users where email = 'youssef@shifaclinic.ma';
  select id into v_reception from auth.users where email = 'salma@shifaclinic.ma';
  select id into v_nadia from auth.users where email = 'nadia@example.ma';
  select id into v_karim from auth.users where email = 'karim@example.ma';

  if v_doctor is null or v_nadia is null then
    raise notice 'أنشئ حسابات auth.users أولاً (youssef@shifaclinic.ma, nadia@example.ma, karim@example.ma)';
    return;
  end if;

  insert into public.profiles (id, role, full_name, phone, email, preferred_lang)
  values (v_doctor, 'doctor', 'د. يوسف المنصوري', '+212661000001', 'youssef@shifaclinic.ma', 'ar')
  on conflict (id) do nothing;

  if v_reception is not null then
    insert into public.profiles (id, role, full_name, phone, email)
    values (v_reception, 'receptionist', 'سلمى الإدريسي', '+212661000002', 'salma@shifaclinic.ma')
    on conflict (id) do nothing;
  end if;

  insert into public.profiles (id, role, full_name, phone, email)
  values (v_nadia, 'patient', 'نادية بنعلي', '+212661204487', 'nadia@example.ma')
  on conflict (id) do nothing;

  if v_karim is not null then
    insert into public.profiles (id, role, full_name, phone, email)
    values (v_karim, 'patient', 'كريم التازي', '+212662883120', 'karim@example.ma')
    on conflict (id) do nothing;
  end if;

  insert into public.doctors (user_id, specialty, license_number, clinic_name, consultation_fee)
  values (v_doctor, 'طب عام', 'MA-12345', 'عيادة شفاء', 300)
  on conflict (user_id) do nothing;

  insert into public.patients (user_id, birth_date, blood_type, allergies_encrypted, chronic_conditions_encrypted, emergency_contact_name, emergency_contact_phone, city)
  values (v_nadia, '1989-04-12', 'O+', 'enc:v1:البنسلين', 'enc:v1:ارتفاع ضغط الدم', 'أمين بنعلي', '+212661551203', 'الرباط')
  on conflict (user_id) do nothing;

  if v_karim is not null then
    insert into public.patients (user_id, birth_date, blood_type, allergies_encrypted, chronic_conditions_encrypted, emergency_contact_name, emergency_contact_phone, city)
    values (v_karim, '1978-11-02', 'A+', 'enc:v1:الأسبرين', 'enc:v1:سكري النوع 2', 'هدى التازي', '+212662114765', 'سلا')
    on conflict (user_id) do nothing;
  end if;

  insert into public.appointments (patient_id, doctor_id, scheduled_at, status)
  values (v_nadia, v_doctor, date_trunc('day', now()) + interval '11 hours 30 minutes', 'checked_in')
  returning id into v_appt_today;

  insert into public.queue_entries (appointment_id, doctor_id, queue_number, status)
  values (v_appt_today, v_doctor, 14, 'waiting')
  on conflict (appointment_id) do nothing;

  insert into public.consultations (appointment_id, patient_id, doctor_id, diagnosis_encrypted, clinical_notes_encrypted, next_control_date)
  values (v_appt_today, v_nadia, v_doctor, 'enc:v1:ارتفاع ضغط الدم الأساسي', 'enc:v1:الضغط 138/86 — الاستمرار على العلاج', current_date + 7)
  on conflict (appointment_id) do nothing
  returning id into v_consult;

  insert into public.prescriptions (consultation_id, patient_id, doctor_id, qr_verification_hash, is_chronic_renewable)
  values (v_consult, v_nadia, v_doctor, encode(digest('RX-4092', 'sha256'), 'hex'), true)
  returning id into v_rx;

  insert into public.prescription_items (prescription_id, medication_name, dosage, frequency_per_day, duration_days, instructions)
  values
    (v_rx, 'Amlodipine 5mg', 'قرص واحد', 1, 30, 'صباحاً مع الماء'),
    (v_rx, 'Kardégic 75mg', 'كيس واحد', 1, 30, 'قبل الغداء');

  insert into public.inventory_items (clinic_doctor_id, item_name, quantity, min_threshold, unit, price)
  values
    (v_doctor, 'Amlodipine 5mg', 42, 10, 'علبة', 34),
    (v_doctor, 'Kardégic 75mg', 7, 10, 'علبة', 48),
    (v_doctor, 'Paracétamol 500mg', 120, 20, 'علبة', 12),
    (v_doctor, 'Metformine 850mg', 3, 8, 'علبة', 26);
end $$;

-- شيفرات الدخول التجريبية (SHA-256 بلا نص صريح). مثال نادية: K7QM-4T9R
update public.patients p
   set access_code_hash = encode(digest(upper(regexp_replace(c.code, '[^A-Za-z0-9]', '', 'g')), 'sha256'), 'hex')
  from auth.users u,
       (values ('nadia@example.ma', 'K7QM-4T9R'),
               ('karim@example.ma', 'P2XH-8WND')) as c(email, code)
 where u.email = c.email and p.user_id = u.id;
