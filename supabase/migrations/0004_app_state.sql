-- ShifaClinic — الحالة السحابية للتطبيق
-- وثيقة العيادة كاملة في صف JSONB واحد، والوصول إليها محصور في دوال SECURITY DEFINER:
--   • الطاقم: جلسة Supabase Auth ببريد مسجَّل في staff_accounts.
--   • المريض: شيفرة ملفه فقط، ويقرأ/يكتب بياناته هو دون غيره.
-- الجداول المفصّلة (0001–0003) تبقى مخططاً مرجعياً؛ التطبيق الحالي يزامن هذه الوثيقة.

create table if not exists public.clinic_state (
  id text primary key,
  doc jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.staff_accounts (
  email text primary key,
  role text not null check (role in ('doctor', 'receptionist')),
  name text not null
);

alter table public.clinic_state enable row level security;
alter table public.staff_accounts enable row level security;
revoke all on public.clinic_state from anon, authenticated;
revoke all on public.staff_accounts from anon, authenticated;

insert into public.staff_accounts (email, role, name) values
  ('doctor@shifa.ma', 'doctor', 'د. يوسف المنصوري'),
  ('secretaire@shifa.ma', 'receptionist', 'سلمى الإدريسي')
on conflict (email) do nothing;

-- أدوات JSONB: استبعاد عناصر مريض أو إبقاؤها فقط (العناصر تُفتح بالمفتاح patientId)
create or replace function public.jsonb_without_patient(arr jsonb, pid text)
returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(e), '[]'::jsonb)
  from jsonb_array_elements(coalesce(arr, '[]'::jsonb)) e
  where e->>'patientId' is distinct from pid
$$;

create or replace function public.jsonb_only_patient(arr jsonb, pid text)
returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(e), '[]'::jsonb)
  from jsonb_array_elements(coalesce(arr, '[]'::jsonb)) e
  where e->>'patientId' = pid
$$;

-- دمج كتابة المريض: تُضاف عناصره الجديدة أو تُحدَّث بالمعرّف، وتبقى عناصر الطاقم كما هي
create or replace function public.jsonb_upsert_patient(cur jsonb, inc jsonb, pid text)
returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb)
  from (
    select e as x
    from jsonb_array_elements(coalesce(cur, '[]'::jsonb)) e
    where e->>'patientId' is distinct from pid
       or not exists (
         select 1
         from jsonb_array_elements(coalesce(inc, '[]'::jsonb)) n
         where n->>'id' = e->>'id'
       )
    union all
    select n as x
    from jsonb_array_elements(coalesce(inc, '[]'::jsonb)) n
    where n->>'patientId' = pid
  ) merged
$$;

