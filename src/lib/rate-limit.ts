type Entry = { count: number; lockedUntil: number };

const attempts = new Map<string, Entry>();

export function isLocked(key: string): { locked: boolean; retryAfterSeconds: number } {
  const entry = attempts.get(key);
  const now = Date.now();
  if (!entry) return { locked: false, retryAfterSeconds: 0 };
  if (entry.lockedUntil > now) {
    return { locked: true, retryAfterSeconds: Math.ceil((entry.lockedUntil - now) / 1000) };
  }
  return { locked: false, retryAfterSeconds: 0 };
}

export function recordFailure(key: string) {
  const entry = attempts.get(key) ?? { count: 0, lockedUntil: 0 };
  entry.count += 1;
  if (entry.count >= 5) {
    entry.lockedUntil = Date.now() + 15 * 60 * 1000;
  }
  attempts.set(key, entry);
}

export function recordSuccess(key: string) {
  attempts.delete(key);
}

export function failureCount(key: string) {
  return attempts.get(key)?.count ?? 0;
}
