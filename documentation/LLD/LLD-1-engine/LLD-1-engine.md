# LLD #1 — Engine Setup, Service Pipeline & Orchestration

> Second low-level design following LLD #0 (code structure). This document details the Engine facade, composition root, orchestration, pipeline, context, lifecycle, progress/events, cancellation, and errors. It is implementation-oriented.

> **Purpose:** This document is a code-writing blueprint for the `packages/engine` package and how it orchestrates the capability packages in the monorepo. Read the file descriptions, class responsibilities, and function logic before implementing. The design is intentionally staged: implement only the foundation and first vertical slice initially.
>
> **Status:** Proposed architecture, not implemented code. Names and boundaries can evolve as implementation reveals real needs.

---

## 1. Architectural goals

The Engine package is the **coordination layer**. It should:

- Provide a small, stable public API to applications (API, CLI, web/desktop integration).
- Accept configuration and analysis requests.
- Instantiate or receive capability packages.
- Coordinate analysis stages in a deterministic order.
- Pass shared state through an analysis context.
- Report progress and stage events.
- Handle cancellation, errors, and lifecycle/disposal.
- Return a typed result.

The Engine **does not** own the implementation of repository scanning, parsing, symbol extraction, resolution, graph algorithms, indexing, or retrieval. Those belong to capability packages.

### Core principle

> Capability packages do the work. The Engine coordinates the work.

### Engine setup boundary

Engine setup is initialization of the Engine subsystem itself: merge/validate configuration, assemble capability instances and stage implementations, then construct the Pipeline and Orchestrator. It does **not** initialize, start, or manage the host application (such as Express, the web UI, or a CLI process). The application chooses when to create/use/dispose the Engine.

---

## 2. Monorepo-level architecture

```mermaid
flowchart TD
    CONSUMER["Consumer Applications<br/>API / CLI / Web / Desktop"] --> PUBLIC["Engine Public API"]
    PUBLIC --> ENGINE["Engine Instance"]
    ENGINE --> ORCH["Analysis Orchestrator"]
    ORCH --> PIPE["Analysis Pipeline"]

    PIPE --> SCAN["Repository Scanner"]
    PIPE --> ANALYZE["Static Analysis"]
    PIPE --> RESOLVE["Symbol Resolution"]
    PIPE --> ADAPTERS["Framework Adapters"]
    PIPE --> FLOW["Execution Flow"]
    PIPE --> GRAPH["Graph Engine"]
    PIPE --> INDEX["Knowledge Indexing"]
    PIPE --> RETRIEVE["Retrieval"]

    SCAN --> CONTEXT["Analysis Context / Intermediate Results"]
    ANALYZE --> CONTEXT
    RESOLVE --> CONTEXT
    ADAPTERS --> CONTEXT
    FLOW --> CONTEXT
    GRAPH --> CONTEXT
    INDEX --> CONTEXT
    RETRIEVE --> CONTEXT

    CONTEXT --> RESULT["Analysis Result"]
    RESULT --> CONSUMER
```

### Package responsibilities

| Package | Owns | Does not own |
|---|---|---|
| `engine` | Public API, configuration, lifecycle, orchestration, pipeline coordination | Parsing internals, graph algorithms, embedding implementation |
| `contracts` | Shared interfaces, common domain models, stage inputs/outputs | Runtime orchestration |
| `repository-scanner` | Repository discovery, file selection, workspace detection, file metadata (no source-content reading) | AST parsing or graph construction |
| `static-analysis` | Parsing, AST-based extraction, syntax-level facts | Cross-package orchestration |
| `symbol-resolution` | Resolve symbol/import/reference identities across files/packages | Repository scanning |
| `framework-adapters` | Framework-specific semantic recognition | Generic parser implementation |
| `execution-flow` | Call/control-flow-related analysis | General orchestration |
| `graph-engine` | Graph model, builder, queries, algorithms | Repository file I/O |
| `knowledge-indexing` | Chunking, metadata preparation, index records | Application UI or API endpoints |
| `retrieval` | Search strategies, ranking, retrieval orchestration | Parsing source files |

