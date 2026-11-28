# LLD #8 — Knowledge Indexing

**Project:** AI Codebase Intelligence Platform  
**Capability:** Knowledge Indexing  
**Status:** Outline / Specification drafted  
**Scope:** Transforming structured graph facts and code artifacts into searchable, chunked, and vector-embedded representations for semantic retrieval.

---

## 1. Purpose

The Knowledge Indexing package prepares analysis artifacts and graph representations produced by earlier stages (LLD #2 through LLD #7) for fast, context-rich retrieval.

It is responsible for:
- Chunking code, symbols, and architectural documents with semantic awareness (preserving scope and declaration boundaries).
- Associating graph relations (e.g. callers, callees, definitions, framework routes) with indexing metadata.
- Generating vector embeddings and keyword/BM25 lexical search indices.
- Storing indices in the local persistence layer (PostgreSQL + PGVector / SQLite / LanceDB).

---

## 2. Pipeline Position

```text
Repository Scanner (LLD #2)
      ↓
Static Analysis (LLD #3)
      ↓
Symbol Resolution (LLD #4)
      ↓
Framework Adapters (LLD #5)
      ↓
Execution Flow (LLD #6)
      ↓
Graph Engine (LLD #7)
      ↓
Knowledge Indexing (LLD #8)  <-- (This Stage)
      ↓
Retrieval (LLD #9)
```

---

## 3. Scope & Responsibilities

### In Scope for Knowledge Indexing (LLD #8)
- **Semantic Chunking**: Scope-aware chunking for functions, classes, modules, and documentation rather than fixed-length naive line slicing.
- **Metadata Enrichment**: Tagging chunks with symbol IDs, file paths, framework roles (e.g. `express.route`, `nextjs.page`), and caller/callee context.
- **Embedding Generation**: Interfacing with embedding models (local or API-driven) with batching and retry logic.
- **Storage Layer**: Writing embeddings and inverted index terms into PGVector and full-text search tables.

---

## 4. Downstream Dependencies (Future)

### Retrieval (LLD #9)
- Hybrid search (combining dense vector similarity with sparse BM25 keyword matching).
- Graph-informed re-ranking and multi-hop neighborhood retrieval.
- Context window budget optimization.

### AI / Answer Generation
- Context-grounded synthesis and code explanation.
- Deterministic citation links to exact repository file lines and symbol declarations.
