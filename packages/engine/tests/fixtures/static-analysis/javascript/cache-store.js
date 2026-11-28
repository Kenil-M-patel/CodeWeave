import { createHash } from 'node:crypto';
import path from 'node:path';

export function hashString(content, algorithm = 'sha256') {
  return createHash(algorithm).update(content).digest('hex');
}

export class CacheStore {
  constructor(baseDir) {
    this.baseDir = baseDir;
    this.memoryCache = new Map();
  }

  get(key) {
    const hashed = hashString(key);
    return this.memoryCache.get(hashed);
  }

  set(key, val) {
    const hashed = hashString(key);
    this.memoryCache.set(hashed, val);
  }
}

export const DEFAULT_TIMEOUT_MS = 5000;
