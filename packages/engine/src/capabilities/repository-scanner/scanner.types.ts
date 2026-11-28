export interface SourceFileMetadata {
  absolutePath: string;
  relativePath: string;
  extension: string;
  sizeBytes: number;
}

export interface WorkspaceInfo {
  path: string;
  packagePath: string;
  name?: string;
}

export interface RepositoryInfo {
  rootPath: string;
  name: string;
  isMonorepo: boolean;
  packageManager?: string;
}

export interface ScanStatistics {
  totalFiles: number;
  eligibleFiles: number;
  ignoredFiles: number;
  durationMs: number;
}

export interface ScanResult {
  repository: RepositoryInfo;
  files: SourceFileMetadata[];
  workspaces: WorkspaceInfo[];
  statistics: ScanStatistics;
}

export interface ScannerConfig {
  respectGitIgnore?: boolean;
  exclude?: string[];
  include?: string[];
  maxFileSizeBytes?: number;
}
