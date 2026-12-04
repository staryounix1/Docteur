import type { Role } from './data';

export type StaffRole = Exclude<Role, 'patient'>;

export type Account = {
  email: string;
  role: StaffRole;
  name: string;
  title: string;
  home: string;
};

export type Session = { email: string; role: Role; name: string; patientId?: string };

export const ACCOUNTS: Account[] = [
  {
    email: 'doctor@shifa.ma',
    role: 'doctor',
    name: 'د. يوسف المنصوري',
    title: 'طبيب عام — عيادة شفاء',
    home: 'doctor-home',
  },
  {
    email: 'secretaire@shifa.ma',
    role: 'receptionist',
    name: 'سلمى الإدريسي',
    title: 'سكرتيرة الاستقبال',
    home: 'reception',
  },
];

export function findStaffAccount(email: string): Account | null {
  const normalized = email.trim().toLowerCase();
  return ACCOUNTS.find((a) => a.email === normalized) ?? null;
}

export function homeFor(role: Role): string {
  if (role === 'doctor') return 'doctor-home';
  if (role === 'receptionist') return 'reception';
  return 'patient-home';
}
