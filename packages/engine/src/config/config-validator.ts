import type { EngineConfig } from './engine-config';

export function validateEngineConfig(config: EngineConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (config.runtime?.concurrency !== undefined && config.runtime.concurrency <= 0) {
    errors.push('runtime.concurrency must be greater than 0');
  }
  return { valid: errors.length === 0, errors };
}
