import AsyncStorage from '@react-native-async-storage/async-storage';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config';
import type { ClinicData } from './data';

const BASE = (SUPABASE_URL || '').replace(/\/+$/, '');
const SESSION_KEY = 'shifa.auth.v2';

export const supabaseConfigured = Boolean(BASE && SUPABASE_ANON_KEY);

export type CloudSession = {
  accessToken: string;
  refreshToken: string;
  email: string;
  userId: string;
  expiresAt: number;
};

function headers(token?: string): Record<string, string> {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
  };
}

async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json();
    if (body?.message) return String(body.message);
    if (body?.error_description) return String(body.error_description);
    if (typeof body?.error === 'string') return body.error;
  } catch {
    // تجاهل جسم غير قابل للقراءة
  }
  return `${fallback} (${res.status})`;
}

function toSession(body: any, email: string): CloudSession {
  return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token,
    email,
    userId: body.user?.id ?? '',
    expiresAt: Date.now() + (Number(body.expires_in) || 3600) * 1000,
  };
}

export async function loadSession(): Promise<CloudSession | null> {
  if (!supabaseConfigured) return null;
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CloudSession;
    return parsed?.accessToken ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveSession(session: CloudSession): Promise<void> {
  try {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // الذاكرة المحلية غير متاحة: الجلسة تبقى في هذه الجلسة فقط
  }
}

export async function clearSession(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SESSION_KEY);
  } catch {
    // تجاهل
  }
}

export async function signIn(email: string, password: string): Promise<CloudSession> {
  if (!supabaseConfigured) throw new Error('Supabase غير مهيأ في هذا البناء');
  const res = await fetch(`${BASE}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  });
  if (!res.ok) {
    throw new Error(res.status === 400 ? 'بيانات الدخول غير صحيحة' : await readError(res, 'فشل الاتصال بالخادم'));
  }
  const session = toSession(await res.json(), email.trim().toLowerCase());
  await saveSession(session);
  return session;
}

export async function refreshSession(session: CloudSession): Promise<CloudSession> {
  const res = await fetch(`${BASE}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ refresh_token: session.refreshToken }),
  });
  if (!res.ok) throw new Error('انتهت الجلسة، يرجى تسجيل الدخول من جديد');
  const next = toSession(await res.json(), session.email);
  await saveSession(next);
  return next;
}

export function sessionExpired(session: CloudSession): boolean {
  return Date.now() > session.expiresAt - 60_000;
}

async function rpc<T>(fn: string, args: Record<string, unknown>, token?: string): Promise<T> {
  if (!supabaseConfigured) throw new Error('Supabase غير مهيأ في هذا البناء');
  const res = await fetch(`${BASE}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(await readError(res, `فشل ${fn}`));
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export function staffLoad(token: string): Promise<ClinicData> {
  return rpc<ClinicData>('staff_load', {}, token);
}

export function staffSave(token: string, doc: ClinicData): Promise<ClinicData> {
  return rpc<ClinicData>('staff_save', { p_doc: doc }, token);
}

export function patientLoad(code: string): Promise<ClinicData> {
  return rpc<ClinicData>('patient_load', { p_code: code });
}

export function patientSave(code: string, doc: ClinicData): Promise<ClinicData> {
  return rpc<ClinicData>('patient_save', { p_code: code, p_doc: doc });
}
