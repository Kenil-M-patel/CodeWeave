export interface EngineConfig {
  repository?: {
    include?: string[];
    exclude?: string[];
    respectGitIgnore?: boolean;
    maxFileSizeBytes?: number;
  };
  languages?: {
    enabled?: string[];
  };
  frameworks?: {
    enabled?: string[];
  };
  stages?: {
    runSymbolResolution?: boolean;
    runFrameworkAdapters?: boolean;
    runExecutionFlow?: boolean;
    buildGraph?: boolean;
    runKnowledgeIndexing?: boolean;
  };
  runtime?: {
    concurrency?: number;
  };
}
