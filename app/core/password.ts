// Argon2id password hashing with the locked parameters (BR-AUTH-07, NFR-SEC-001,
// ADR0004): PHC v19, m=65536 KiB, t=3, p=1, 16-byte random salt, 32-byte tag,
// at most two hashes in flight. Parameters are never lowered to pass a check.
import { randomBytes } from 'node:crypto';
import { hash, verify, parseOptions } from '@node-rs/argon2';

// Numeric values of the package's const enums (Algorithm.Argon2id, Version.V0x13).
const ARGON2ID = 2;
const V0X13 = 1;

export const PASSWORD_PARAMS = Object.freeze({ memoryCost: 65536, timeCost: 3, parallelism: 1, outputLen: 32, saltLen: 16 });
export const MAX_IN_FLIGHT_HASHES = 2;

class Semaphore {
  private active = 0;
  private waiting: (() => void)[] = [];
  peak = 0;
  constructor(private readonly limit: number) {}
  async run<T>(work: () => Promise<T>): Promise<T> {
    if (this.active >= this.limit) await new Promise<void>(resolve => this.waiting.push(resolve));
    this.active += 1;
    this.peak = Math.max(this.peak, this.active);
    try {
      return await work();
    } finally {
      this.active -= 1;
      this.waiting.shift()?.();
    }
  }
}

export const hashGate = new Semaphore(MAX_IN_FLIGHT_HASHES);

export function hashPassword(password: string): Promise<string> {
  return hashGate.run(() => hash(password, {
    algorithm: ARGON2ID as never, version: V0X13 as never,
    memoryCost: PASSWORD_PARAMS.memoryCost, timeCost: PASSWORD_PARAMS.timeCost,
    parallelism: PASSWORD_PARAMS.parallelism, outputLen: PASSWORD_PARAMS.outputLen,
    salt: randomBytes(PASSWORD_PARAMS.saltLen),
  }));
}

export async function verifyPassword(phc: string, password: string): Promise<boolean> {
  return hashGate.run(async () => {
    try {
      return await verify(phc, password);
    } catch {
      // Malformed or synthetic non-login PHC strings never authenticate.
      return false;
    }
  });
}

/** True when a stored hash was produced with parameters other than the locked set. */
export function needsRehash(phc: string): boolean {
  try {
    const o = parseOptions(phc);
    return Number(o.algorithm) !== ARGON2ID || Number(o.version) !== V0X13 || o.memoryCost !== PASSWORD_PARAMS.memoryCost
      || o.timeCost !== PASSWORD_PARAMS.timeCost || o.parallelism !== PASSWORD_PARAMS.parallelism
      || o.outputLen !== PASSWORD_PARAMS.outputLen || o.saltLen !== PASSWORD_PARAMS.saltLen;
  } catch {
    return false;
  }
}

let dummy: Promise<string> | null = null;
/** Fixed per-process dummy hash verified for unknown users, so timing does not reveal accounts. */
export function dummyHash(): Promise<string> {
  dummy ??= hashPassword(randomBytes(32).toString('base64url'));
  return dummy;
}
