export type Role = 'patient' | 'doctor' | 'receptionist';

export type Patient = {
  id: string; name: string; phone: string; birth: string; blood: string;
  allergies: string[]; chronic: string[]; emergencyName: string; emergencyPhone: string;
  city: string;
  accessCode: string;
};

export type AppointmentStatus = 'booked' | 'confirmed' | 'waiting' | 'in_progress' | 'done' | 'postponed' | 'cancelled';

export type Appointment = {
  id: string; patientId: string; patientName: string; doctorId: string;
  date: string; time: string; reason: string; price: number;
  isWalkIn: boolean; isFollowUp: boolean; status: AppointmentStatus;
};

export type QueueEntry = {
  id: string; appointmentId: string; patientId: string; patientName: string;
  number: number; status: 'waiting' | 'serving' | 'done' | 'skipped';
};

export type PrescriptionItem = {
  name: string; dosage: string; frequency: string; duration: number; instructions: string;
};

export type Prescription = {
  id: string; reference: string; patientId: string; patientName: string; doctorName: string;
  issuedAt: string; renewable: boolean; reminder: string[]; items: PrescriptionItem[];
};

export type Consultation = {
  id: string; appointmentId: string; patientId: string; patientName: string;
  diagnosis: string; notes: string; nextControl: string; createdAt: string;
};

export type LabDoc = {
  id: string; patientId: string; category: 'blood' | 'imaging'; title: string;
  examDate: string; summary: string; result: string; trend?: string;
};

export type Invoice = {
  id: string; patientName: string; amount: number; date: string; method: string;
  status: 'paid' | 'pending'; items: string;
};

export type StockItem = {
  id: string; name: string; form: string; quantity: number; threshold: number; price: number;
};

export type AuditEntry = {
  id: string; actor: string; role: string; action: string; target: string; at: string;
};

export type Message = {
  id: string; patientId: string; patientName: string; channel: 'whatsapp' | 'app';
  body: string; at: string; direction: 'out' | 'in'; status: 'sent' | 'delivered' | 'read';
};

export type ClinicData = {
  patients: Patient[];
  appointments: Appointment[];
  queue: QueueEntry[];
  prescriptions: Prescription[];
  consultations: Consultation[];
  labs: LabDoc[];
  invoices: Invoice[];
  stock: StockItem[];
  audit: AuditEntry[];
  messages: Message[];
};

export const DOCTOR_ID = 'dr-youssef';
export const DOCTOR_NAME = 'د. يوسف المنصوري';

const today = '2026-12-03';

