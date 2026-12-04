const NBSP = '\u00A0';

export function usd(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  const [intPart, decPart] = rounded.toString().split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return decPart ? `${formattedInt}.${decPart}${NBSP}USD` : `${formattedInt}${NBSP}USD`;
}

export function digitsOnly(s: string): string {
  return s.replace(/\D/g, '');
}

/** "14051994" -> "14/05/1994" pendant la saisie. */
export function maskDate(input: string): string {
  const d = digitsOnly(input).slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

/** "14/05/1994" -> "1994-05-14" ; erreur si invalide ou mineur. */
export function parseBirthDate(input: string, today: Date = new Date()): { iso?: string; error?: string } {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input.trim());
  if (!m) return { error: 'Format attendu : JJ/MM/AAAA' };
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return { error: 'Date invalide' };
  }
  let age = today.getFullYear() - year;
  if (today.getMonth() < month - 1 || (today.getMonth() === month - 1 && today.getDate() < day)) age -= 1;
  if (age < 18) return { error: 'Vous devez avoir au moins 18 ans' };
  if (age > 110) return { error: 'Date invalide' };
  return { iso: `${m[3]}-${m[2]}-${m[1]}` };
}

/** Accepte 97 123 4567, 0971234567, +243971234567… -> "+243971234567" ou null. */
export function normalizePhone(input: string): string | null {
  let s = input.replace(/[\s().-]/g, '');
  if (s.startsWith('00243')) s = `+${s.slice(2)}`;
  else if (s.startsWith('243') && s.length === 12) s = `+${s}`;
  else if (s.startsWith('0') && s.length === 10) s = `+243${s.slice(1)}`;
  else if (s.length === 9 && (s[0] === '8' || s[0] === '9')) s = `+243${s}`;
  return /^\+243[89]\d{8}$/.test(s) ? s : null;
}

/** "+243971234567" -> "+243 97 123 4567". */
export function formatPhone(e164: string): string {
  const m = /^\+243(\d{2})(\d{3})(\d{4})$/.exec(e164);
  return m ? `+243 ${m[1]} ${m[2]} ${m[3]}` : e164;
}

export function parseNumber(input: string): number | null {
  const s = input.replace(/\s/g, '').replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function formatDateFr(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const months = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}