---

## 3. Proposed package tree

This is the **target shape**. Do not create every file on Day 1. Create files when the first implementation needs them.

```text
packages/
├── contracts/
│   └── src/
│       ├── index.ts
│       ├── analysis/
│       │   ├── analysis-request.ts
│       │   ├── analysis-result.ts
│       │   └── analysis-status.ts
│       ├── repository/
│       │   ├── repository.types.ts
│       │   └── source-file.types.ts
│       ├── symbols/
│       │   ├── symbol.types.ts
│       │   └── relationship.types.ts
│       ├── graph/
│       │   └── graph.types.ts
│       └── events/
│           └── engine-event.types.ts
│
├── repository-scanner/
├── static-analysis/
├── symbol-resolution/
├── framework-adapters/
├── execution-flow/
├── graph-engine/
├── knowledge-indexing/
├── retrieval/
│
└── engine/
    ├── package.json
    ├── tsconfig.json
    ├── tsconfig.build.json
    ├── src/
    │   ├── index.ts
    │   ├── engine.ts
    │   ├── engine-factory.ts
    │   ├── configuration/
    │   │   ├── engine-config.ts
    │   │   ├── default-config.ts
    │   │   └── config-validator.ts
    │   ├── orchestration/
    │   │   ├── analysis-orchestrator.ts
    │   │   ├── component-registry.ts
    │   │   └── analysis-plan.ts
    │   ├── pipeline/
    │   │   ├── analysis-pipeline.ts
    │   │   ├── pipeline-context.ts
    │   │   ├── pipeline-stage.ts
    │   │   ├── stage-runner.ts
    │   │   └── stages/
    │   │       ├── repository-scan.stage.ts
    │   │       ├── source-analysis.stage.ts
    │   │       ├── symbol-resolution.stage.ts
    │   │       ├── framework-analysis.stage.ts
    │   │       ├── execution-flow.stage.ts
    │   │       ├── graph-build.stage.ts
    │   │       └── indexing.stage.ts
    │   ├── lifecycle/
    │   │   ├── engine-lifecycle.ts
    │   │   └── resource-disposer.ts
    │   ├── progress/
    │   │   ├── progress-reporter.ts
    │   │   └── progress.types.ts
    │   ├── cancellation/
    │   │   └── cancellation.ts
    │   ├── errors/
    │   │   ├── engine-error.ts
    │   │   └── pipeline-error.ts
    │   └── internal/
    │       └── (private implementation helpers only)
    └── tests/
        ├── unit/
        ├── integration/
        └── fixtures/
```

### Naming conventions

- `*.stage.ts`: a pipeline stage implementation.
- `*.types.ts`: type-only declarations.
- `*.errors.ts` or `*-error.ts`: error types.
- `index.ts`: public exports for a package or deliberately public submodule.
- Avoid barrel `index.ts` files inside every internal folder until they improve readability. The root public entry point should be explicit.

---

## 4. Engine package: complete responsibility map

### `src/index.ts` — public entry point

**Responsibility:** Expose only the supported consumer API.

Likely exports:
- `createEngine`
- `Engine` type/interface
- `EngineConfig`
- `AnalysisOptions`
- `AnalysisResult`
- Public event/progress types, if they become part of the supported API

**Logic:** No orchestration logic. This file only re-exports selected symbols. Internal classes must not automatically become public just because they exist.

---

### `src/engine.ts` — Engine facade

**Class:** `Engine`

**Responsibility:** A consumer-facing facade over internal orchestration.

Proposed methods:

#### `analyze(options: AnalysisOptions): Promise<AnalysisResult>`
1. Check the engine is not disposed.
2. Validate request-level options.
3. Create a cancellation scope for this analysis (if requested/supported).
4. Delegate to `AnalysisOrchestrator.run()`.
5. Return the result.
6. Normalize or propagate errors into public Engine errors.