export const demo: ClinicData = {
  patients: [
    {
      id: 'p-nadia', name: 'نادية بنعلي', phone: '+212 6 61 20 44 87', birth: '1989-04-12',
      blood: 'O+', allergies: ['البنسلين Pénicilline'], chronic: ['ارتفاع ضغط الدم'],
      emergencyName: 'أمين بنعلي (زوج)', emergencyPhone: '+212 6 61 55 12 03', city: 'الرباط',
      accessCode: 'K7QM-4T9R',
    },
    {
      id: 'p-karim', name: 'كريم التازي', phone: '+212 6 62 88 31 20', birth: '1978-11-02',
      blood: 'A+', allergies: ['حساسية الأسبرين'], chronic: ['سكري من النوع 2'],
      emergencyName: 'هدى التازي (زوجة)', emergencyPhone: '+212 6 62 11 47 65', city: 'سلا',
      accessCode: 'P2XH-8WND',
    },
    {
      id: 'p-salma', name: 'سلمى الإدريسي', phone: '+212 6 63 44 09 18', birth: '1995-06-21',
      blood: 'B-', allergies: [], chronic: [],
      emergencyName: 'يوسف الإدريسي (أخ)', emergencyPhone: '+212 6 63 90 12 44', city: 'تمارة',
      accessCode: 'B5RJ-3LFA',
    },
    {
      id: 'p-omar', name: 'عمر العلمي', phone: '+212 6 64 77 32 90', birth: '1962-02-08',
      blood: 'AB+', allergies: ['مادة الصوديوم'], chronic: ['قصور كلوي خفيف'],
      emergencyName: 'سعاد العلمي (بنت)', emergencyPhone: '+212 6 64 22 88 31', city: 'الرباط',
      accessCode: 'T9GY-6MCE',
    },
  ],
  appointments: [
    { id: 'a-14', patientId: 'p-nadia', patientName: 'نادية بنعلي', doctorId: DOCTOR_ID, date: today, time: '11:30', reason: 'استشارة طبية', price: 300, isWalkIn: false, isFollowUp: false, status: 'waiting' },
    { id: 'a-11', patientId: 'p-karim', patientName: 'كريم التازي', doctorId: DOCTOR_ID, date: today, time: '10:30', reason: 'متابعة ضغط الدم', price: 300, isWalkIn: false, isFollowUp: true, status: 'in_progress' },
    { id: 'a-12', patientId: 'p-salma', patientName: 'سلمى الإدريسي', doctorId: DOCTOR_ID, date: today, time: '12:00', reason: 'فحص عام', price: 300, isWalkIn: false, isFollowUp: false, status: 'confirmed' },
    { id: 'a-13', patientId: 'p-omar', patientName: 'عمر العلمي', doctorId: DOCTOR_ID, date: today, time: '12:30', reason: 'متابعة تحاليل', price: 300, isWalkIn: true, isFollowUp: true, status: 'booked' },
    { id: 'a-15', patientId: 'p-nadia', patientName: 'نادية بنعلي', doctorId: DOCTOR_ID, date: '2026-12-10', time: '16:30', reason: 'مراقبة ضغط الدم', price: 300, isWalkIn: false, isFollowUp: true, status: 'confirmed' },
  ],
  queue: [
    { id: 'q-11', appointmentId: 'a-11', patientId: 'p-karim', patientName: 'كريم التازي', number: 11, status: 'serving' },
    { id: 'q-12', appointmentId: 'a-12', patientId: 'p-salma', patientName: 'سلمى الإدريسي', number: 12, status: 'waiting' },
    { id: 'q-13', appointmentId: 'a-13', patientId: 'p-omar', patientName: 'عمر العلمي', number: 13, status: 'waiting' },
    { id: 'q-14', appointmentId: 'a-14', patientId: 'p-nadia', patientName: 'نادية بنعلي', number: 14, status: 'waiting' },
  ],
  prescriptions: [
    {
      id: 'rx-4092', reference: 'RX-4092', patientId: 'p-nadia', patientName: 'نادية بنعلي', doctorName: DOCTOR_NAME,
      issuedAt: '2026-12-03', renewable: true, reminder: ['08:00', '20:00'],
      items: [
        { name: 'Amlodipine 5mg', dosage: 'قرص واحد', frequency: 'مرة يومياً', duration: 30, instructions: 'صباحاً مع الماء' },
        { name: 'Kardégic 75mg', dosage: 'كيس واحد', frequency: 'مرة يومياً', duration: 30, instructions: 'قبل الغداء' },
      ],
    },
  ],
  consultations: [
    { id: 'c-1', appointmentId: 'a-0', patientId: 'p-nadia', patientName: 'نادية بنعلي', diagnosis: 'ارتفاع ضغط الدم الأساسي', notes: 'الضغط 138/86. الاستمرار على نفس العلاج مع تقليل الملح.', nextControl: '2026-12-10', createdAt: '2026-11-05' },
    { id: 'c-2', appointmentId: 'a-1', patientId: 'p-nadia', patientName: 'نادية بنعلي', diagnosis: 'ارتفاع ضغط الدم الأساسي', notes: 'تحسن ملحوظ. LDL انخفض 14%.', nextControl: '2026-12-03', createdAt: '2026-11-19' },
  ],
  labs: [
    { id: 'lab-1', patientId: 'p-nadia', category: 'blood', title: 'تحليل الكوليسترول الكامل', examDate: '2026-11-19', summary: 'LDL 1.9 g/L', result: '1.9', trend: 'تحسن 14%' },
    { id: 'lab-2', patientId: 'p-nadia', category: 'blood', title: 'تعداد الدم الكامل (NFS)', examDate: '2026-11-19', summary: 'ضمن المعدل الطبيعي', result: 'طبيعي' },
    { id: 'lab-3', patientId: 'p-nadia', category: 'imaging', title: 'أشعة الصدر (Radiographie)', examDate: '2026-10-02', summary: 'لا توجد آفة رئوية', result: 'طبيعي' },
    { id: 'lab-4', patientId: 'p-nadia', category: 'blood', title: 'وظائف الكلى', examDate: '2026-09-14', summary: 'Creatinine 9.1 mg/L', result: '9.1' },
  ],
  invoices: [
    { id: 'inv-1', patientName: 'كريم التازي', amount: 300, date: today, method: 'نقداً', status: 'paid', items: 'استشارة متابعة' },
    { id: 'inv-2', patientName: 'سلمى الإدريسي', amount: 300, date: '2026-12-02', method: 'بطاقة', status: 'paid', items: 'فحص عام' },
    { id: 'inv-3', patientName: 'عمر العلمي', amount: 300, date: '2026-12-02', method: 'تحويل', status: 'pending', items: 'متابعة تحاليل' },
    { id: 'inv-4', patientName: 'نادية بنعلي', amount: 300, date: '2026-11-19', method: 'نقداً', status: 'paid', items: 'استشارة + وصفة' },
  ],
  stock: [
    { id: 's-1', name: 'Amlodipine 5mg', form: 'علبة 30 قرص', quantity: 42, threshold: 10, price: 34 },
    { id: 's-2', name: 'Kardégic 75mg', form: 'علبة 30 كيس', quantity: 7, threshold: 10, price: 48 },
    { id: 's-3', name: 'Paracétamol 500mg', form: 'علبة 20 قرص', quantity: 120, threshold: 20, price: 12 },
    { id: 's-4', name: 'Metformine 850mg', form: 'علبة 60 قرص', quantity: 3, threshold: 8, price: 26 },
  ],
  audit: [
    { id: 'au-1', actor: 'سلمى الإدريسي', role: 'receptionist', action: 'تسجيل حضور', target: 'نادية بنعلي #14', at: '2026-12-03 09:12' },
    { id: 'au-2', actor: 'د. يوسف المنصوري', role: 'doctor', action: 'فتح الملف الطبي', target: 'كريم التازي #11', at: '2026-12-03 10:31' },
    { id: 'au-3', actor: 'نادية بنعلي', role: 'patient', action: 'مشاركة مؤقتة للوصفة', target: 'RX-4092 — 24 ساعة', at: '2026-12-03 08:40' },
    { id: 'au-4', actor: 'النظام', role: 'system', action: 'تشفير حقول طبية', target: 'consultations.notes', at: '2026-12-03 00:00' },
  ],
  messages: [
    { id: 'm-1', patientId: 'p-nadia', patientName: 'نادية بنعلي', channel: 'whatsapp', body: 'تذكير: موعدك غداً 11:30 مع د. المنصوري.', at: '2026-12-02 18:00', direction: 'out', status: 'delivered' },
    { id: 'm-2', patientId: 'p-nadia', patientName: 'نادية بنعلي', channel: 'whatsapp', body: 'شكراً، سأحضر في الوقت.', at: '2026-12-02 18:22', direction: 'in', status: 'read' },
    { id: 'm-3', patientId: 'p-karim', patientName: 'كريم التازي', channel: 'whatsapp', body: 'يرجى إحضار نتائج التحاليل الأخيرة.', at: '2026-12-03 08:05', direction: 'out', status: 'read' },
  ],
};

export const emptyData: ClinicData = {
  patients: [],
  appointments: [],
  queue: [],
  prescriptions: [],
  consultations: [],
  labs: [],
  invoices: [],
  stock: [],
  audit: [],
  messages: [],
};

const COLLECTIONS: (keyof ClinicData)[] = [
  'patients', 'appointments', 'queue', 'prescriptions', 'consultations',
  'labs', 'invoices', 'stock', 'audit', 'messages',
];

export function normalizeClinicData(doc: Partial<ClinicData> | null | undefined): ClinicData {
  const next: ClinicData = { ...emptyData };
  if (!doc || typeof doc !== 'object') return next;
  COLLECTIONS.forEach((key) => {
    const value = (doc as Record<string, unknown>)[key];
    if (Array.isArray(value)) (next as unknown as Record<string, unknown>)[key] = value;
  });
  return next;
}
