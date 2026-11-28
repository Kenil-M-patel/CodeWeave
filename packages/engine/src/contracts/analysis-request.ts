export interface AnalysisOptions {
  repositoryPath: string;
  respectGitIgnore?: boolean;
  includePatterns?: string[];
  excludePatterns?: string[];
  maxFileSizeBytes?: number;
  languages?: string[];
  frameworks?: string[];
  enableIndexing?: boolean;
  signal?: AbortSignal;
}