#### `dispose(): Promise<void>`
1. Mark engine as disposing/disposed.
2. Prevent new analyses from starting.
3. Dispose owned components/resources in safe order.
4. Make disposal idempotent (calling it twice should not fail).

**Do not:** scan files, parse ASTs, resolve symbols, or build graphs directly in this class.

---

### `src/engine-factory.ts` — composition root

**Function:** `createEngine(config?: EngineConfig): Engine`

This is the **composition root**—the place where concrete subsystem implementations are assembled.

Logic:
1. Merge user configuration with defaults.
2. Validate configuration.
3. Create or accept injected package instances.
4. Create the `ComponentRegistry`.
5. Create pipeline stages using those components.
6. Construct `AnalysisPipeline`.
7. Construct `AnalysisOrchestrator`.
8. Construct `Engine`.
9. Return the Engine facade.

Why this file exists: it keeps dependency construction out of the Engine class and makes tests able to inject fakes/mocks.

**Important:** Avoid making every package a global singleton. Engine instances should own their configured components unless we explicitly design shared resources.

---

## 5. Configuration files

### `configuration/engine-config.ts`

**Types:** `EngineConfig`, `AnalysisOptions`, `EngineRuntimeOptions`

Potential configuration groups:

```ts
interface EngineConfig {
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
  analysis?: {
    runSymbolResolution?: boolean;
    runExecutionFlow?: boolean;
    buildGraph?: boolean;
    runIndexing?: boolean;
  };
  runtime?: {
    concurrency?: number;
    memoryLimitMb?: number;
  };
}
```

These fields are examples for discussion, not final configuration commitments.

### `configuration/default-config.ts`

**Function:** `getDefaultConfig()`

Logic:
- Return a fresh default object, not a mutable shared object.
- Define safe defaults.
- Keep defaults separate from validation so they can be tested independently.

### `configuration/config-validator.ts`

**Function:** `validateEngineConfig(config)`

Logic:
- Validate types and supported values.
- Check numeric values are within sensible bounds.
- Reject conflicting options.
- Produce a clear configuration error with field path and reason.
- Do not silently mutate user input.

---

## 6. Orchestration subsystem

### `orchestration/analysis-orchestrator.ts`

**Class:** `AnalysisOrchestrator`

**Responsibility:** Turn one analysis request into a coordinated pipeline run.

Constructor dependencies:
- `AnalysisPipeline`
- `ProgressReporter`
- Optional cancellation/resource helpers

#### `run(options: AnalysisOptions): Promise<AnalysisResult>`

Suggested logic:
1. Create an `AnalysisContext` for this run.
2. Record run ID, start time, request, configuration, and initial status.
3. Emit `analysis-started`.
4. Ask `AnalysisPlan` which stages are enabled and applicable.
5. Run the pipeline with the context and plan.
6. Validate that required result sections exist.
7. Construct `AnalysisResult` from context outputs.
8. Record completion status and duration.
9. Emit `analysis-completed`.
10. On failure: record failed stage, emit failure, wrap only when useful, and preserve the original cause.
11. On cancellation: mark cancelled and return/throw according to the eventual public contract.

**Should not:** contain the actual algorithm for any stage.

### `orchestration/analysis-plan.ts`

**Class or function:** `AnalysisPlan` / `createAnalysisPlan()`

Responsibility:
- Decide which stages should run based on configuration, request options, repository characteristics, and dependencies.
- Produce an ordered list of stages.

Logic:
- Always include repository discovery/scan when a fresh analysis requires it.
- Include source analysis for supported files.
- Include resolution only if enabled and prerequisites exist.
- Include framework analysis only when applicable frameworks are enabled/detected.
- Include execution-flow analysis only when its prerequisites are available.
- Include graph construction when requested.
- Include indexing when configured.
- Ensure stage dependencies are satisfied; never schedule a stage whose prerequisites are absent.

**Important distinction:** The plan chooses applicable work. The pipeline executes the plan.

### `orchestration/component-registry.ts`

**Class:** `ComponentRegistry`

