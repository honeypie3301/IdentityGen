const SEED_MALE = [
  "James", "John", "Robert", "Michael", "William", "David", "Richard", "Joseph", "Thomas", "Charles",
  "Christopher", "Daniel", "Matthew", "Anthony", "Mark", "Donald", "Steven", "Paul", "Andrew", "Joshua",
  "Kenneth", "Kevin", "Brian", "George", "Edward", "Ronald", "Timothy", "Jason", "Jeffrey", "Ryan",
  "Jacob", "Gary", "Nicholas", "Eric", "Jonathan", "Stephen", "Larry", "Justin", "Scott", "Brandon",
  "Benjamin", "Samuel", "Gregory", "Frank", "Alexander", "Raymond", "Patrick", "Jack", "Dennis", "Jerry"
];

const SEED_FEMALE = [
  "Mary", "Patricia", "Jennifer", "Linda", "Elizabeth", "Barbara", "Susan", "Jessica", "Sarah", "Karen",
  "Nancy", "Lisa", "Betty", "Margaret", "Sandra", "Ashley", "Kimberly", "Emily", "Donna", "Michelle",
  "Dorothy", "Carol", "Amanda", "Melissa", "Deborah", "Stephanie", "Rebecca", "Sharon", "Laura", "Cynthia",
  "Kathleen", "Amy", "Shirley", "Angela", "Helen", "Anna", "Brenda", "Pamela", "Nicole", "Emma",
  "Samantha", "Katherine", "Christine", "Debra", "Rachel", "Catherine", "Carolyn", "Janet", "Ruth", "Maria"
];

const SEED_LAST = [
  "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez",
  "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin",
  "Lee", "Perez", "Thompson", "White", "Harris", "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson",
  "Walker", "Young", "Allen", "King", "Wright", "Scott", "Torres", "Nguyen", "Hill", "Flores",
  "Green", "Adams", "Nelson", "Baker", "Hall", "Rivera", "Campbell", "Mitchell", "Carter", "Roberts"
];

interface ByteShard {
  bytes: Uint8Array;
  starts: Uint32Array;
  ends: Uint32Array;
  count: number;
}

export type PoolSource = 'local-file' | 'seed';

export interface NameDatabaseStats {
  source: PoolSource;
  totalNames: number;
  localCount: number;
}

const utf8Decoder = new TextDecoder('utf-8');

let localMaleShard: ByteShard | null = null;
let localFemaleShard: ByteShard | null = null;
let localLastShard: ByteShard | null = null;
let initPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

function buildByteShard(buffer: ArrayBuffer): ByteShard {
  const bytes = new Uint8Array(buffer);
  const len = bytes.length;
  let lineCount = 0;
  let lineStart = 0;
  for (let i = 0; i <= len; i++) {
    if (i === len || bytes[i] === 10) {
      let end = i;
      if (end > lineStart && bytes[end - 1] === 13) end--;
      if (end > lineStart) lineCount++;
      lineStart = i + 1;
    }
  }

  const starts = new Uint32Array(lineCount);
  const ends = new Uint32Array(lineCount);
  let idx = 0;
  lineStart = 0;

  for (let i = 0; i <= len; i++) {
    if (i === len || bytes[i] === 10) {
      let end = i;
      if (end > lineStart && bytes[end - 1] === 13) end--;
      if (end > lineStart) {
        starts[idx] = lineStart;
        ends[idx] = end;
        idx++;
      }
      lineStart = i + 1;
    }
  }

  return { bytes, starts, ends, count: idx };
}

function sampleFromShard(
  shard: ByteShard | null,
  fallback: string[],
  rng: () => number = Math.random
): string {
  if (!shard || shard.count === 0) {
    return fallback[Math.floor(rng() * fallback.length)];
  }
  const idx = Math.floor(rng() * shard.count);
  const slice = shard.bytes.subarray(shard.starts[idx], shard.ends[idx]);
  return utf8Decoder.decode(slice);
}

async function fetchLocalShard(url: string): Promise<ByteShard | null> {
  try {
    const res = await fetch(url, { cache: 'force-cache' });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return buildByteShard(buf);
  } catch {
    return null;
  }
}

async function loadLocalShards(): Promise<void> {
  if (localMaleShard && localFemaleShard && localLastShard) return;
  const [male, female, last] = await Promise.all([
    localMaleShard ? Promise.resolve(localMaleShard) : fetchLocalShard('/data/male.txt'),
    localFemaleShard ? Promise.resolve(localFemaleShard) : fetchLocalShard('/data/female.txt'),
    localLastShard ? Promise.resolve(localLastShard) : fetchLocalShard('/data/last.txt'),
  ]);
  if (male) localMaleShard = male;
  if (female) localFemaleShard = female;
  if (last) localLastShard = last;
  notifyListeners();
}

export function initNameDatabase(): Promise<void> {
  if (!initPromise) {
    initPromise = loadLocalShards();
  }
  return initPromise;
}

export function subscribeNameDatabase(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getNameDatabaseStats(): NameDatabaseStats {
  const localCount =
    (localMaleShard?.count ?? 0) +
    (localFemaleShard?.count ?? 0) +
    (localLastShard?.count ?? 0);

  if (localCount > 0) {
    return {
      source: 'local-file',
      totalNames: localCount,
      localCount,
    };
  }
  return {
    source: 'seed',
    totalNames: SEED_MALE.length + SEED_FEMALE.length + SEED_LAST.length,
    localCount: 0,
  };
}

export function sampleFirstName(
  gender: 'male' | 'female',
  rng: () => number = Math.random
): string {
  const shard = gender === 'female' ? localFemaleShard : localMaleShard;
  const seed = gender === 'female' ? SEED_FEMALE : SEED_MALE;
  return sampleFromShard(shard, seed, rng);
}

export function sampleLastName(rng: () => number = Math.random): string {
  return sampleFromShard(localLastShard, SEED_LAST, rng);
}
