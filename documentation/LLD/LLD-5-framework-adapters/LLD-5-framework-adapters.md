# LLD #5 — Framework Adapters

## 1. Purpose

The Framework Adapters package identifies framework-specific semantics that generic Static Analysis and Symbol Resolution cannot fully understand.

Examples include:

- Express routes and middleware
- Next.js routes and application structure
- NestJS controllers and decorators (future expansion)
- BullMQ queues and workers (future expansion)

Initial framework detection scope is restricted to **Express and Next.js**.

## 2. Pipeline Position

Repository Scanner → Static Analysis → Symbol Resolution → Framework Adapters → Execution Flow

Framework Adapters runs after Symbol Resolution because it benefits from resolved imports, references, and package boundaries.

## 3. Responsibilities

### Framework Adapters owns

- Framework detection
- Framework-specific rule evaluation
- Weighted framework matching
- Framework relationship handling
- Adapter selection
- Framework-specific fact extraction
- Framework-specific diagnostics

### Framework Adapters does not own

- Repository scanning
- Reading/parsing source independently
- Generic AST extraction
- Cross-file symbol resolution
- Execution-flow construction
- Graph construction
- Knowledge indexing
- Engine orchestration

## 4. Package-Scoped Detection

Framework detection operates **per package/workspace**, not globally across the repository.

A monorepo may contain different frameworks in different packages. Each package is evaluated independently.

Root-level/shared configuration may provide supporting evidence, but package-local evidence takes priority.

## 5. Package Analysis View

Adapters receive a filtered, package-scoped analysis view rather than the entire Engine analysis result.

The view conceptually contains:

- Package metadata and identity
- Package path and boundaries
- Package source files
- Static Analysis syntax facts
- Resolved symbols and references
- Source locations
- Relevant package metadata

Adapters inspect the view directly.

No formal adapter input-requirement declaration system is planned initially.

## 6. Framework Detection

Framework detection uses framework-specific profiles or rule sets.

Potential detection evidence:

| Evidence | Description |
|---|---|
| Dependencies | Framework declared in package.json |
| Imports | Framework-specific imports |
| Syntax/API usage | Framework-specific APIs or patterns |
| Configuration | Framework configuration files |
| Structure | Framework-specific directory/file conventions |

Detection uses **weighted scoring initially**.

Weights remain adjustable so the approach can be reviewed and improved during implementation.

Exact weights, confidence thresholds, rules, score normalization, and tie-breaking remain undecided.

### Language scope

Initial detection is restricted to JavaScript and TypeScript.

Java, C#, and other languages are future scope.

JavaScript/TypeScript detection is a prerequisite/scope filter, not itself a positive framework signal.

## 7. Initial Framework Scope

| Framework | Initial status |
|---|---|
| Express | Included |
| Next.js | Included |
| React | Not a separate initial detection target |
| NestJS | Future expansion |
| BullMQ | Future expansion |
| Java frameworks | Future expansion |

React may be present in a Next.js application, but Next.js is the framework target for the initial adapter scope.

## 8. Multiple Frameworks and Relationships

We will not assume exactly one framework exists in a package.

A package may use multiple technologies/frameworks simultaneously. Frameworks can have relationships such as:

- Standalone
- Extends
- Supersedes
- Compatible with
- Underlying platform

For example, a framework may use Express internally as its underlying HTTP platform. Detection should account for these relationships rather than blindly selecting the highest score and discarding everything else.

## 9. Adapter Execution

1. Evaluate package evidence against framework rule sets.
2. Determine applicable framework matches.
3. Consider framework relationships and precedence.
4. Select applicable adapters.
5. Run the selected adapters.
6. Collect framework-specific facts.
7. Return facts for downstream Execution Flow analysis.

Adapters consume the Package Analysis View and produce framework-specific facts.

They do not build the execution graph themselves.

## 10. Proposed Package Structure

```text
packages/framework-adapters/
└── src/
    ├── index.ts
    ├── framework-adapter-runner.ts
    ├── detection/
    │   ├── framework-detector.ts
    │   ├── scoring/
    │   └── profiles/
    ├── adapters/
    │   ├── express/
    │   └── nextjs/
    ├── relationships/
    ├── package-analysis-view/
    ├── facts/
    ├── diagnostics/
    └── types/
```

This is a proposed structure, not a requirement to create every directory upfront. It should grow as implementation needs it.

## 11. Output

The package returns framework detection results and framework-specific facts.

Conceptually:

```text
Framework Adapter Result
├── Package identity
├── Detection results
│   ├── Framework
│   ├── Score
│   ├── Evidence
│   └── Confidence/match status
└── Framework-specific facts
    ├── Routes
    ├── Controllers
    ├── Middleware
    ├── Jobs/Workers
    └── Other framework semantics
```

Exact output contracts remain to be finalized.

## 12. Testing Considerations

Testing will cover:

- Framework detection using different evidence combinations
- Weighted score behavior
- False positives and false negatives
- Package-level detection in monorepos
- Multiple frameworks within a package
- Framework relationship/precedence handling
- Adapter output correctness
- Packages with no detected framework
- Unsupported/non-JS/TS packages

## 13. Implementation Sequence

1. Define Package Analysis View contract.
2. Define framework detection result and evidence contracts.
3. Implement weighted detector.
4. Define framework profile/rule configuration.
5. Implement Express detection and adapter.
6. Implement Next.js detection and adapter.
7. Implement framework relationship handling.
8. Implement adapter runner.
9. Add tests and fixtures.
10. Integrate with Engine pipeline.
