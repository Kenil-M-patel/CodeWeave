# AI Codebase Intelligence Platform — High-Level Design (HLD)

## 1. Purpose
Build a local-first code intelligence platform that analyzes a local JavaScript/TypeScript repository, derives structural and semantic facts, builds a navigable graph, and prepares knowledge artifacts for retrieval.

## 2. Initial goals and constraints
- Local repository input and local processing by default.
- JavaScript/TypeScript as the initial language scope.
- Engine is reusable by application interfaces; initial delivery is a local web application.
- Capability packages are independent of application/UI and Engine orchestration.
- Initial analysis is a full scan; incremental analysis and file watching are future work.
- Engine setup initializes the Engine's own components and configuration; it does not initialize or start the host application.

## 3. Overall analysis flow
The flow below is the planned end-to-end analysis order. Engine setup occurs before an analysis run; the orchestrator plans and coordinates execution; pipeline stages invoke capability packages and place outputs in shared analysis context.

```mermaid
flowchart TD
    APP[User / Application] --> API[Engine API]
    API --> SETUP[Engine Setup & Configuration]
    SETUP --> ORCH[Analysis Orchestrator]
    ORCH --> PIPE[Analysis Pipeline]
    PIPE --> SCAN[1. Repository Scanner]
    SCAN --> STATIC[2. Static Analysis]
    STATIC --> RESOLVE[3. Symbol Resolution]
    RESOLVE --> ADAPT[4. Framework Adapters]
    ADAPT --> FLOW[5. Execution Flow]
    FLOW --> GRAPH[6. Graph Engine]
    GRAPH --> INDEX[7. Knowledge Indexing]
    INDEX --> RESULT[Analysis Result]
    RESULT --> APP
```

## 4. Main architectural roles
| Layer | Responsibility |
|---|---|
| User/Application | Starts an analysis and consumes its result; owns application lifecycle |
| Engine API | Public entry point for creating/configuring an Engine instance and requesting analysis |
| Engine Setup & Configuration | Validates config and assembles Engine-owned internal components |
| Analysis Orchestrator | Determines the analysis plan and coordinates pipeline execution |
| Analysis Pipeline | Executes ordered stages and manages stage-to-stage context |
| Pipeline Stage | Calls a capability package and stores that stage's output in shared context |
| Capability packages | Perform domain work (scan, parse, resolve, semantics, flow, graph, indexing) |
| Analysis Result | Exposes the output artifacts/status of the completed run |

## 5. Capability package responsibilities
| Package | Responsibility | Boundary / non-responsibility |
|---|---|---|
| `contracts` | Shared types and interfaces | No orchestration or application logic |
| `repository-scanner` | Validate repository root, discover eligible files/workspaces, collect file metadata | Does not read source contents or parse AST |
| `static-analysis` | Read source files, parse AST, extract syntax-level facts and symbols | No pipeline orchestration or cross-file resolution |
| `symbol-resolution` | Resolve imports/exports and symbol/reference relationships | Does not scan the repository |
| `framework-adapters` | Add framework-specific facts | Does not own general parsing |
| `execution-flow` | Derive execution/call/route/job relationships | Does not coordinate the whole analysis |
| `graph-engine` | Build and query typed graph structures | Does not own source discovery |
| `knowledge-indexing` | Prepare chunks and index-ready knowledge records | Does not own user interface or application APIs |
| `retrieval` | Search/rank graph and index evidence (planned consumer capability) | Outside the initial pipeline diagram unless enabled/planned |
| `engine` | Public facade, setup, configuration, planning, stage orchestration, lifecycle | Does not implement capability algorithms |
| `apps/*` | API, web UI, CLI, future desktop/editor interfaces | Consumes Engine API |

## 6. Data and context ownership
Capability packages return their own typed outputs. Pipeline stages receive those outputs and are responsible for storing them in `AnalysisContext` (or equivalent pipeline state). Capability packages should not directly depend on Engine context. Later stages consume required outputs from the context.

## 7. Initial analysis lifecycle
1. Application creates/configures an Engine through the public Engine API.
2. Engine setup validates configuration and assembles internal components.
3. Application requests analysis with repository path/options.
4. Orchestrator derives the plan and runs the pipeline.
5. Pipeline stages invoke capability packages in the planned order and persist stage outputs into context.
6. Engine returns an analysis result to the caller.
7. Application remains responsible for its own startup/shutdown; Engine disposal only releases Engine-owned resources.

## 8. Dependency rules
- Capability packages must not depend on Engine.
- Engine composes capability packages and pipeline stages.
- Applications depend on the Engine's public API, not on internal stage implementations.
- Shared contracts may be imported by capability packages and Engine.
- Application/UI concerns must not leak into capability packages.

## 9. Initial runtime model
The first version is local and in-process: an application interface invokes the Engine directly. Separate worker processes, remote services, desktop packaging, editor integrations, and incremental analysis are future extensions.

## 10. Implementation sequence
1. LLD #0 — monorepo/package code structure and dependency boundaries.
2. LLD #1 — Engine setup, service/pipeline structure, orchestration, context, lifecycle.
3. LLD #2 — Repository Scanner.
4. LLD #3 — Static Analysis.
5. Symbol Resolution.
6. Framework Adapters and Execution Flow.
7. Graph Engine.
8. Knowledge Indexing and Retrieval.
9. Application API/UI integration.

## 11. Open design topics
- Parser and AST representation.
- Graph persistence and query strategy.
- Embedding model and vector-store choice.
- Incremental analysis/invalidation.
- Framework adapter interface.
- Persistence and retention.

## 12. Review note
This HLD is the architecture overview. Package internals, class/file structure, exact interfaces, and algorithms are defined in LLD #0, LLD #1, LLD #2, and subsequent component LLDs.