Responsibility:
- Hold the subsystem instances available to the engine.
- Provide typed access to components required by stages.
- Keep component wiring centralized.

Possible methods:
- `getScanner()`
- `getAnalyzer()`
- `getResolver()`
- `getFrameworkAdapterRegistry()`
- `getExecutionFlowAnalyzer()`
- `getGraphBuilder()`
- `getIndexer()`

If a component is optional, access should clearly indicate it may be unavailable. Do not create a generic service locator that hides dependencies from every class; stage constructors should receive the components they actually need.

---

## 7. Pipeline subsystem

### `pipeline/pipeline-stage.ts`

**Interface:** `PipelineStage`

Concept:

```ts
interface PipelineStage {
  readonly id: string;
  readonly name: string;
  readonly dependencies?: string[];

  execute(context: AnalysisContext): Promise<void>;
}
```

Each stage:
- Owns one processing responsibility.
- Reads the context fields it requires.
- Calls its capability package.
- Writes its output to the context.
- Reports progress through an injected reporter if needed.
- Throws a typed error when it cannot complete.

Stages should not know about the UI, API routes, or desktop application.

### `pipeline/analysis-pipeline.ts`

**Class:** `AnalysisPipeline`

Responsibility:
- Accept a stage list/plan.
- Execute stages in the planned order.
- Check cancellation between stages.
- Record stage start/end, duration, and status.
- Stop on fatal failure.
- Allow explicitly configured optional stages to be skipped only if skip behavior is defined.
- Return the completed context/result.

### `pipeline/stage-runner.ts`

**Class:** `StageRunner`

Responsibility:
- Execute an individual stage consistently.

Logic:
1. Check cancellation.
2. Mark stage running.
3. Emit stage-started.
4. Start timing.
5. Execute stage.
6. Mark completed and store duration.
7. Emit stage-completed.
8. If failure: mark failed, capture safe error metadata, emit stage-failed, and rethrow a stage-aware error.

This avoids duplicating timing/error/progress behavior in every stage.

### `pipeline/pipeline-context.ts`

**Class or interface:** `AnalysisContext`

Responsibility: Hold **run-specific** data shared between stages. It should not hold global mutable engine state.

Possible contents:

```ts
interface AnalysisContext {
  runId: string;
  request: AnalysisOptions;
  config: ResolvedEngineConfig;
  startedAt: Date;

  repository?: RepositoryInfo;
  sourceFiles?: SourceFile[];
  parsedFiles?: ParsedFile[];
  symbols?: SymbolRecord[];
  relationships?: RelationshipRecord[];
  resolvedSymbols?: ResolvedSymbolRecord[];
  frameworkFacts?: FrameworkFact[];
  executionFlow?: ExecutionFlowResult;
  graph?: CodeGraph;
  index?: KnowledgeIndex;

  stageStates: StageState[];
  warnings: AnalysisWarning[];
}
```

Rules:
- Context belongs to one analysis run.
- Keep large objects by reference; avoid unnecessary copies.
- Do not let unrelated stages mutate each other's outputs.
- Prefer a stage to write a well-defined output property.
- If incremental or parallel analysis arrives later, context ownership and immutability boundaries must be revisited.

---

## 8. Stage files: class and function logic

These are the stage wrappers. Their algorithmic work belongs in capability packages.

### `stages/repository-scan.stage.ts`

**Class:** `RepositoryScanStage`

Dependencies: `RepositoryScanner`

`execute(context)`:
1. Read repository path from request.
2. Call scanner with scan configuration and cancellation signal.
3. Store repository metadata and discovered source-file records.
4. Add scan warnings (ignored files, unreadable files, limits).
5. Fail if repository path is invalid or scanning cannot proceed.

### `stages/source-analysis.stage.ts`

**Class:** `SourceAnalysisStage`

Dependencies: `StaticAnalyzer`

`execute(context)`:
1. Require repository scan output.
2. Pass eligible source files to analyzer.
3. Parse files and extract language-level facts (through the static-analysis package).
4. Store parsed-file records, symbols, and direct relationships.
5. Record unsupported-language/file warnings.
6. Respect partial-file failures if analyzer supports them.

