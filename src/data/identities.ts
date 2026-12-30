import { sampleFirstName, sampleLastName } from './nameDatabase';
import { LocaleCode, generateRegionalContact } from './regionalData';

export type GenderOption = 'random' | 'female' | 'male';
export type { LocaleCode } from './regionalData';

export type LockableField =
  | 'firstName'
  | 'lastName'
  | 'username'
  | 'email'
  | 'password'
  | 'gender'
  | 'dateOfBirth'
  | 'phone'
  | 'address';

export type LockedFieldsMap = Partial<Record<LockableField, boolean>>;

export interface GeneratorOptions {
  gender: GenderOption;
  locale: LocaleCode;
  minAge: number;
  maxAge: number;
  useNumbers: boolean;
  birthYearEmail: boolean;
  multipleFormats: boolean;
  emailDomain: string;
  emailTag: string;
  passwordLength: number;
  seed: string;
}

export interface IdentityRecord {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  gender: 'male' | 'female';
  dateOfBirth: string;
  phone: string;
  address: string;
  locale: LocaleCode;
  password: string;
  createdAt: string;
  seedLabel?: string;
}

export type PasswordStrengthLevel = 'weak' | 'good' | 'strong';

export interface PasswordEntropyEstimate {
  bits: number;
  strength: PasswordStrengthLevel;
  label: 'Weak' | 'Good' | 'Strong';
  poolSize: number;
}

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*';
const ALL_CHARS = UPPER + LOWER + DIGITS + SYMBOLS;

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createSeededRng(seed: string): () => number {
  let state = hashSeed(seed) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInt(maxExclusive: number, rng?: () => number): number {
  if (maxExclusive <= 1) return 0;
  if (rng) {
    return Math.floor(rng() * maxExclusive);
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    const buf = new Uint32Array(1);
    while (true) {
      crypto.getRandomValues(buf);
      if (buf[0] < limit) {
        return buf[0] % maxExclusive;
      }
    }
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function generateRealisticDateOfBirth(
  minAge: number = 18,
  maxAge: number = 72,
  rng: () => number = Math.random
): string {
  const today = new Date();
  const clampedMin = Math.min(90, Math.max(18, Math.round(minAge)));
  const clampedMax = Math.min(90, Math.max(clampedMin, Math.round(maxAge)));

  const latestBirthDate = new Date(
    today.getFullYear() - clampedMin,
    today.getMonth(),
    today.getDate()
  );
  const earliestBirthDate = new Date(
    today.getFullYear() - clampedMax,
    today.getMonth(),
    today.getDate()
  );

  const minMs = earliestBirthDate.getTime();
  const maxMs = latestBirthDate.getTime();
  const weightedUnit =
    clampedMax - clampedMin <= 3 ? rng() : (rng() + rng()) / 2;
  const dob = new Date(minMs + weightedUnit * (maxMs - minMs));

  const year = dob.getFullYear();
  const month = String(dob.getMonth() + 1).padStart(2, '0');
  const day = String(dob.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateAge(dateOfBirth: string): number {
  const parts = dateOfBirth.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 0;
  const [birthYear, birthMonth, birthDay] = parts;
  const today = new Date();
  let age = today.getFullYear() - birthYear;
  const monthDiff = today.getMonth() + 1 - birthMonth;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDay)) {
    age--;
  }
  return Math.max(0, age);
}

export function generatePassword(
  length: number = 12,
  rng?: () => number
): string {
  const safeLength = Math.min(64, Math.max(6, Math.round(length)));
  const chars: string[] = [
    UPPER[randomInt(UPPER.length, rng)],
    LOWER[randomInt(LOWER.length, rng)],
    DIGITS[randomInt(DIGITS.length, rng)],
    SYMBOLS[randomInt(SYMBOLS.length, rng)],
  ];

  while (chars.length < safeLength) {
    chars.push(ALL_CHARS[randomInt(ALL_CHARS.length, rng)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rng);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

export function estimatePasswordEntropy(password: string): PasswordEntropyEstimate {
  const length = password.length;
  if (length === 0) {
    return { bits: 0, strength: 'weak', label: 'Weak', poolSize: 0 };
  }

  let hasLower = false;
  let hasUpper = false;
  let hasDigit = false;
  let hasSymbol = false;
  let hasExtendedSymbol = false;
  const uniqueChars = new Set<string>();

  for (let i = 0; i < length; i++) {
    const ch = password[i];
    uniqueChars.add(ch);
    const code = ch.charCodeAt(0);
    if (code >= 97 && code <= 122) {
      hasLower = true;
    } else if (code >= 65 && code <= 90) {
      hasUpper = true;
    } else if (code >= 48 && code <= 57) {
      hasDigit = true;
    } else {
      hasSymbol = true;
      if (!SYMBOLS.includes(ch)) {
        hasExtendedSymbol = true;
      }
    }
  }

  const poolSize =
    (hasLower ? 26 : 0) +
    (hasUpper ? 26 : 0) +
    (hasDigit ? 10 : 0) +
    (hasSymbol ? (hasExtendedSymbol ? 32 : SYMBOLS.length) : 0);

  let rawBits = poolSize > 1 ? length * Math.log2(poolSize) : 0;

  const expectedSpace = Math.min(length, Math.max(1, poolSize));
  const diversityRatio = uniqueChars.size / expectedSpace;
  if (diversityRatio < 0.55) {
    rawBits *= diversityRatio / 0.55;
  }

  let consecutiveRepeats = 0;
  for (let i = 1; i < length; i++) {
    if (password[i] === password[i - 1]) {
      consecutiveRepeats++;
    }
  }
  rawBits -= consecutiveRepeats * 3.5;

  let sequencePenalty = 0;
  for (let i = 2; i < length; i++) {
    const d1 = password.charCodeAt(i - 1) - password.charCodeAt(i - 2);
    const d2 = password.charCodeAt(i) - password.charCodeAt(i - 1);
    if ((d1 === 1 && d2 === 1) || (d1 === -1 && d2 === -1)) {
      sequencePenalty += 4;
    }
  }
  rawBits -= sequencePenalty;

  const bits = Math.max(0, Math.round(rawBits));

  if (bits < 55) {
    return { bits, strength: 'weak', label: 'Weak', poolSize };
  }
  if (bits < 80) {
    return { bits, strength: 'good', label: 'Good', poolSize };
  }
  return { bits, strength: 'strong', label: 'Strong', poolSize };
}

function normalizeToken(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

function sanitizeEmailDomain(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, '');
  if (!cleaned || !cleaned.includes('.')) {
    return 'gmail.com';
  }
  return cleaned;
}

function sanitizeEmailTag(raw: string): string {
  return raw
    .trim()
    .replace(/^\++/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
}

function generateUsername(
  fLow: string,
  lLow: string,
  birthYear: string,
  useNumbers: boolean,
  rng: () => number
): string {
  const yy = birthYear.slice(2);
  const fInit = fLow.charAt(0) || 'u';
  const candidates = [
    `${fLow}.${lLow}`,
    `${fLow}_${lLow}`,
    `${fInit}${lLow}${yy}`,
    `${fLow}.${lLow.charAt(0)}${yy}`,
    `${lLow}_${fLow}`,
  ];
  if (useNumbers) {
    const suffix = Math.floor(rng() * 900) + 10;
    candidates.push(`${fLow}${lLow.slice(0, 3)}${suffix}`);
    candidates.push(`${fInit}.${lLow}${suffix}`);
  }
  return candidates[Math.floor(rng() * candidates.length)];
}

export interface GenerateIdentityContext {
  previous?: IdentityRecord | null;
  lockedFields?: LockedFieldsMap;
  seedStep?: number;
}

export function generateIdentity(
  options: GeneratorOptions,
  context?: GenerateIdentityContext
): IdentityRecord {
  const trimmedSeed = options.seed.trim();
  const seedStep = context?.seedStep ?? 1;
  const seedLabel = trimmedSeed ? `${trimmedSeed}#${seedStep}` : undefined;
  const rng = seedLabel ? createSeededRng(seedLabel) : Math.random;

  const prev = context?.previous ?? null;
  const locks = context?.lockedFields ?? {};

  let selectedGender: 'male' | 'female' = 'male';
  if (locks.gender && prev) {
    selectedGender = prev.gender;
  } else if (options.gender === 'female') {
    selectedGender = 'female';
  } else if (options.gender === 'random') {
    selectedGender = rng() > 0.5 ? 'female' : 'male';
  }

  const sampledFirst = sampleFirstName(selectedGender, rng) || 'John';
  const sampledLast = sampleLastName(rng) || 'Doe';

  const first = locks.firstName && prev ? prev.firstName : sampledFirst;
  const last = locks.lastName && prev ? prev.lastName : sampledLast;

  const sampledDob = generateRealisticDateOfBirth(
    options.minAge,
    options.maxAge,
    rng
  );
  const dateOfBirth = locks.dateOfBirth && prev ? prev.dateOfBirth : sampledDob;
  const birthYear = dateOfBirth.slice(0, 4);
  const yy = birthYear.slice(2);

  const fLow = normalizeToken(first) || 'user';
  const lLow = normalizeToken(last) || 'name';

  const domain = sanitizeEmailDomain(options.emailDomain);
  const tag = sanitizeEmailTag(options.emailTag);
  const tagSuffix = tag ? `+${tag}` : '';

  const localParts: string[] = [];
  if (options.birthYearEmail) {
    localParts.push(`${fLow}.${lLow}${yy}`);
    localParts.push(`${fLow}${lLow}${birthYear}`);
    if (options.multipleFormats) {
      localParts.push(`${fLow.charAt(0)}${lLow}${yy}`);
      localParts.push(`${lLow}.${fLow}${yy}`);
      localParts.push(`${fLow}_${lLow}${yy}`);
    }
  } else if (options.multipleFormats) {
    localParts.push(`${fLow}.${lLow}`);
    localParts.push(`${fLow}${lLow}`);
    localParts.push(`${lLow}.${fLow}`);
  } else {
    localParts.push(`${fLow}${lLow}`);
  }

  if (options.useNumbers && !options.birthYearEmail) {
    const r1 = Math.floor(rng() * 8999999) + 1000000;
    const r2 = Math.floor(rng() * 89999) + 10000;
    localParts.push(`${fLow}${r1}`);
    if (options.multipleFormats) {
      localParts.push(`${fLow}.${lLow}${r2}`);
    }
  }

  const chosenLocal = localParts[Math.floor(rng() * localParts.length)];
  const synthesizedEmail = `${chosenLocal}${tagSuffix}@${domain}`;
  const email = locks.email && prev ? prev.email : synthesizedEmail;

  const synthesizedUsername = generateUsername(
    fLow,
    lLow,
    birthYear,
    options.useNumbers || options.birthYearEmail,
    rng
  );
  const username = locks.username && prev ? prev.username : synthesizedUsername;

  const synthesizedPassword = generatePassword(
    options.passwordLength,
    seedLabel ? rng : undefined
  );
  const password = locks.password && prev ? prev.password : synthesizedPassword;

  const contact = generateRegionalContact(options.locale, rng);
  const phone = locks.phone && prev ? prev.phone : contact.phone;
  const address = locks.address && prev ? prev.address : contact.address;

  const id = Math.random().toString(36).substring(2, 9);
  const now = new Date();
  const createdAt = now.toTimeString().slice(0, 8);

  return {
    id,
    firstName: first,
    lastName: last,
    username,
    email,
    gender: selectedGender,
    dateOfBirth,
    phone,
    address,
    locale: options.locale,
    password,
    createdAt,
    seedLabel,
  };
}

export function generateBatch(
  options: GeneratorOptions,
  count: number,
  context?: GenerateIdentityContext
): IdentityRecord[] {
  const results: IdentityRecord[] = [];
  const startStep = context?.seedStep ?? 1;
  for (let i = 0; i < count; i++) {
    results.push(
      generateIdentity(options, {
        previous: context?.previous,
        lockedFields: context?.lockedFields,
        seedStep: startStep + i,
      })
    );
  }
  return results;
}

export function formatIdentityPlain(identity: IdentityRecord): string {
  const formattedGender =
    identity.gender.charAt(0).toUpperCase() + identity.gender.slice(1);
  return [
    `First Name: ${identity.firstName}`,
    `Last Name: ${identity.lastName}`,
    `Username: ${identity.username}`,
    `Email: ${identity.email}`,
    `Password: ${identity.password}`,
    `Gender: ${formattedGender}`,
    `Date of Birth: ${identity.dateOfBirth}`,
    `Phone: ${identity.phone}`,
    `Address: ${identity.address}`,
  ].join('\n');
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function formatListAsCsv(items: IdentityRecord[]): string {
  const header =
    'First Name,Last Name,Username,Email,Password,Gender,Date of Birth,Locale,Phone,Address,Generated At';
  const rows = items.map((item) =>
    [
      csvCell(item.firstName),
      csvCell(item.lastName),
      csvCell(item.username),
      csvCell(item.email),
      csvCell(item.password),
      csvCell(item.gender),
      csvCell(item.dateOfBirth),
      csvCell(item.locale),
      csvCell(item.phone),
      csvCell(item.address),
      csvCell(item.createdAt),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function formatListAsPlain(items: IdentityRecord[]): string {
  return items
    .map(
      (item, idx) =>
        `[${String(idx + 1).padStart(2, '0')}]\n${formatIdentityPlain(item)}`
    )
    .join('\n\n');
}
