# Low-Level Design (LLD) Documents

This directory contains the Low-Level Design specifications for the **AI Codebase Intelligence Platform**. Each component of the architecture is isolated in its own dedicated directory for modularity, versioning, and associated assets.

---

## Analysis Pipeline Sequence

The analysis capabilities are orchestrated sequentially by the Engine (LLD #1) within the monorepo structure (LLD #0):

```text
Repository Scanner (LLD #2)
      │ ScanResult + eligible source files
      ▼
Static Analysis (LLD #3)
      │ Syntax facts, AST nodes, raw exports/imports
      ▼
Symbol Resolution (LLD #4)
      │ Normalized symbol identities, cross-file references
      ▼
Framework Adapters (LLD #5)
      │ Framework-specific semantics (Express routes, Next.js pages)
      ▼
Execution Flow (LLD #6)
      │ Static call chains, entry points, handlers
      ▼
Graph Engine (LLD #7)
      │ Unified semantic graph, nodes, edges, queries
      ▼
Knowledge Indexing (LLD #8)
      │ Chunking, vector embeddings, lexical indices
      ▼
Retrieval (LLD #9)
      │ Hybrid search, graph-augmented context
```

---

## Document Index

| Sequence | Folder | Component / Capability | Primary Document | Status |
|:---|:---|:---|:---|:---|
| **LLD #0** | [`LLD-0-code-structure/`](./LLD-0-code-structure/) | Monorepo & Package Architecture | [LLD-0-code-structure.md](./LLD-0-code-structure/LLD-0-code-structure.md) | Draft structure |
| **LLD #1** | [`LLD-1-engine/`](./LLD-1-engine/) | Engine Setup, Pipeline & Orchestration | [LLD-1-engine.md](./LLD-1-engine/LLD-1-engine.md) | Draft for review |
| **LLD #2** | [`LLD-2-repository-scanner/`](./LLD-2-repository-scanner/) | Repository Discovery & Exclusion Engine | [LLD-2-repository-scanner.md](./LLD-2-repository-scanner/LLD-2-repository-scanner.md) | Approved scope & drafted |
| **LLD #3** | [`LLD-3-static-analysis/`](./LLD-3-static-analysis/) | AST Parsing & Symbol Extraction | [LLD-3-static-analysis.md](./LLD-3-static-analysis/LLD-3-static-analysis.md) | Approved scope & drafted |
| **LLD #4** | [`LLD-4-symbol-resolution/`](./LLD-4-symbol-resolution/) | Cross-File Module & Symbol Resolution | [LLD-4-symbol-resolution.md](./LLD-4-symbol-resolution/LLD-4-symbol-resolution.md) | Drafted |
| **LLD #5** | [`LLD-5-framework-adapters/`](./LLD-5-framework-adapters/) | Framework Semantics (Express, Next.js) | [LLD-5-framework-adapters.md](./LLD-5-framework-adapters/LLD-5-framework-adapters.md) | Drafted |
| **LLD #6** | [`LLD-6-execution-flow/`](./LLD-6-execution-flow/) | Static Behavioral Call Chains & Flows | [LLD-6-execution-flow.md](./LLD-6-execution-flow/LLD-6-execution-flow.md) | Decisions approved |
| **LLD #7** | [`LLD-7-graph-engine/`](./LLD-7-graph-engine/) | Unified Code Knowledge Graph | [LLD-7-graph-engine.md](./LLD-7-graph-engine/LLD-7-graph-engine.md) | Finalized V1 decisions |
| **LLD #8** | [`LLD-8-knowledge-indexing/`](./LLD-8-knowledge-indexing/) | Semantic Chunking & Vector Indexing | [LLD-8-knowledge-indexing.md](./LLD-8-knowledge-indexing/LLD-8-knowledge-indexing.md) | Outlined |
| **LLD #9** | *(Planned)* | Hybrid Search & Context Assembly | Planned | Not started |
