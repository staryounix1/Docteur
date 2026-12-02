import AsyncStorage from '@react-native-async-storage/async-storage';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config';

export type Session = { accessToken: string; refreshToken?: string; email: string; userId: string };

const base = SUPABASE_URL.replace(/\/$/, '');
export const supabaseConfigured = Boolean(base && SUPABASE_ANON_KEY);

function headers(token?: string, extra?: Record<string, string>) {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token ?? SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

export async function signIn(email: string, password: string): Promise<Session> {
  if (!supabaseConfigured) throw new Error('Supabase غير مهيأ');
  const res = await fetch(`${base}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(res.status === 400 ? 'بيانات الدخول غير صحيحة' : `فشل الاتصال بالخادم (${res.status}) ${text.slice(0, 80)}`);
  }
  const data = await res.json();
  const session: Session = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    email: data.user?.email ?? email,
    userId: data.user?.id ?? '',
  };
  await AsyncStorage.setItem('shifa.session', JSON.stringify(session));
  return session;
}

export async function restoreSession(): Promise<Session | null> {
  const raw = await AsyncStorage.getItem('shifa.session');
  return raw ? (JSON.parse(raw) as Session) : null;
}

export async function signOut(): Promise<void> {
  await AsyncStorage.removeItem('shifa.session');
}

type Row = Record<string, any>;

export async function selectRows(table: string, query = 'select=*', token?: string): Promise<Row[]> {
  const res = await fetch(`${base}/rest/v1/${table}?${query}`, { headers: headers(token) });
  if (!res.ok) throw new Error(`select ${table}: ${res.status}`);
  return (await res.json()) as Row[];
}

export async function insertRow(table: string, row: Row, token?: string): Promise<Row> {
  const res = await fetch(`${base}/rest/v1/${table}`, {
    method: 'POST',
    headers: headers(token, { Prefer: 'return=representation' }),
    body: JSON.stringify(row),
  });
  if (!res.ok) throw new Error(`insert ${table}: ${res.status} ${await res.text()}`);
  const rows = (await res.json()) as Row[];
  return rows[0];
}

export async function updateRow(table: string, id: string, patch: Row, token?: string): Promise<void> {
  const res = await fetch(`${base}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: headers(token, { Prefer: 'return=minimal' }),
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error(`update ${table}: ${res.status}`);
}

export async function rpc<T>(fn: string, args: Row = {}, token?: string): Promise<T> {
  const res = await fetch(`${base}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`rpc ${fn}: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}
