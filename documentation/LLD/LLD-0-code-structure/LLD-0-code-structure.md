# LLD #0 — Monorepo Code Structure

> Defines the proposed repository/package layout, package boundaries, dependency direction, and file organization conventions. This is the structural blueprint; LLD #1 defines Engine behavior and LLD #2 defines Scanner internals.

## 1. Goals
- Keep capability packages independently testable and reusable.
- Separate domain analysis from Engine coordination and application concerns.
- Establish predictable package and source layouts.
- Keep public exports intentional; internal implementation files remain private.
- Build incrementally rather than scaffolding every file at once.

## 2. Proposed repository layout

```text
AI-Codebase-Intelligence/
├── apps/
│   ├── api/                  # Application API layer (initial integration)
│   ├── web/                  # UI
│   └── cli/                  # Optional future interface
├── packages/
│   ├── contracts/             # Shared types/interfaces
│   ├── repository-scanner/    # Repository discovery and metadata
│   ├── static-analysis/       # AST parsing and syntax facts
│   ├── symbol-resolution/    # Cross-file identity/reference resolution
│   ├── framework-adapters/   # Framework-specific semantics
│   ├── execution-flow/       # Derived execution relationships
│   ├── graph-engine/         # Graph construction/query
│   ├── knowledge-indexing/   # Knowledge preparation/indexing
│   ├── retrieval/             # Search/retrieval capability
│   └── engine/                # Public facade, setup, pipeline, orchestration
├── docs/                      # HLD/LLDs and project documentation
├── package.json               # Workspace root scripts/config
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── ... tooling/config files
```

## 3. Package dependency principles

```mermaid
flowchart TD
    CONTRACTS[contracts] --> SCAN[repository-scanner]
    CONTRACTS --> STATIC[static-analysis]
    CONTRACTS --> RESOLVE[symbol-resolution]
    CONTRACTS --> ADAPTERS[framework-adapters]
    CONTRACTS --> FLOW[execution-flow]
    CONTRACTS --> GRAPH[graph-engine]
    CONTRACTS --> INDEX[knowledge-indexing]
    CONTRACTS --> RETRIEVE[retrieval]
    SCAN --> ENGINE[engine composition]
    STATIC --> ENGINE
    RESOLVE --> ENGINE
    ADAPTERS --> ENGINE
    FLOW --> ENGINE
    GRAPH --> ENGINE
    INDEX --> ENGINE
    RETRIEVE --> ENGINE
    ENGINE --> APP[apps / integrations]
```

**Rules:**
1. Capability packages must not import from `engine` or `apps`.
2. Engine imports capability packages and composes them.
3. Application packages consume the Engine public API.
4. `contracts` contains shared domain types/interfaces, not application behavior or orchestration.
5. Dependencies between capability packages should be explicit and limited to needed outputs/contracts; avoid circular dependencies.
6. No package may reach into another package's internal `src` paths; use its declared exports.

## 4. Capability package layout convention

```text
packages/<capability>/
├── package.json
├── tsconfig.json
├── tsconfig.build.json
├── src/
│   ├── index.ts               # Deliberate public exports
│   ├── <capability>.ts        # Main class/facade if appropriate
│   ├── config/                # Capability configuration
│   ├── components/            # Internal collaborating units, if needed
│   ├── types/                 # Public/internal types, organized as needed
│   ├── errors/                # Capability-specific errors
│   └── internal/              # Private helpers; not exported publicly
└── tests/
    ├── unit/
    ├── integration/
    └── fixtures/
```

Not every package needs every directory. Start with the smallest layout that supports the component; introduce subfolders when there is enough code to justify them.

## 5. Engine package placement
Engine has its own layout because it coordinates other packages rather than implementing one capability. The detailed structure and responsibilities are specified in **LLD #1 — Engine Setup, Service Pipeline & Orchestration**. At a high level: public facade/factory, configuration, orchestration/plan, pipeline/stages/context, lifecycle, progress/cancellation, errors, and tests.

## 6. Shared contracts organization (candidate)

```text
packages/contracts/src/
├── index.ts
├── analysis/
│   ├── analysis-request.ts
│   ├── analysis-result.ts
│   └── analysis-status.ts
├── repository/
├── symbols/
├── graph/
└── events/
```

Contracts are types and interfaces shared across packages. Avoid making contracts a dumping ground for implementation utilities. Exact contract fields are decided in component LLDs.

## 7. Naming and export conventions
- Use kebab-case file names.
- `*.types.ts` for type-focused modules where helpful.
- `*.stage.ts` for Engine pipeline stages.
- `index.ts` is the intentional package public entry; internal barrels are optional.
- Export only supported public API. Internal classes/helpers remain unexported unless consumers genuinely need them.
- Keep tests grouped by unit/integration; fixture repositories should be small and deterministic.

## 8. Workspace and tooling assumptions
- pnpm workspaces (monorepo package manager/workspace mechanism).
- TypeScript packages with package-level build/test configuration.
- Root scripts coordinate lint, typecheck, test, and build.
- Exact task runner choice (for example, Turbo) is not required by this design and remains a tooling decision.

## 9. Implementation guidance
1. Establish workspace root configuration and TypeScript base config.
2. Create contracts package with only types needed for the first vertical slice.
3. Create Repository Scanner package per LLD #2.
4. Create Engine package per LLD #1 and wire scanner stage.
5. Add capability packages as their LLDs are approved.
6. Add app/API/UI only after Engine's first callable vertical slice is usable.

## 10. Status
Proposed code structure; package layout and boundaries are reviewable and may be adjusted as implementation evolves.
