# LLD #2 — Repository Scanner

**Status:** Scope and behavior approved; component structure drafted  
**Parent:** [System HLD](../../HLD/high-level-design.md)  
**Purpose:** Discover repository structure and eligible source files for downstream analysis. This component does not parse source code.

## 1. Responsibility and boundaries

The Repository Scanner receives a repository path, validates it, traverses the filesystem, applies exclusions, collects metadata for supported files, detects workspace/package boundaries, and returns a `ScanResult`.

It **does not** read file contents, parse ASTs, extract symbols, resolve imports, construct graphs, index code, or watch for changes.

## 2. Proposed package structure

```text
packages/
└── repository-scanner/
    ├── package.json
    ├── tsconfig.json
    ├── tsconfig.build.json
    ├── src/
    │   ├── index.ts                    # Public exports
    │   ├── repository-scanner.ts         # Main facade/coordinator
    │   ├── config/
    │   │   ├── scanner-config.ts         # Config contract
    │   │   └── default-config.ts          # Defaults
    │   ├── validation/
    │   │   └── repository-validator.ts    # Validate root path
    │   ├── discovery/
    │   │   └── file-discovery.ts          # Iterative DFS traversal
    │   ├── filtering/
    │   │   └── ignore-filter.ts            # Exclusion/ignore decisions
    │   ├── workspaces/
    │   │   └── workspace-detector.ts       # Workspace/package detection
    │   ├── metadata/
    │   │   └── metadata-collector.ts        # File metadata collection
    │   └── types/
    │       ├── repository.types.ts          # RepositoryInfo
    │       ├── source-file.types.ts         # SourceFile
    │       ├── workspace.types.ts           # WorkspaceInfo
    │       ├── scan-result.types.ts         # ScanResult and statistics
    │       └── scanner.types.ts             # Shared internal contracts
    └── tests/
        ├── unit/
        │   ├── repository-validator.test.ts
        │   ├── file-discovery.test.ts
        │   ├── ignore-filter.test.ts
        │   ├── workspace-detector.test.ts
        │   └── metadata-collector.test.ts
        ├── integration/
        │   └── repository-scanner.test.ts
        └── fixtures/
            ├── basic-repository/
            ├── ignored-directories/
            └── workspace-repository/
```

This is a proposed structure for the scanner package. It does not mean every file must be created empty in advance; create the files as implementation reaches each component.

## 3. Components and file responsibilities

### `src/index.ts`
- Exports the supported public API: `RepositoryScanner`, public config/result types.
- Does not contain scanning logic.

### `src/repository-scanner.ts`
**Class:** `RepositoryScanner`

Coordinates the scan. Proposed public method:

- `scan(repositoryPath, config?) -> Promise<ScanResult>`

Responsibilities:
1. Resolve effective configuration (defaults plus caller options).
2. Validate the requested root path.
3. Run discovery with exclusion configuration.
4. Collect metadata for discovered eligible files.
5. Detect workspaces/package boundaries.
6. Assemble repository metadata and scan statistics.
7. Return `ScanResult`.

It coordinates components rather than implementing traversal or filtering algorithms itself.

### `src/config/scanner-config.ts`
Defines `ScannerConfig`, the caller-configurable options. Candidate options include allowed extensions, exclusion patterns, whether Git ignore rules are honored, symlink policy, and workspace detection. Options will be finalized with the contract review; do not assume these names are final.

### `src/config/default-config.ts`
Provides a fresh default configuration and merges no caller-specific state. Keep defaults separate from validation.

### `src/validation/repository-validator.ts`
**Class:** `RepositoryValidator`

- Accepts a path.
- Verifies it exists and is a directory.
- Normalizes/returns the canonical root path as appropriate.
- Produces clear errors for invalid paths and inaccessible roots.
- Does not walk files.

### `src/discovery/file-discovery.ts`
**Class:** `FileDiscovery`

- Starts at the validated root.
- Uses iterative depth-first search (DFS) with a stack.
- Reads directory entries, distinguishing files, directories, and links.
- Checks directory exclusions before descending.
- Collects candidate paths; it does not parse file contents.
- Handles individual directory errors as diagnostics where safe; invalid root is a scan-level error.
- Does not follow symlinks in the initial version.

### `src/filtering/ignore-filter.ts`
**Class:** `IgnoreFilter`

- Evaluates configured exclusions and supported ignore sources (to be confirmed in config-contract review).
- Excludes paths/directories according to rules.
- Directory exclusion must be applied before traversing into the directory.
- Avoids duplicating traversal responsibility; it provides decisions to discovery.

### `src/workspaces/workspace-detector.ts`
**Class:** `WorkspaceDetector`

- Examines repository-level configuration files and package metadata relevant to workspace detection.
- Identifies workspace/package roots and associated configuration/package-file paths.
- Reports workspace information without analyzing code.
- Supports repositories without workspaces; that is a normal result, not an error.

### `src/metadata/metadata-collector.ts`
**Class:** `MetadataCollector`

