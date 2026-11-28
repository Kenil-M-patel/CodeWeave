# LLD #4 — Symbol Resolution

## 1. Purpose

Symbol Resolution connects syntax-level facts produced by Static Analysis to the files, exports, declarations, and symbols they refer to. It establishes identity, not runtime behavior.

## 2. Position in the Analysis Pipeline

Repository Scanner → Static Analysis → **Symbol Resolution** → Framework Adapters → Execution Flow → Graph Engine → Knowledge Indexing

## 3. Responsibilities

- Resolve imports to local modules/files.
- Resolve imported names to matching exports and declarations when supported.
- Establish symbol identity and straightforward reference-to-declaration relationships.
- Handle import aliases while preserving both imported and local names.
- Identify external packages without traversing or analyzing `node_modules` source.
- Preserve unresolved cases and produce diagnostics rather than guessing.

## 4. V1 Scope

### Module resolution
- Relative imports.
- Extension resolution when omitted.
- Directory and index-file resolution.
- Workspace package resolution.
- Configured TypeScript path aliases.
- External package identification (package name and installed version when available).

### Symbol/import resolution
- Named imports.
- Named imports with aliases.
- Default imports.
- Resolve supported imports to matching exports/declarations.
- Resolve straightforward local references/usages to declarations where possible.

### Unresolved handling
- Preserve original import/reference.
- Preserve source location when available.
- Mark it unresolved.
- Emit a diagnostic.
- Continue analysis; do not invent a target.

## 5. Deferred / Out of Scope

- Traversing or analyzing `node_modules` source files.
- Dynamic/runtime module resolution.
- Full TypeScript type-based resolution.
- Complex re-export chains and namespace-import resolution in V1.
- Framework-specific interpretation.
- Execution-flow/call-graph derivation.
- Graph construction, indexing, retrieval, or Engine orchestration.

Unsupported cases remain represented as unresolved where possible.

## 6. Package Boundary

Symbol Resolution answers: **“What declaration/module does this reference point to?”**

Execution Flow answers: **“What behavior or relationship follows from this reference?”**

The packages remain separate.

## 7. Proposed Package Structure

```text
packages/symbol-resolution/
└── src/
    ├── index.ts
    ├── symbol-resolver.ts
    ├── module-resolution/
    │   ├── module-resolver.ts
    │   └── resolution-strategies/
    ├── import-resolution/
    │   ├── import-resolver.ts
    │   └── export-resolver.ts
    ├── reference-resolution/
    │   └── reference-resolver.ts
    ├── identity/
    │   └── symbol-identity.ts
    ├── diagnostics/
    └── types/
```

This is a proposed initial shape. Add files/folders when implementation justifies them; do not scaffold empty structures prematurely.


## 8. Output

Symbol Resolution produces structured results containing:

- Resolved modules and their source files.
- Resolved imports and exports.
- Symbol identities and declaration targets.
- Alias relationships.
- Resolved references where supported.
- Unresolved references.
- Diagnostics.

Exact TypeScript interfaces and diagnostic fields will be finalized during implementation/contracts work rather than inventing unnecessary detail at this design stage.

## 9. Design Status

**Design scope finalized for V1.** The decisions above establish the package boundary and behavior. Implementation-level contracts and resolution rules can be refined with concrete repository examples.