### `stages/symbol-resolution.stage.ts`

**Class:** `SymbolResolutionStage`

Dependencies: `SymbolResolver`

`execute(context)`:
1. Require symbols and relationships from source analysis.
2. Build resolution input from repository/module configuration.
3. Resolve import/export/reference targets.
4. Store resolved identities and resolution diagnostics.
5. Keep unresolved references in output with reasons; don't discard them silently.

### `stages/framework-analysis.stage.ts`

**Class:** `FrameworkAnalysisStage`

Dependencies: `FrameworkAdapterRegistry`

`execute(context)`:
1. Determine applicable adapters from enabled frameworks and detected facts.
2. Pass parsed structures and symbols to adapters.
3. Collect framework-specific facts (routes, handlers, component relationships, jobs, etc.).
4. Store facts and adapter diagnostics.
5. Do not make the generic parser framework-aware.

### `stages/execution-flow.stage.ts`

**Class:** `ExecutionFlowStage`

Dependencies: `ExecutionFlowAnalyzer`

`execute(context)`:
1. Require the relevant symbol/relationship/resolution outputs.
2. Construct flow-analysis input.
3. Analyze entry points and supported call/control relationships.
4. Store flow results.
5. Mark unsupported or uncertain paths explicitly.

### `stages/graph-build.stage.ts`

**Class:** `GraphBuildStage`

Dependencies: `GraphBuilder`

`execute(context)`:
1. Convert available repository, symbol, relationship, framework, and flow facts into graph input.
2. Build graph nodes and edges.
3. Validate graph invariants (identity uniqueness, valid endpoints, allowed relationship types).
4. Store graph.
5. Record graph diagnostics.

### `stages/indexing.stage.ts`

**Class:** `IndexingStage`

Dependencies: `KnowledgeIndexer`

`execute(context)`:
1. Require configured indexing and source/graph data.
2. Build indexable documents/chunks from supported records.
3. Add stable metadata (file path, symbol identity, language, graph references).
4. Call the indexing package.
5. Store index result or indexing status.
6. Indexing failure should be fatal or non-fatal according to explicit config, not accidental behavior.

---

## 9. Progress, events, and cancellation

### `progress/progress-reporter.ts`

**Class:** `ProgressReporter`

Methods:
- `report(event)` — publish a progress/event record to configured listeners.
- `subscribe(listener)` — register a listener and return an unsubscribe function.
- `unsubscribe(listener)` — remove a listener if the API uses explicit unsubscribe.
- `clear()` — remove listeners during disposal.

Rules:
- Listener failures should not crash analysis unless we deliberately define that behavior.
- Avoid coupling to a particular event library.
- Events should include run ID, stage ID (when relevant), timestamp, and status.

### `progress/progress.types.ts`

Define public/internal event shapes such as:
- analysis started
- stage started
- stage progress
- stage completed
- stage skipped
- stage failed
- analysis completed
- analysis failed
- analysis cancelled

Keep event payloads small; don't emit entire ASTs or graphs.

### `cancellation/cancellation.ts`

Responsibility:
- Provide a consistent cancellation abstraction (likely based on `AbortSignal`).
- Check cancellation before a stage and pass the signal to components that support it.
- Ensure cancellation is distinguishable from a normal failure.

Potential helpers:
- `throwIfCancelled(signal)`
- `isCancellationError(error)`

Use standard platform cancellation primitives where possible rather than inventing a new system.

---

## 10. Lifecycle and disposal

### `lifecycle/engine-lifecycle.ts`

**Class:** `EngineLifecycle`

Responsibility:
- Track engine state: `created`, `ready`, `disposing`, `disposed`.
- Prevent invalid operations.
- Make disposal idempotent.
- Define ownership of resources.

### `lifecycle/resource-disposer.ts`

**Class:** `ResourceDisposer`

Responsibility:
- Register resources with disposal methods.
- Dispose in reverse creation order when dependencies require it.
- Continue cleanup if one resource fails, then report aggregate cleanup errors.

