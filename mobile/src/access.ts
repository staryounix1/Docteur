import type { Patient } from './data';

// بلا أحرف متشابهة: لا 0/O ولا 1/I
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 8;

export function generateAccessCode(): string {
  let raw = '';
  for (let i = 0; i < CODE_LENGTH; i++) raw += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatCode(input: string): string {
  const raw = normalizeCode(input).slice(0, CODE_LENGTH);
  return raw.length > 4 ? `${raw.slice(0, 4)}-${raw.slice(4)}` : raw;
}

export function findPatientByCode(patients: Patient[], input: string): Patient | null {
  const wanted = normalizeCode(input);
  if (wanted.length !== CODE_LENGTH) return null;
  return patients.find((p) => normalizeCode(p.accessCode) === wanted) ?? null;
}
