-- ShifaClinic — إغلاق تسريب: staff_save كان يعيد الوثيقة كاملة للسكرتيرة
-- فتصِل الاستشارات والوصفات والتحاليل إلى جهازها في جسم الرد رغم أنها لا تُحفظ.
-- هنا نُعيد التعريف نفسه مع تنقية الرد قبل إرجاعه.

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

  if v_role = 'receptionist' then
    return v_next || jsonb_build_object(
      'consultations', '[]'::jsonb,
      'prescriptions', '[]'::jsonb,
      'labs', '[]'::jsonb
    );
  end if;

  return v_next;
end $$;
