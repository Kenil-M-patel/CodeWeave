import type { EngineConfig } from './engine-config';

export function getDefaultEngineConfig(): EngineConfig {
  return {
    repository: {
      respectGitIgnore: true,
      maxFileSizeBytes: 10 * 1024 * 1024,
      exclude: ['**/node_modules/**', '**/dist/**', '**/.git/**']
    },
    languages: {
      enabled: ['javascript', 'typescript']
    },
    frameworks: {
      enabled: ['express', 'nextjs']
    },
    stages: {
      runSymbolResolution: true,
      runFrameworkAdapters: true,
      runExecutionFlow: true,
      buildGraph: true,
      runKnowledgeIndexing: false
    },
    runtime: {
      concurrency: 4
    }
  };
}