create or replace function public.jsonb_patient_by_code(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select p
  from public.clinic_state c,
       jsonb_array_elements(coalesce(c.doc->'patients', '[]'::jsonb)) p
  where c.id = 'clinic'
    and upper(trim(coalesce(p->>'accessCode', ''))) = upper(trim(coalesce(p_code, '')))
  limit 1
$$;

create or replace function public.staff_role()
returns text language sql stable security definer set search_path = public, auth as $$
  select s.role
  from public.staff_accounts s
  where s.email = lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

-- الطاقم: قراءة الوثيقة (السكرتيرة بلا الاستشارات والوصفات والتحاليل)
create or replace function public.staff_load()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_role text := public.staff_role();
  v_doc jsonb;
begin
  if v_role is null then
    raise exception 'غير مصرّح' using errcode = '42501';
  end if;

  select doc into v_doc from public.clinic_state where id = 'clinic';
  if v_doc is null then
    v_doc := '{}'::jsonb;
  end if;

  if v_role = 'receptionist' then
    v_doc := v_doc || jsonb_build_object(
      'consultations', '[]'::jsonb,
      'prescriptions', '[]'::jsonb,
      'labs', '[]'::jsonb
    );
  end if;

  return v_doc;
end $$;

-- الطاقم: كتابة الوثيقة. السكرتيرة لا تستطيع لمس الملف الطبي.
create or replace function public.staff_save(p_doc jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_role text := public.staff_role();
  v_cur jsonb;
  v_next jsonb;
begin
  if v_role is null then
    raise exception 'غير مصرّح' using errcode = '42501';
  end if;
  if p_doc is null or jsonb_typeof(p_doc) <> 'object' then
    raise exception 'وثيقة غير صالحة' using errcode = '22023';
  end if;

  select doc into v_cur from public.clinic_state where id = 'clinic';
  if v_cur is null then
    v_cur := '{}'::jsonb;
  end if;

  if v_role = 'receptionist' then
    v_next := v_cur || jsonb_build_object(
      'patients',     coalesce(p_doc->'patients',     v_cur->'patients',     '[]'::jsonb),
      'appointments', coalesce(p_doc->'appointments', v_cur->'appointments', '[]'::jsonb),
      'queue',        coalesce(p_doc->'queue',        v_cur->'queue',        '[]'::jsonb),
      'invoices',     coalesce(p_doc->'invoices',     v_cur->'invoices',     '[]'::jsonb),
      'stock',        coalesce(p_doc->'stock',        v_cur->'stock',        '[]'::jsonb),
      'messages',     coalesce(p_doc->'messages',     v_cur->'messages',     '[]'::jsonb),
      'audit',        coalesce(p_doc->'audit',        v_cur->'audit',        '[]'::jsonb)
    );
  else
    v_next := v_cur || p_doc;
  end if;

  insert into public.clinic_state (id, doc, updated_at)
  values ('clinic', v_next, now())
  on conflict (id) do update set doc = excluded.doc, updated_at = excluded.updated_at;

  return v_next;
end $$;

-- المريض: قراءة شيفرته فقط
create or replace function public.patient_load(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_p jsonb := public.jsonb_patient_by_code(p_code);
  v_id text;
  v_doc jsonb;
begin
  if v_p is null then
    raise exception 'شيفرة غير معروفة' using errcode = 'P0002';
  end if;

  v_id := v_p->>'id';
  select doc into v_doc from public.clinic_state where id = 'clinic';
  if v_doc is null then
    v_doc := '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'patients',      jsonb_build_array(v_p),
    'appointments',  public.jsonb_only_patient(v_doc->'appointments', v_id),
    'queue',         public.jsonb_only_patient(v_doc->'queue', v_id),
    'prescriptions', public.jsonb_only_patient(v_doc->'prescriptions', v_id),
    'consultations', public.jsonb_only_patient(v_doc->'consultations', v_id),
    'labs',          public.jsonb_only_patient(v_doc->'labs', v_id),
    'messages',      public.jsonb_only_patient(v_doc->'messages', v_id),
    'invoices', coalesce((
      select jsonb_agg(i)
      from jsonb_array_elements(coalesce(v_doc->'invoices', '[]'::jsonb)) i
      where i->>'patientName' = v_p->>'name'
    ), '[]'::jsonb),
    'stock', '[]'::jsonb,
    'audit', '[]'::jsonb
  );
end $$;

-- المريض: كتابة بياناته فقط (المواعيد، التحاليل، الرسائل، سجل التدقيق الجديد)
create or replace function public.patient_save(p_code text, p_doc jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_p jsonb := public.jsonb_patient_by_code(p_code);
  v_id text;
  v_name text;
  v_cur jsonb;
  v_next jsonb;
  v_audit jsonb;
begin
  if v_p is null then
    raise exception 'شيفرة غير معروفة' using errcode = 'P0002';
  end if;
  if p_doc is null or jsonb_typeof(p_doc) <> 'object' then
    raise exception 'وثيقة غير صالحة' using errcode = '22023';
  end if;

  v_id := v_p->>'id';
  v_name := v_p->>'name';

  select doc into v_cur from public.clinic_state where id = 'clinic';
  if v_cur is null then
    v_cur := '{}'::jsonb;
  end if;

  v_audit := coalesce((
    select jsonb_agg(e)
    from jsonb_array_elements(coalesce(p_doc->'audit', '[]'::jsonb)) e
    where not exists (
      select 1
      from jsonb_array_elements(coalesce(v_cur->'audit', '[]'::jsonb)) o
      where o->>'id' = e->>'id'
    )
  ), '[]'::jsonb);

  v_next := v_cur || jsonb_build_object(
    'appointments', public.jsonb_upsert_patient(v_cur->'appointments', p_doc->'appointments', v_id),
    'labs',         public.jsonb_upsert_patient(v_cur->'labs',         p_doc->'labs',         v_id),
    'messages',     public.jsonb_upsert_patient(v_cur->'messages',     p_doc->'messages',     v_id),
    'invoices', coalesce((
      select jsonb_agg(x)
      from (
        select o
        from jsonb_array_elements(coalesce(v_cur->'invoices', '[]'::jsonb)) o
        where not exists (
          select 1 from jsonb_array_elements(coalesce(p_doc->'invoices', '[]'::jsonb)) n
          where n->>'id' = o->>'id' and o->>'patientName' = v_name
        )
        union all
        select n
        from jsonb_array_elements(coalesce(p_doc->'invoices', '[]'::jsonb)) n
        where n->>'patientName' = v_name
      ) merged(x)
    ), '[]'::jsonb),
    'audit', coalesce(v_cur->'audit', '[]'::jsonb) || v_audit
  );

  insert into public.clinic_state (id, doc, updated_at)
  values ('clinic', v_next, now())
  on conflict (id) do update set doc = excluded.doc, updated_at = excluded.updated_at;

  return public.patient_load(p_code);
end $$;

-- الصلاحيات: الأدوات الداخلية ليست جزءاً من الواجهة العامة
revoke execute on function public.jsonb_without_patient(jsonb, text) from public, anon, authenticated;
revoke execute on function public.jsonb_only_patient(jsonb, text) from public, anon, authenticated;
revoke execute on function public.jsonb_upsert_patient(jsonb, jsonb, text) from public, anon, authenticated;
revoke execute on function public.jsonb_patient_by_code(text) from public, anon, authenticated;
revoke execute on function public.staff_role() from public, anon, authenticated;
revoke execute on function public.staff_load() from public, anon;
revoke execute on function public.staff_save(jsonb) from public, anon;
revoke execute on function public.patient_load(text) from public, authenticated;
revoke execute on function public.patient_save(text, jsonb) from public, authenticated;

grant execute on function public.staff_load() to authenticated;
grant execute on function public.staff_save(jsonb) to authenticated;
grant execute on function public.patient_load(text) to anon, authenticated;
grant execute on function public.patient_save(text, jsonb) to anon, authenticated;