Do not add lifecycle abstractions before there are actual long-lived resources to manage. For the first slice, `Engine.dispose()` may be much simpler.

---

## 11. Errors

### `errors/engine-error.ts`

**Class:** `EngineError`

Fields:
- stable error code
- message
- optional details
- original cause

### `errors/pipeline-error.ts`

**Class:** `PipelineError`

Fields:
- failed stage ID
- run ID
- cause
- stage metadata

The goal is to provide useful diagnostics without exposing internal stack traces or sensitive filesystem data through public application layers by default.

---

## 12. End-to-end flow: one `analyze()` call

```mermaid
sequenceDiagram
    participant App as Consumer App
    participant E as Engine
    participant O as Orchestrator
    participant P as Pipeline
    participant S as Scanner
    participant A as Static Analyzer
    participant R as Resolver
    participant F as Framework Adapters
    participant X as Execution Flow
    participant G as Graph Engine
    participant I as Indexer

    App->>E: analyze(request)
    E->>E: Validate state and request
    E->>O: run(request)
    O->>O: Create AnalysisContext + Plan
    O->>P: execute(context, plan)

    P->>S: Scan repository
    S-->>P: Repository + files
    P->>A: Analyze files
    A-->>P: Parsed facts + symbols + relationships
    P->>R: Resolve references
    R-->>P: Resolved symbols + diagnostics
    P->>F: Analyze framework patterns
    F-->>P: Framework facts
    P->>X: Analyze execution flow
    X-->>P: Flow facts
    P->>G: Build graph
    G-->>P: Code graph
    P->>I: Index knowledge
    I-->>P: Index result

    P-->>O: Completed context
    O-->>E: AnalysisResult
    E-->>App: Result
```

This sequence is the default conceptual flow. The actual plan may skip stages when disabled, unsupported, or not applicable.

---

## 13. Dependency direction

Use a dependency direction that prevents circular package dependencies.

```mermaid
flowchart BT
    CONTRACTS["contracts"]
    SCANNER["repository-scanner"]
    ANALYSIS["static-analysis"]
    RESOLUTION["symbol-resolution"]
    ADAPTERS["framework-adapters"]
    FLOW["execution-flow"]
    GRAPH["graph-engine"]
    INDEXING["knowledge-indexing"]
    RETRIEVAL["retrieval"]
    ENGINE["engine"]
    APPS["applications"]

    CONTRACTS --> SCANNER
    CONTRACTS --> ANALYSIS
    CONTRACTS --> RESOLUTION
    CONTRACTS --> ADAPTERS
    CONTRACTS --> FLOW
    CONTRACTS --> GRAPH
    CONTRACTS --> INDEXING
    CONTRACTS --> RETRIEVAL

    SCANNER --> ENGINE
    ANALYSIS --> ENGINE
    RESOLUTION --> ENGINE
    ADAPTERS --> ENGINE
    FLOW --> ENGINE
    GRAPH --> ENGINE
    INDEXING --> ENGINE
    RETRIEVAL --> ENGINE

    ENGINE --> APPS
```

**Interpretation:** Capability packages depend on shared contracts. The Engine depends on capability packages and composes them. Applications depend on the Engine's public API. Capability packages should not depend on the Engine.

If this graph becomes too restrictive, revisit the contracts and boundaries instead of introducing circular dependencies.

---

## 14. Public API shape (illustrative)

```ts
// Consumer usage — target concept, not implementation yet

import { createEngine } from "@code-intelligence/engine";

const engine = createEngine({
  languages: ["typescript"],
  frameworks: ["express", "react"],
});

const result = await engine.analyze({
  repositoryPath: "./repository-to-analyze",
});

console.log(result.graph);

await engine.dispose();
```

The public API should remain intentionally small. Consumers should not need to know about pipeline stages or internal context.

---

## 15. Implementation roadmap: build only what is needed

### Phase 0 — Package foundation