- Takes a discovered file path and repository root.
- Collects filesystem metadata such as normalized absolute path, repository-relative path, extension, and size.
- Does not open/read file content.
- Produces a `SourceFile` record or a diagnostic if metadata cannot be collected.

## 4. Data contracts (draft)

These are the agreed conceptual records; field names and optionality are subject to the final contract review.

```ts
interface RepositoryInfo {
  rootPath: string;
  name: string;
  isMonorepo: boolean;
  packageManager?: string;
}

interface SourceFile {
  absolutePath: string;
  relativePath: string;
  extension: string;
  size: number;
}

interface WorkspaceInfo {
  path: string;
  packagePath: string;
}

interface ScanResult {
  repository: RepositoryInfo;
  files: SourceFile[];
  workspaces: WorkspaceInfo[];
  statistics: ScanStatistics;
}
```

`ScanStatistics` is expected to track counts such as discovered, included, and excluded files. Exact fields and counting semantics are to be decided during contract review. A `ScannerConfig` is also supplied optionally to `scan()`.

## 5. Scan sequence

```mermaid
flowchart TD
    A[scan repository path] --> B[Resolve config]
    B --> C[Validate root directory]
    C --> D[Initialize DFS stack]
    D --> E[Read current directory entries]
    E --> F{Entry type}
    F -->|Directory| G{Excluded?}
    G -->|Yes| H[Record exclusion / skip subtree]
    G -->|No| I[Push directory onto stack]
    F -->|File| J{Eligible extension and not excluded?}
    J -->|Yes| K[Collect metadata]
    J -->|No| L[Skip / count]
    I --> D
    H --> D
    K --> D
    L --> D
    D --> M[Detect workspaces]
    M --> N[Assemble RepositoryInfo and statistics]
    N --> O[Return ScanResult]
```

## 6. Discovery algorithm decision

- **Traversal:** iterative DFS (depth-first search).
- **Data structure:** explicit stack of directory paths.
- **Source:** filesystem, not Git index.
- **Directory exclusions:** evaluate before pushing/traversing excluded directories.
- **Symlinks:** do not follow in initial version.
- **Realtime watching:** excluded; scan is a one-time snapshot operation.
- **Git-based discovery:** deferred; scanner must also work without a Git repository.
- **File contents:** not read by this package.

DFS is a straightforward traversal strategy, not a special performance optimization. Iterative DFS avoids relying on call-stack depth and gives us a clear place to add cancellation and progress later.

## 7. Error and diagnostics behavior

- Invalid or inaccessible root: fail the scan with a clear error.
- Individual inaccessible subdirectory/file metadata failure: record a diagnostic and continue when safe.
- Unsupported extension: omit from `files`; count/report it according to statistics policy.
- Workspace detection absent or unsuccessful: return an empty workspace list or diagnostics; it should not invalidate file discovery.
- Cancellation/progress: not required in the first scanner implementation, but the design should not block adding these through Engine later.

Exact diagnostic and statistics types are pending contract review.

## 8. Tests

### Unit tests
- Validator accepts a valid directory and rejects missing paths/files.
- DFS discovers nested entries and terminates.
- Exclusion rules prevent traversal into excluded folders.
- Unsupported extensions are not included in the source-file result.
- Symlinks are not traversed.
- Metadata includes normalized absolute and relative paths, extension, and size.
- Workspace detector handles workspace and non-workspace fixture repositories.

### Integration tests
- Scan a small fixture repository and verify the complete `ScanResult`.
- Verify ignored folders are not included and excluded subtrees are not traversed.
- Verify a non-Git fixture is supported.
- Verify errors/diagnostics from a problematic entry do not incorrectly fail the entire scan.

## 9. Implementation order (when coding begins)

1. Define and finalize shared types/config.
2. Implement and test `RepositoryValidator`.
3. Implement iterative DFS in `FileDiscovery`.
4. Implement ignore/exclusion decisions and test pruning.
5. Implement `MetadataCollector`.
6. Implement `WorkspaceDetector`.
7. Wire components through `RepositoryScanner.scan()`.
8. Add integration tests and confirm `ScanResult` behavior.

No implementation is being started as part of this LLD review.

## 10. Scope explicitly excluded

- AST parsing and symbol extraction (Static Analysis LLD)
- Import/export or symbol resolution
- Framework-specific interpretation
- Execution-flow analysis
- Graph building
- Embeddings, indexing, or retrieval
- File watching/incremental scanning
- Git-based file enumeration
- Reading source contents

## 11. Review status / next LLD

- [x] Scanner responsibility and boundary approved
- [x] Input/output and behavior approved
- [x] Iterative DFS selected
- [x] Proposed package file structure documented
- [x] LLD #2 drafted
- [ ] Contract fields and counting semantics reviewed/finalized
- [ ] LLD #2 final approval

Next component LLD: **Static Analysis / AST Parsing and Symbol Extraction**. The scanner will hand it discovered file records; Static Analysis will be responsible for opening files and understanding their contents.
