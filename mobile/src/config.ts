import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string>;
export const SUPABASE_URL = extra.supabaseUrl || '';
export const SUPABASE_ANON_KEY = extra.supabaseAnonKey || '';
export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