Create:
- `package.json`
- TypeScript configs
- `src/index.ts`
- `src/engine.ts`
- `src/engine-factory.ts`
- Minimal unit-test setup

Goal: package builds and exposes a tiny API.

### Phase 1 — Engine lifecycle + config

Implement:
- Config defaults
- Validation
- Engine state
- `createEngine()`
- `dispose()`

Goal: create an engine, inspect its state if public, and dispose it; no repository analysis yet.

### Phase 2 — Orchestrator skeleton

Create:
- `AnalysisOrchestrator`
- Minimal `AnalysisContext`
- An empty/placeholder pipeline
- Progress event basics

Goal: one analysis request creates a run context and moves through a test pipeline.

### Phase 3 — First vertical slice: scanner

Connect only:
- `repository-scanner`
- `RepositoryScanStage`
- Pipeline
- Orchestrator
- Engine API

Goal: `engine.analyze()` scans a repository and returns discovered-file metadata. This is the first complete end-to-end capability.

### Phase 4 — Static analysis

Add:
- Static-analysis package
- Parsing/source-analysis stage
- Parsed files, symbols, and basic relationships

### Phase 5 — Resolution + graph

Add:
- Symbol-resolution package
- Graph-engine package
- Resolution and graph stages

### Phase 6 — Framework and execution-flow analysis

Add these when the underlying data/contracts are ready.

### Phase 7 — Knowledge indexing and retrieval

Add indexing first; then retrieval capabilities, with their own configuration and failure policy.

---

## 16. Testing blueprint

### Unit tests

Test each file/class in isolation:
- Config merge and validation
- Engine state transitions
- Orchestrator plan selection
- Pipeline stage order
- StageRunner status/timing/error behavior
- Context initialization
- Progress listeners
- Cancellation handling

### Integration tests

Test the wiring:
- `createEngine()` constructs the expected components
- A mocked scanner stage runs through the engine
- A real small fixture repository is scanned
- Stage failure identifies the correct stage
- Cancellation stops the pipeline
- Disposal prevents new analyses

### Fixture repository

Keep a small deterministic fixture, for example:

```text
tests/fixtures/sample-repository/
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts
    ├── user-service.ts
    └── user-repository.ts
```

Use fixtures to test the flow without analyzing the user's actual repository.

---

## 17. Decisions to keep open

Do **not** decide these prematurely:

- Whether pipeline stages are classes or functions.
- Whether all capability packages are separate packages from day one.
- Whether stages execute sequentially or some execute concurrently.
- Whether `AnalysisContext` is mutable, immutable, or uses explicit output objects.
- Whether the graph is built once or incrementally.
- How caching and incremental analysis work.
- Whether indexing is a mandatory stage or an optional extension.
- Whether framework adapters use a registry, plugin interface, or static composition.
- Whether the engine exposes events publicly or only through an application adapter.

These decisions should be made when a concrete use case requires them and we can evaluate the trade-offs.

---

## 18. First coding session checklist

The first implementation session should **not** implement the whole architecture.

- [ ] Create `packages/engine`.
- [ ] Configure TypeScript and package scripts.
- [ ] Add `src/index.ts`.
- [ ] Define the minimal public `Engine` interface.
- [ ] Implement `createEngine()`.
- [ ] Implement a minimal `Engine` facade.
- [ ] Add tests for creation and disposal.
- [ ] Verify that another workspace package can import the public API.

Then stop. Review the package structure before adding orchestration or analysis logic.

---

## 19. Summary

The Engine package is a **facade + composition root + orchestration + pipeline coordination** package.

- **Facade:** gives consumers a simple API.
- **Composition root:** creates and wires concrete subsystem implementations.
- **Orchestrator:** coordinates a single analysis run.
- **Pipeline:** executes the planned stages in order.
- **Context:** stores run-specific intermediate data.
- **Stages:** call capability packages and store outputs.
- **Capability packages:** perform the actual scanning, parsing, resolution, graph, flow, indexing, and retrieval work.

The architecture should grow through working vertical slices, not by creating a large empty folder tree upfront.
