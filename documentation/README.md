# Platform Architecture & Design Documentation

Welcome to the technical design documentation for the **AI Codebase Intelligence Platform**.

This documentation repository is organized into two primary tiers:
1. **High-Level Design (HLD)**: System-wide architecture, quality attributes, goals, constraints, and platform decomposition.
2. **Low-Level Design (LLD)**: Detailed, component-level specifications, pipeline stages, contracts, and algorithmic blueprints.

---

## Documentation Structure

```text
documentation/
├── HLD/
│   └── high-level-design.md              # System-wide High-Level Design (HLD)
└── LLD/
    ├── README.md                          # LLD sequence and index
    ├── LLD-0-code-structure/             # Monorepo and package architecture
    │   └── LLD-0-code-structure.md
    ├── LLD-1-engine/                     # Engine orchestration, lifecycle & pipeline
    │   └── LLD-1-engine.md
    ├── LLD-2-repository-scanner/         # Repository discovery, exclusions & manifests
    │   └── LLD-2-repository-scanner.md
    ├── LLD-3-static-analysis/            # AST parsing and syntax facts extraction
    │   └── LLD-3-static-analysis.md
    ├── LLD-4-symbol-resolution/          # Cross-file module and symbol identity resolution
    │   └── LLD-4-symbol-resolution.md
    ├── LLD-5-framework-adapters/         # Framework-specific semantics (Express, Next.js)
    │   └── LLD-5-framework-adapters.md
    ├── LLD-6-execution-flow/             # Static behavioral call chains & flows
    │   └── LLD-6-execution-flow.md
    ├── LLD-7-graph-engine/               # Unified code knowledge graph & querying
    │   └── LLD-7-graph-engine.md
    └── LLD-8-knowledge-indexing/         # Chunking, vector embeddings & lexical indices
        └── LLD-8-knowledge-indexing.md
```

---

## High-Level Design (HLD)

The system-level design is available in:
- [High-Level Design (HLD)](./HLD/high-level-design.md) — Covers the foundational goals, local-first constraints, core capabilities, processing pipeline, and platform boundaries.

---

## Low-Level Design (LLD) Index

For detailed component designs, see the [LLD Directory](./LLD/README.md) or navigate directly to each specification:

| Sequence | Component | Focus | Primary Specification |
|---|---|---|---|
| **LLD #0** | Monorepo Code Structure | Directory layouts, package boundaries, and dependency flow | [LLD-0-code-structure.md](./LLD/LLD-0-code-structure/LLD-0-code-structure.md) |
| **LLD #1** | Engine & Pipeline | Composition root, pipeline orchestration, lifecycle, and progress events | [LLD-1-engine.md](./LLD/LLD-1-engine/LLD-1-engine.md) |
| **LLD #2** | Repository Scanner | Deterministic file discovery, `.gitignore` exclusions, and manifest generation | [LLD-2-repository-scanner.md](./LLD/LLD-2-repository-scanner/LLD-2-repository-scanner.md) |
| **LLD #3** | Static Analysis | AST parsing via Tree-sitter / TypeScript compiler, syntax facts | [LLD-3-static-analysis.md](./LLD/LLD-3-static-analysis/LLD-3-static-analysis.md) |
| **LLD #4** | Symbol Resolution | Module resolution, alias handling, export matching, and cross-file identity | [LLD-4-symbol-resolution.md](./LLD/LLD-4-symbol-resolution/LLD-4-symbol-resolution.md) |
| **LLD #5** | Framework Adapters | Detection of Express routes/middleware and Next.js page conventions | [LLD-5-framework-adapters.md](./LLD/LLD-5-framework-adapters/LLD-5-framework-adapters.md) |
| **LLD #6** | Execution Flow | Static call chains, entry points, handlers, and downstream services | [LLD-6-execution-flow.md](./LLD/LLD-6-execution-flow/LLD-6-execution-flow.md) |
| **LLD #7** | Graph Engine | Graph construction, node/edge schema validation, traversal, and indexing | [LLD-7-graph-engine.md](./LLD/LLD-7-graph-engine/LLD-7-graph-engine.md) |
| **LLD #8** | Knowledge Indexing | Semantic chunking, vector embedding generation, and lexical indexing | [LLD-8-knowledge-indexing.md](./LLD/LLD-8-knowledge-indexing/LLD-8-knowledge-indexing.md) |

---

## Core Invariants

1. **Local-First & Read-Only**: Analysis executes locally on target repositories without mutating or executing untrusted user code.
2. **Capability Independence**: Capability packages (`static-analysis`, `graph-engine`, etc.) remain decoupled from each other and from the Engine.
3. **No LLM in Core Facts**: AST, symbol, and graph extraction are 100% deterministic and do not depend on probabilistic LLM responses.
4. **Snapshot Isolation**: All analysis runs operate on immutable repository snapshot manifests.
