# @repo/engine — Unified AI Codebase Intelligence Engine

A unified engine package hosting all analysis capabilities (scanner, static analysis, symbol resolution, framework adapters, execution flow, graph engine, knowledge indexing, and retrieval) within a modular subsystem architecture.

## Architecture

- **`src/engine.ts`**: High-level Engine facade.
- **`src/engine-factory.ts`**: Composition root assembling pipeline and capabilities.
- **`src/config/`**: Configuration contracts, defaults, and validation.
- **`src/contracts/`**: Shared domain interfaces, request/response models, and `AnalysisContext`.
- **`src/orchestration/`**: Analysis planning, stage execution coordinator, and component registry.
- **`src/pipeline/`**: Stage pipeline executor and stage lifecycle.
- **`src/stages/`**: Pipeline stage implementations mapping context to capability calls.
- **`src/capabilities/`**: Modular domain subsystems:
  - `repository-scanner/`: File discovery, exclusions, metadata, workspace detection.
  - `static-analysis/`: Source parsing (Tree-sitter), normalization, syntax fact extraction.
  - `symbol-resolution/`: Cross-file import/export resolution and symbol identity.
  - `framework-adapters/`: Framework detection and route/component semantics (Express, Next.js).
  - `execution-flow/`: Static behavioral call chains, entry points, and cycle handling.
  - `graph-engine/`: Unified code graph construction, validation, and in-memory indexes.
  - `knowledge-indexing/`: Scope-aware chunking, embeddings, and lexical indexing.
  - `retrieval/`: Hybrid search, graph-augmented context assembly, and ranking.
- **`src/shared/`**: Progress reporting, cancellation (`AbortSignal`), and error models.
