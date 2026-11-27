# LLD #3 — Static Analysis

**Status:** Approved scope and package structure; design document drafted  
**Package:** `packages/static-analysis`  
**Previous stage:** Repository Scanner (LLD #2)  
**Next stage:** Symbol Resolution

## 1. Purpose

Static Analysis is the first package in the analysis pipeline that reads source-file contents. It parses eligible JavaScript/TypeScript files and extracts syntax-level facts that downstream stages can use.

It does not attempt to understand the complete meaning of the code. Its responsibility is to describe what is syntactically present in each file in a normalized, language-neutral form where practical.

## 2. Position in the pipeline

```text
Repository Scanner
    │ ScanResult + eligible source-file records
    ▼
Static Analysis
    │ Read source → Parse → Normalize → Extract facts
    ▼
Static Analysis Result
    │
    ▼
Symbol Resolution
```

The Engine invokes Static Analysis through its pipeline stage. Static Analysis remains an independent capability package and does not import Engine or write directly to Engine's `AnalysisContext`.

## 3. Scope

### In scope for V1

- Read source contents for eligible files supplied by Repository Scanner.
- Parse supported source using Tree-sitter.
- Support the initial JavaScript/TypeScript syntax family:
  - JavaScript: `.js`, `.jsx`, `.mjs`, `.cjs`
  - TypeScript: `.ts`, `.tsx`, `.mts`, `.cts`
  - TypeScript declaration files: `.d.ts`
- Extract module/file structure.
- Extract import declarations, source module strings, imported names, aliases, and import forms.
- Extract export declarations, named/default exports, and export forms.
- Extract declarations: functions, classes, interfaces, type aliases, enums, and variables.
- Extract callable structure: methods, constructors, parameters, async/generator indicators, and relevant syntax modifiers.
- Extract class and declaration properties where supported by the selected grammars.
- Extract call-site syntax, including function-call and method-call forms, without resolving targets.
- Preserve parent/child nesting and declaration ownership.
- Record source locations and source ranges.
- Report parser errors and recoverable syntax issues.
- Produce normalized facts for downstream Symbol Resolution.

### Out of scope for V1

- Repository traversal, discovery, workspace detection, and exclusion handling.
- Cross-file symbol identity or import/reference resolution.
- Framework-specific interpretation (React, Express, NestJS, Next.js, BullMQ, etc.).
- Call-graph or execution-flow derivation.
- Graph construction/query.
- Knowledge chunking, embeddings, indexing, and retrieval.
- Engine orchestration, pipeline lifecycle, or run-context mutation.
- Type checking, type inference, or full semantic analysis.
- Incremental parsing, file watching, or incremental analysis.

## 4. Approved architecture decisions

### 4.1 Parser

Tree-sitter is the primary parsing foundation for V1. Its multi-language architecture aligns with the platform's future multi-language direction.

The parser implementation is isolated behind an adapter boundary. The Static Analysis package should not expose Tree-sitter-specific node objects as its public result contract.

TypeScript Compiler API may be considered later as a supplemental capability if type-aware or TypeScript-specific semantic information is required. It is not part of the V1 primary parser decision.

### 4.2 Normalization

Use a **lightweight normalization layer** between language-specific Tree-sitter syntax trees and extraction logic.

The normalizer translates only syntax structures needed by V1 into the platform's own representation. It is not intended to recreate a universal AST or normalize every possible language construct.

### 4.3 Extraction scope

The approved V1 extraction categories are:

| Category | Extracted information |
|---|---|
| Modules | File/module identity and module-level structure |
| Imports | Import declarations, source module, imported names, aliases, import forms |
| Exports | Named exports, default exports, export declarations/forms |
| Declarations | Functions, classes, interfaces, type aliases, enums, variables |
| Callables | Methods, constructors, parameters, async/generator indicators, relevant modifiers |
| Properties | Class properties and variable/property declarations where supported |
| Calls | Function-call and method-call syntax; target remains unresolved |
| Structure | Parent/child nesting and declaration ownership |
| Locations | File path, line/column, and source range |
| Syntax diagnostics | Parse errors and recoverable syntax issues |

## 5. Package structure

```text
packages/
└── static-analysis/
    ├── package.json
    ├── tsconfig.json
    ├── src/
    │   ├── index.ts
    │   ├── static-analysis.ts
    │   ├── parser/
    │   │   ├── parser.ts
    │   │   ├── tree-sitter-parser.ts
    │   │   └── language-support.ts
    │   ├── extraction/
    │   │   ├── module-extractor.ts
    │   │   ├── import-extractor.ts
    │   │   ├── export-extractor.ts
    │   │   ├── declaration-extractor.ts
    │   │   ├── callable-extractor.ts
    │   │   ├── call-extractor.ts
    │   │   └── location-extractor.ts
    │   ├── normalization/
    │   │   └── syntax-normalizer.ts
    │   ├── types/
    │   │   └── static-analysis.types.ts
    │   ├── errors/
    │   │   └── static-analysis.errors.ts
    │   └── internal/
    │       └── ...
    └── tests/
        ├── unit/
        ├── integration/
        └── fixtures/
```

The structure is a starting convention, not a requirement to create every file/folder before implementation. Add internal files as responsibilities become concrete.

## 6. Component responsibilities

### `static-analysis.ts`

Package facade/coordinator. Accepts analysis input, coordinates source reading, parsing, normalization, extraction, and result assembly. It does not own repository discovery or pipeline orchestration.

### `parser/`

- Selects the appropriate Tree-sitter grammar for each supported source type.
- Parses source text.
- Encapsulates Tree-sitter APIs and parser lifecycle/configuration.
- Returns parser output through the package's internal adapter contract.
- Reports parse errors/recoverable syntax issues.

### `normalization/`

- Converts selected language-specific syntax structures into a lightweight normalized representation.
- Preserves details needed by extraction.
- Avoids exposing raw Tree-sitter node types outside the parser/normalization boundary.
- Normalizes only constructs required by V1.

### `extraction/`

Each extractor focuses on a fact category. Extractors consume the normalized syntax representation and produce facts. Extractors should not perform cross-file resolution or framework interpretation.

- `module-extractor`: module/file-level facts.
- `import-extractor`: imports and their syntax details.
- `export-extractor`: export declarations/forms.
- `declaration-extractor`: declaration facts.
- `callable-extractor`: callable details, parameters, modifiers.
- `call-extractor`: call-site syntax.
- `location-extractor`: consistent source locations/ranges.

### `types/`

Defines package input/output and normalized fact types. Final field-level contracts remain a design/implementation refinement; this document records the approved categories and boundaries.

### `errors/`

Package-specific error types and error classification. Recoverable per-file failures should be distinguishable from an analysis-level failure.

### `tests/`

- Unit tests for parser adapter, normalization, and individual extractors.
- Integration tests that analyze fixture files and validate the combined result.
- Fixtures covering JS, JSX, TS, TSX, module imports/exports, declarations, call sites, nesting, and malformed/incomplete syntax.

## 7. Conceptual processing flow

```mermaid
flowchart TD
    A[Eligible source-file records from ScanResult] --> B[Read source]
    B --> C[Select Tree-sitter grammar]
    C --> D[Parse]
    D --> E[Language-specific syntax tree]
    E --> F[Lightweight normalization]
    F --> G[Normalized syntax representation]
    G --> H[Fact extractors]
    H --> I[Static Analysis facts]
    I --> J[Static Analysis result]
```

## 8. Output boundary

Static Analysis outputs syntax-level facts and diagnostics. The result is designed to be consumed by Symbol Resolution.

Facts may identify a syntactic declaration or call site and record its location, but they do not claim cross-file identity or resolved targets.

The exact result schema, stable identifier strategy, diagnostic structure, and ordering guarantees should be finalized when contracts are designed/implemented. Do not invent semantic identities at this stage.

## 9. Error-handling principles

- A source read failure should be represented as a per-file failure/diagnostic where analysis can safely continue.
- Parser errors should be captured and associated with the affected file and location.
- A malformed file should not automatically prevent analysis of other files.
- Package-level fatal failures should be reserved for conditions that prevent Static Analysis from operating safely.
- Exact severity levels and result-vs-throw semantics are not yet finalized.

## 10. Dependency rules

- Static Analysis may depend on shared `contracts` and its parser dependencies.
- It must not import Engine or application packages.
- It should not depend on Repository Scanner internals; consume scanner output through shared contracts.
- It should not depend on Symbol Resolution, Framework Adapters, Execution Flow, Graph Engine, Knowledge Indexing, or Retrieval.
- Other packages consume its public exports rather than private `src` paths.
- Tree-sitter-specific objects should remain behind the parser/normalization boundary.

## 11. Testing strategy

### Unit

- Grammar/language selection for supported file extensions.
- Parser adapter behavior.
- Normalization of representative syntax.
- Each extractor's fact output.
- Source-location mapping.
- Parser-error and malformed-syntax handling.

### Integration

- Analyze a file containing imports, exports, declarations, class methods, parameters, calls, nesting, and locations.
- Analyze JavaScript and TypeScript variants.
- JSX/TSX fixtures.
- Declaration-file fixtures.
- Multiple files as independent inputs; verify Static Analysis does not resolve cross-file relationships.
- Malformed source alongside valid source; verify failures/diagnostics are isolated.

### Fixtures

Keep fixtures small and targeted. Each fixture should exercise one or more clearly named syntax features and have expected fact outputs.

## 12. Implementation sequence (when implementation begins)

1. Finalize Static Analysis input/output contracts in `contracts` or package public types, as appropriate.
2. Select and configure Tree-sitter runtime and initial grammar packages.
3. Implement the parser adapter and language selection.
4. Define the lightweight normalized syntax representation for only the approved V1 constructs.
5. Implement source-location mapping.
6. Implement extraction incrementally: modules/imports/exports → declarations → callables/properties → call sites.
7. Assemble the Static Analysis facade/result.
8. Add unit and integration tests/fixtures.
9. Wire the Static Analysis pipeline stage through Engine, with the stage storing the capability result in `AnalysisContext`.

## 13. Decisions not yet finalized

These remain intentionally open and should be discussed before implementation:

- Exact Tree-sitter runtime and grammar package choices.
- Whether grammar/parser instances are reused or created per analysis/file, and lifecycle/threading considerations.
- Exact normalized syntax representation.
- Input/output contract fields and stable fact identifiers.
- Source-location convention (0-based vs 1-based internally/API).
- How comments and documentation comments are represented.
- Exact extraction depth for expressions, destructuring, decorators, modifiers, and nested constructs.
- Diagnostic schema, severity levels, and per-file failure/result semantics.
- Deterministic ordering guarantees.
- Memory strategy for source text and parse trees.
- Supported syntax/grammar version policy.

## 14. Approval record

- Tree-sitter as primary parser: **approved**.
- Keep parser adapter boundary: **approved**.
- Lightweight normalization before shared extraction: **approved**.
- Package layout: **approved**.
- V1 syntax-fact extraction categories and boundaries: **approved**.
- Full implementation: **not started**; design first.
