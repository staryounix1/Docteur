-- ShifaClinic — دخول المريض بشيفرة الملف (0003)
-- الشيفرة تُخزَّن مجزأة SHA-256 ولا يعيدها الخادم أبداً. الاستقبال يولّدها ويعرضها مرة واحدة.

alter table public.patients
  add column if not exists access_code_hash text unique,
  add column if not exists access_code_rotated_at timestamptz;

create or replace function public.hash_access_code(p_code text)
returns text
language sql immutable
as $$
  select encode(digest(upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')), 'sha256'), 'hex');
$$;

-- توليد شيفرة جديدة: للاستقبال فقط. تعيد الشيفرة الصريحة مرة واحدة لهذه الجلسة.
create or replace function public.reception_rotate_access_code(p_patient uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_raw text := '';
  v_code text;
  i int;
begin
  if not public.is_staff() then
    raise exception 'غير مصرّح: توليد شيفرات المرضى للاستقبال فقط';
  end if;

  for i in 1..8 loop
    v_raw := v_raw || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
  end loop;
  v_code := substr(v_raw, 1, 4) || '-' || substr(v_raw, 5, 4);

  update public.patients
     set access_code_hash = public.hash_access_code(v_code),
         access_code_rotated_at = now()
   where user_id = p_patient;

  if not found then
    raise exception 'ملف المريض غير موجود';
  end if;

  return v_code;
end;
$$;

-- تحقق من الشيفرة: يعيد هوية المريض واسمه فقط، بلا أي بيانات طبية.
create or replace function public.patient_login_by_code(p_code text)
returns table (user_id uuid, full_name text)
language sql
security definer
set search_path = public
as $$
  select p.user_id, pr.full_name
    from public.patients p
    join public.profiles pr on pr.id = p.user_id
   where p.access_code_hash = public.hash_access_code(p_code)
     and pr.is_active;
$$;

revoke all on function public.reception_rotate_access_code(uuid) from public;
revoke all on function public.patient_login_by_code(text) from public;
grant execute on function public.reception_rotate_access_code(uuid) to authenticated;
grant execute on function public.patient_login_by_code(text) to anon, authenticated;
