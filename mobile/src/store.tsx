import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { demo, DOCTOR_ID, DOCTOR_NAME, normalizeClinicData, type ClinicData, type PrescriptionItem, type Role } from './data';
import { findStaffAccount, homeFor, type Session } from './auth';
import { findPatientByCode, generateAccessCode, normalizeCode } from './access';
import {
  clearSession as clearCloudSession,
  loadSession as loadCloudSession,
  patientLoad,
  patientSave,
  refreshSession,
  sessionExpired,
  signIn as cloudSignIn,
  staffLoad,
  staffSave,
  supabaseConfigured,
  type CloudSession,
} from './supabase';
import { dark as darkPalette, light as lightPalette, type Palette } from './theme';
import { translate, type Lang } from './i18n';

const DATA_KEY = 'shifa.data.v1';
const PREFS_KEY = 'shifa.prefs.v1';

export type Route = { screen: string; params?: Record<string, any> };

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}

function nowStamp() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

type Ctx = {
  lang: Lang; setLang: (l: Lang) => void; t: (ar: string) => string;
  dark: boolean; toggleDark: () => void; pal: Palette; dir: 'row' | 'row-reverse';
  role: Role; session: Session | null;
  login: (email: string, password: string) => Promise<boolean>;
  loginWithCode: (code: string) => Promise<boolean>;
  logout: () => void;
  data: ClinicData; ready: boolean;
  route: Route; go: (screen: string, params?: Record<string, any>) => void; back: () => void;
  patientId: string; doctorName: string;
  queueFor: (patientId: string) => { entry?: any; ahead: number };
  myNextAppointment: () => any;
  bookAppointment: (input: { date: string; time: string; reason: string; symptoms: string; duration: string; meds: string }) => void;
  setAppointmentStatus: (id: string, status: any) => void;
  checkIn: (appointmentId: string) => void;
  callNext: () => void;
  skipEntry: (id: string) => void;
  finishEntry: (id: string) => void;
  saveConsultation: (input: { appointmentId: string; diagnosis: string; notes: string; nextControl: string; items: PrescriptionItem[] }) => { reference: string };
  requestRefill: (rxId: string) => void;
  addLab: (input: { title: string; category: 'blood' | 'imaging'; summary: string }) => void;
  payInvoice: (id: string) => void;
  restock: (id: string, delta: number) => void;
  sendMessage: (patientId: string, body: string) => void;
  sharePrescription: (rxId: string) => string;
  addPatient: (name: string, phone: string) => { id: string; code: string };
  regenerateAccessCode: (patientId: string) => string;
  logAudit: (action: string, target: string) => void;
};

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('ar');
  const [dark, setDark] = useState(false);
  const [role, setRole] = useState<Role>('patient');
  const [session, setSession] = useState<Session | null>(null);
  const [data, setData] = useState<ClinicData>(demo);
  const [ready, setReady] = useState(false);
  const [stack, setStack] = useState<Route[]>([{ screen: 'login' }]);
  const saveTimer = useRef<any>(null);
  const pushTimer = useRef<any>(null);
  const suppressPush = useRef(false);
  const dataRef = useRef(data);
  dataRef.current = data;
  const [cloud, setCloud] = useState<CloudSession | null>(null);
  const [patientCode, setPatientCode] = useState<string | null>(null);
  const cloudRef = useRef<CloudSession | null>(null);
  cloudRef.current = cloud;

  useEffect(() => {
    (async () => {
      try {
        const [rawData, rawPrefs] = await Promise.all([
          AsyncStorage.getItem(DATA_KEY),
          AsyncStorage.getItem(PREFS_KEY),
        ]);
        if (rawData) setData({ ...demo, ...(JSON.parse(rawData) as ClinicData) });
        if (rawPrefs) {
          const prefs = JSON.parse(rawPrefs);
          if (prefs.lang) setLangState(prefs.lang);
          if (typeof prefs.dark === 'boolean') setDark(prefs.dark);
          if (prefs.session?.role) {
            const restored = prefs.session as Session;
            setSession(restored);
            setRole(restored.role);
            setStack([{ screen: homeFor(restored.role) }]);
            if (supabaseConfigured && restored.role !== 'patient') {
              const stored = await loadCloudSession();
              if (stored) {
                try {
                  const token = sessionExpired(stored) ? await refreshSession(stored) : stored;
                  setCloud(token);
                  const doc = normalizeClinicData(await staffLoad(token.accessToken));
                  suppressPush.current = true;
                  setData(doc);
                } catch {
                  setCloud(stored);
                }
              }
            }
          }
        }
      } catch {
        // أول تشغيل: البيانات التجريبية
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(DATA_KEY, JSON.stringify(data)).catch(() => {});
      AsyncStorage.setItem(PREFS_KEY, JSON.stringify({ lang, dark, session })).catch(() => {});
    }, 250);
    return () => clearTimeout(saveTimer.current);
  }, [data, lang, dark, session, ready]);

  // مزامنة السحابة: تُدفع كل تعديلات الوثيقة بعد توقّف قصير، مع إعادة محاولة عند انقطاع الشبكة.
  useEffect(() => {
    if (!ready || !session || !supabaseConfigured) return;
    if (suppressPush.current) {
      suppressPush.current = false;
      return;
    }
    clearTimeout(pushTimer.current);
    let cancelled = false;

    const push = async (attempt: number) => {
      try {
        const doc = dataRef.current;
        if (session.role === 'patient') {
          if (!patientCode) return;
          await patientSave(patientCode, doc);
        } else {
          let token = cloudRef.current;
          if (!token) return;
          if (sessionExpired(token)) {
            token = await refreshSession(token);
            if (!cancelled) setCloud(token);
          }
          await staffSave(token.accessToken, doc);
        }
      } catch {
        if (!cancelled && attempt < 4) {
          pushTimer.current = setTimeout(() => push(attempt + 1), 5000);
        }
      }
    };

    pushTimer.current = setTimeout(() => push(0), 700);
    return () => {
      cancelled = true;
      clearTimeout(pushTimer.current);
    };
  }, [data, session, patientCode, ready]);

  const pal = dark ? darkPalette : lightPalette;
  const t = useCallback((ar: string) => translate(ar, lang), [lang]);

  const route = stack[stack.length - 1];
  const go = useCallback((screen: string, params?: Record<string, any>) => {
    setStack((s) => [...s, { screen, params }]);
  }, []);
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);

  const activePatient = session?.role === 'patient'
    ? data.patients.find((p) => p.id === session.patientId)
    : undefined;
  const patientId = activePatient?.id ?? 'p-nadia';
  const patientName = activePatient?.name ?? 'نادية بنعلي';

  const login = useCallback(async (email: string, password: string) => {
    const account = findStaffAccount(email);
    if (!account) return false;
    if (!supabaseConfigured) throw new Error('هذا البناء غير مربوط بـ Supabase');

    const tokens = await cloudSignIn(account.email, password);
    let doc: ClinicData | null = null;
    try {
      doc = normalizeClinicData(await staffLoad(tokens.accessToken));
    } catch {
      doc = null;
    }

    const next: Session = { email: account.email, role: account.role, name: account.name };
    setCloud(tokens);
    setPatientCode(null);
    setSession(next);
    setRole(account.role);
    setStack([{ screen: account.home }]);
    suppressPush.current = true;
    setData((d) => ({
      ...(doc ?? d),
      audit: [{ id: uid('au'), actor: account.name, role: account.role, action: 'تسجيل الدخول', target: account.email, at: nowStamp() }, ...(doc ?? d).audit],
    }));
    return true;
  }, []);

  const loginWithCode = useCallback(async (code: string) => {
    if (supabaseConfigured) {
      let doc: ClinicData;
      try {
        doc = normalizeClinicData(await patientLoad(code));
      } catch (err) {
        const message = err instanceof Error ? err.message : '';
        if (message.includes('شيفرة')) return false;
        throw err;
      }
      const patient = doc.patients[0];
      if (!patient) return false;
      const next: Session = {
        email: `${patient.id}@patient.shifa.ma`,
        role: 'patient',
        name: patient.name,
        patientId: patient.id,
      };
      setCloud(null);
      setPatientCode(normalizeCode(code));
      setSession(next);
      setRole('patient');
      setStack([{ screen: 'patient-home' }]);
      suppressPush.current = true;
      setData(doc);
      return true;
    }

    const patient = findPatientByCode(data.patients, code);
    if (!patient) return false;
    const next: Session = {
      email: `${patient.id}@patient.shifa.ma`,
      role: 'patient',
      name: patient.name,
      patientId: patient.id,
    };
    setSession(next);
    setRole('patient');
    setStack([{ screen: 'patient-home' }]);
    setData((d) => ({
      ...d,
      audit: [{ id: uid('au'), actor: patient.name, role: 'patient', action: 'تسجيل الدخول بشيفرة الملف', target: `${patient.name} (${patient.id})`, at: nowStamp() }, ...d.audit],
    }));
    return true;
  }, [data.patients]);

  const logout = useCallback(() => {
    const current = session;
    setSession(null);
    setRole('patient');
    setStack([{ screen: 'login' }]);
    setPatientCode(null);
    setCloud(null);
    clearCloudSession();
    if (current) {
      setData((d) => ({
        ...d,
        audit: [{ id: uid('au'), actor: current.name, role: current.role, action: 'تسجيل الخروج', target: current.email, at: nowStamp() }, ...d.audit],
      }));
    }
  }, [session]);

  const logAudit = useCallback((action: string, target: string) => {
    setData((d) => ({
      ...d,
      audit: [{ id: uid('au'), actor: session?.name ?? (role === 'doctor' ? DOCTOR_NAME : role === 'patient' ? patientName : 'سلمى الإدريسي'), role, action, target, at: nowStamp() }, ...d.audit],
    }));
  }, [role, session, patientName]);

  const queueFor = useCallback((patientId: string) => {
    const entry = data.queue.find((q) => q.patientId === patientId && (q.status === 'waiting' || q.status === 'serving'));
    const ahead = entry ? data.queue.filter((q) => q.status === 'waiting' && q.number < entry.number).length : 0;
    return { entry, ahead };
  }, [data.queue]);

  const myNextAppointment = useCallback(() => {
    return data.appointments.find((a) => a.patientId === patientId && (a.status === 'booked' || a.status === 'confirmed'));
  }, [data.appointments, patientId]);

  const bookAppointment: Ctx['bookAppointment'] = useCallback((input) => {
    setData((d) => {
      const appt = {
        id: uid('a'), patientId, patientName, doctorId: DOCTOR_ID,
        date: input.date, time: input.time, reason: input.reason || 'استشارة طبية', price: 300,
        isWalkIn: false, isFollowUp: false, status: 'confirmed' as const,
      };
      return {
        ...d,
        appointments: [...d.appointments, appt],
        audit: [{ id: uid('au'), actor: patientName, role: 'patient', action: 'حجز موعد', target: `${input.date} ${input.time}`, at: nowStamp() }, ...d.audit],
        messages: [{ id: uid('m'), patientId, patientName, channel: 'whatsapp' as const, body: `تم تأكيد موعدك ${input.date} على الساعة ${input.time}.`, at: nowStamp(), direction: 'out' as const, status: 'sent' as const }, ...d.messages],
      };
    });
  }, [patientId, patientName]);

  const setAppointmentStatus: Ctx['setAppointmentStatus'] = useCallback((id, status) => {
    setData((d) => ({ ...d, appointments: d.appointments.map((a) => (a.id === id ? { ...a, status } : a)) }));
  }, []);

  const checkIn: Ctx['checkIn'] = useCallback((appointmentId) => {
    setData((d) => {
      const appt = d.appointments.find((a) => a.id === appointmentId);
      if (!appt) return d;
      if (d.queue.some((q) => q.appointmentId === appointmentId && q.status !== 'done')) return d;
      const number = Math.max(0, ...d.queue.map((q) => q.number)) + 1;
      return {
        ...d,
        appointments: d.appointments.map((a) => (a.id === appointmentId ? { ...a, status: 'waiting' } : a)),
        queue: [...d.queue, { id: uid('q'), appointmentId, patientId: appt.patientId, patientName: appt.patientName, number, status: 'waiting' }],
        audit: [{ id: uid('au'), actor: 'سلمى الإدريسي', role: 'receptionist', action: 'تسجيل حضور', target: `${appt.patientName} #${number}`, at: nowStamp() }, ...d.audit],
      };
    });
  }, []);

  const callNext: Ctx['callNext'] = useCallback(() => {
    setData((d) => {
      const waiting = d.queue.filter((q) => q.status === 'waiting').sort((a, b) => a.number - b.number);
      const next = waiting[0];
      if (!next) return d;
      return {
        ...d,
        queue: d.queue.map((q) => (q.id === next.id ? { ...q, status: 'serving' } : q.status === 'serving' ? { ...q, status: 'done' } : q)),
        appointments: d.appointments.map((a) =>
          a.id === next.appointmentId ? { ...a, status: 'in_progress' } : a.status === 'in_progress' ? { ...a, status: 'done' } : a),
        audit: [{ id: uid('au'), actor: 'سلمى الإدريسي', role: 'receptionist', action: 'نداء المريض التالي', target: `${next.patientName} #${next.number}`, at: nowStamp() }, ...d.audit],
      };
    });
  }, []);

  const skipEntry: Ctx['skipEntry'] = useCallback((id) => {
    setData((d) => ({
      ...d,
      queue: d.queue.map((q) => (q.id === id ? { ...q, status: 'skipped' } : q)),
      audit: [{ id: uid('au'), actor: 'سلمى الإدريسي', role: 'receptionist', action: 'تخطي مريض', target: d.queue.find((q) => q.id === id)?.patientName ?? '', at: nowStamp() }, ...d.audit],
    }));
  }, []);

  const finishEntry: Ctx['finishEntry'] = useCallback((id) => {
    setData((d) => ({
      ...d,
      queue: d.queue.map((q) => (q.id === id ? { ...q, status: 'done' } : q)),
      appointments: d.appointments.map((a) => (a.id === d.queue.find((q) => q.id === id)?.appointmentId ? { ...a, status: 'done' } : a)),
    }));
  }, []);

  const saveConsultation: Ctx['saveConsultation'] = useCallback((input) => {
    const reference = `RX-${Math.floor(4000 + Math.random() * 900)}`;
    setData((d) => {
      const appt = d.appointments.find((a) => a.id === input.appointmentId);
      if (!appt) return d;
      const consultation = {
        id: uid('c'), appointmentId: appt.id, patientId: appt.patientId, patientName: appt.patientName,
        diagnosis: input.diagnosis, notes: input.notes, nextControl: input.nextControl, createdAt: nowStamp().slice(0, 10),
      };
      const prescription = input.items.length
        ? {
            id: uid('rx'), reference, patientId: appt.patientId, patientName: appt.patientName, doctorName: DOCTOR_NAME,
            issuedAt: nowStamp().slice(0, 10), renewable: true, reminder: ['08:00', '20:00'], items: input.items,
          }
        : null;
      return {
        ...d,
        consultations: [consultation, ...d.consultations],
        prescriptions: prescription ? [prescription, ...d.prescriptions] : d.prescriptions,
        appointments: d.appointments.map((a) => (a.id === appt.id ? { ...a, status: 'done' } : a)),
        queue: d.queue.map((q) => (q.appointmentId === appt.id ? { ...q, status: 'done' } : q)),
        invoices: [{ id: uid('inv'), patientName: appt.patientName, amount: appt.price, date: nowStamp().slice(0, 10), method: 'نقداً', status: 'paid' as const, items: input.diagnosis }, ...d.invoices],
        audit: [{ id: uid('au'), actor: DOCTOR_NAME, role: 'doctor', action: 'حفظ الاستشارة', target: `${appt.patientName} — ${input.diagnosis}`, at: nowStamp() }, ...d.audit],
      };
    });
    return { reference };
  }, []);

  const requestRefill: Ctx['requestRefill'] = useCallback((rxId) => {
    setData((d) => {
      const rx = d.prescriptions.find((p) => p.id === rxId);
      return {
        ...d,
        audit: [{ id: uid('au'), actor: patientName, role: 'patient', action: 'طلب تجديد وصفة', target: rx?.reference ?? rxId, at: nowStamp() }, ...d.audit],
        messages: [{ id: uid('m'), patientId, patientName, channel: 'app' as const, body: `طلب تجديد الوصفة ${rx?.reference ?? ''} لمدة شهر.`, at: nowStamp(), direction: 'in' as const, status: 'sent' as const }, ...d.messages],
      };
    });
  }, [patientId, patientName]);

  const addLab: Ctx['addLab'] = useCallback((input) => {
    setData((d) => ({
      ...d,
      labs: [{ id: uid('lab'), patientId, category: input.category, title: input.title, examDate: nowStamp().slice(0, 10), summary: input.summary, result: input.summary }, ...d.labs],
      audit: [{ id: uid('au'), actor: patientName, role: 'patient', action: 'رفع وثيقة طبية', target: input.title, at: nowStamp() }, ...d.audit],
    }));
  }, [patientId, patientName]);

  const payInvoice: Ctx['payInvoice'] = useCallback((id) => {
    setData((d) => ({ ...d, invoices: d.invoices.map((i) => (i.id === id ? { ...i, status: 'paid' } : i)) }));
  }, []);

  const restock: Ctx['restock'] = useCallback((id, delta) => {
    setData((d) => ({ ...d, stock: d.stock.map((s) => (s.id === id ? { ...s, quantity: Math.max(0, s.quantity + delta) } : s)) }));
  }, []);

  const sendMessage: Ctx['sendMessage'] = useCallback((patientId, body) => {
    setData((d) => ({
      ...d,
      messages: [{ id: uid('m'), patientId, patientName: d.patients.find((p) => p.id === patientId)?.name ?? '', channel: 'whatsapp' as const, body, at: nowStamp(), direction: 'out' as const, status: 'sent' as const }, ...d.messages],
    }));
  }, []);

  const sharePrescription: Ctx['sharePrescription'] = useCallback((rxId) => {
    const token = Math.random().toString(36).slice(2, 8);
    const link = `shifa.ma/s/${token}-temp`;
    setData((d) => ({
      ...d,
      audit: [{ id: uid('au'), actor: patientName, role: 'patient', action: 'مشاركة مؤقتة للوصفة', target: `${rxId} — 24 ساعة`, at: nowStamp() }, ...d.audit],
    }));
    return link;
  }, [patientName]);

  const addPatient: Ctx['addPatient'] = useCallback((name, phone) => {
    const id = uid('p');
    const code = generateAccessCode();
    setData((d) => ({
      ...d,
      patients: [...d.patients, { id, name, phone, birth: '', blood: '؟', allergies: [], chronic: [], emergencyName: '', emergencyPhone: '', city: '', accessCode: code }],
    }));
    return { id, code };
  }, []);

  const regenerateAccessCode: Ctx['regenerateAccessCode'] = useCallback((targetId) => {
    const code = generateAccessCode();
    setData((d) => ({
      ...d,
      patients: d.patients.map((p) => (p.id === targetId ? { ...p, accessCode: code } : p)),
      audit: [{ id: uid('au'), actor: 'سلمى الإدريسي', role: 'receptionist', action: 'إعادة توليد شيفرة مريض', target: d.patients.find((p) => p.id === targetId)?.name ?? targetId, at: nowStamp() }, ...d.audit],
    }));
    return code;
  }, []);

  const setLang = useCallback((l: Lang) => setLangState(l), []);
  const toggleDark = useCallback(() => setDark((v) => !v), []);

  const value = useMemo<Ctx>(() => ({
    lang, setLang, t, dark, toggleDark, pal, dir: lang === 'ar' ? 'row-reverse' : 'row',
    role, session, login, loginWithCode, logout, data, ready, route, go, back,
    patientId, doctorName: DOCTOR_NAME,
    queueFor, myNextAppointment,
    bookAppointment, setAppointmentStatus, checkIn, callNext, skipEntry, finishEntry,
    saveConsultation, requestRefill, addLab, payInvoice, restock, sendMessage,
    sharePrescription, addPatient, regenerateAccessCode, logAudit,
  }), [lang, setLang, t, dark, toggleDark, pal, role, session, login, loginWithCode, logout, data, ready, route, go, back, patientId,
    queueFor, myNextAppointment, bookAppointment, setAppointmentStatus, checkIn, callNext, skipEntry, finishEntry, saveConsultation,
    requestRefill, addLab, payInvoice, restock, sendMessage, sharePrescription, addPatient, regenerateAccessCode, logAudit]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore outside StoreProvider');
  return ctx;
}
