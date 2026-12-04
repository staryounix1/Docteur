import type { Role } from './data';

export type StaffRole = Exclude<Role, 'patient'>;

export type Account = {
  email: string;
  password: string;
  role: StaffRole;
  name: string;
  title: string;
  home: string;
};

export type Session = { email: string; role: Role; name: string; patientId?: string };

export const ACCOUNTS: Account[] = [
  {
    email: 'doctor@shifa.ma',
    password: 'Shifa2026',
    role: 'doctor',
    name: 'د. يوسف المنصوري',
    title: 'طبيب عام — عيادة شفاء',
    home: 'doctor-home',
  },
  {
    email: 'secretaire@shifa.ma',
    password: 'Shifa2026',
    role: 'receptionist',
    name: 'سلمى الإدريسي',
    title: 'سكرتيرة الاستقبال',
    home: 'reception',
  },
];

export function findAccount(email: string, password: string): Account | null {
  const normalized = email.trim().toLowerCase();
  return ACCOUNTS.find((a) => a.email === normalized && a.password === password) ?? null;
}

export function homeFor(role: Role): string {
  if (role === 'doctor') return 'doctor-home';
  if (role === 'receptionist') return 'reception';
  return 'patient-home';
}
