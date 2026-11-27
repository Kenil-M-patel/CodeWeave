# LLD #6 — Execution Flow

**Project:** AI Codebase Intelligence Platform  
**Status:** Design decisions approved; implementation details remain open  
**Scope:** Initial JavaScript/TypeScript analysis  
**Last updated:** November 27, 2026

---

## 1. Purpose

The Execution Flow package derives behavioral relationships and likely execution paths from facts produced by earlier analysis stages.

It helps answer questions such as:

- What happens when an HTTP route is called?
- Which handler or controller does a route lead to?
- Which services, repositories, or database operations are called downstream?
- What happens when a cron job, scheduler, queue, or worker starts a flow?
- What useful call chains exist even when the analysis cannot identify their initiating entry point?

Execution Flow is **static analysis**. It does not run or simulate the application.

---

## 2. Position in the Analysis Pipeline

Execution Flow runs after the earlier stages have established syntax, symbol identity, and framework-specific facts.

```text
Repository Scanner
    ↓
Static Analysis
    ↓
Symbol Resolution
    ↓
Framework Adapters
    ↓
Execution Flow
    ↓
Graph Engine
    ↓
Knowledge Indexing
```

### Inputs

Execution Flow consumes information produced by preceding packages, including:

- Static Analysis facts
- Symbol Resolution results
- Framework Adapter facts
- Relevant package and source-file metadata

The exact input contracts and field names are not finalized in this LLD.

### Output

Execution Flow produces derived relationships and execution-path information for the Graph Engine.

The Graph Engine is responsible for constructing the navigable graph representation. Execution Flow does not own graph construction.

---

## 3. Scope and Responsibilities

Execution Flow is responsible for:

- Deriving behavioral relationships from statically identifiable evidence.
- Connecting calls and relationships across files and packages when evidence supports the connection.
- Tracing likely execution paths from recognized entry points.
- Retaining useful standalone call chains when no recognized entry point is available.
- Handling indirect relationships such as calls through variables, instances, aliases, callbacks, and constructor dependencies when static evidence is available.
- Representing uncertainty, ambiguity, and unresolved relationships without inventing connections.
- Producing relationship/path data for the Graph Engine.

### Out of Scope

Execution Flow does **not**:

- Execute the repository or simulate runtime behavior.
- Discover files or traverse the repository.
- Parse source code or perform generic AST extraction.
- Own cross-file symbol identity resolution.
- Interpret framework semantics that belong to Framework Adapters.
- Coordinate the overall analysis pipeline.
- Construct or render the final graph.
- Create knowledge-indexing artifacts or perform retrieval.

---

## 4. Decision 1 — Static Relationship Derivation

### Decision

Execution Flow will derive relationships from statically identifiable evidence and preserve uncertainty when the evidence is incomplete.

It should attempt to resolve relationships using available facts rather than treating every indirect relationship as unknown.

### Approved behavior

The analysis should attempt to follow evidence involving:

- Direct function or method calls
- References resolved by Symbol Resolution
- Calls through variables
- Object or class instances
- Aliases
- Callback references
- Constructor dependencies
- Relationships already established by earlier analysis stages

If the relationship can be established from static evidence, Execution Flow should derive it.

If the relationship is genuinely dynamic, ambiguous, or unsupported by the available evidence, it should be represented as unresolved or uncertain rather than guessed.

### Example

```ts
const userService = new UserService();

export async function getUsers() {
  const users = await userService.getUsers();
  res.json(users);
}
```

The analysis should attempt to recognize the relationship:

```text
getUsers()
    → userService.getUsers()
    → UserService.getUsers()
```

It should not automatically label the call unresolved simply because it is made through a variable or instance.

### Principle

> Unresolved or uncertain relationships are a fallback for genuinely unknown or ambiguous cases—not the default representation for indirect calls.

---

## 5. Decision 2 — Multi-Layer Execution Paths

### Decision

Execution Flow may derive multi-layer paths across files and packages when static evidence supports those connections.

Potential relationship layers include:

- Entry point or caller
- Handler/controller
- Service
- Repository/data-access layer
- Database operation
- Queue producer
- Worker
- Job handler
- Downstream service

### Example: HTTP flow

```text
GET /users
    → getUsers()
    → UserService.getUsers()
    → UserRepository.findAll()
    → Database query
```

### Example: background-job flow

```text
Cron/Scheduler
    → enqueueDailyReport()
    → Queue
    → DailyReportWorker
    → generateReport()
    → ReportService
    → Database
```

These examples illustrate possible paths. The exact node and relationship types will depend on facts provided by earlier stages and the supported analysis capabilities.

### Depth and cycles

The approved design does not impose an arbitrary fixed depth limit on execution-path derivation.

The implementation must safely handle cycles, including cases such as:

- Recursive calls
- Circular dependencies
- Cyclic relationships between services

Cycle handling must prevent analysis from becoming infinite while preserving useful relationship information.

### Flexibility

This decision is intentionally flexible. If unrestricted multi-layer tracing proves unrealistic or too costly for the initial implementation, Phase 1 may use a narrower strategy and expand later.

The design should not force an overly ambitious first implementation.

---

## 6. Decision 3 — Entry-Point Flows and Standalone Call Chains

### Decision

Execution Flow will support **both**:

1. Flows beginning at recognized entry points.
2. Useful standalone call chains when a recognized entry point cannot be identified.

### 6.1 Recognized entry-point flows

An entry point is a location or event from which a known execution flow begins, based on static evidence.

Examples include:

- HTTP routes
- Worker/job handlers
- Cron or scheduler callbacks
- Other entry points identified by framework adapters in the supported scope

#### HTTP example

```ts
app.get('/users', getUsers);
```

Possible derived flow:

```text
GET /users
    → getUsers()
    → userService.getUsers()
    → userRepository.findAll()
    → Database query
```

#### Scheduler example

```ts
cron.schedule('0 9 * * *', () => {
  sendDailyReport();
});
```

Possible derived flow:

```text
Cron Job
    → sendDailyReport()
    → reportService.generate()
    → Database
```

### 6.2 Standalone call chains

Sometimes the analyzer can derive a chain of calls but cannot determine what starts the chain.

Example:

```ts
export async function calculateRevenue() {
  return revenueService.calculate();
}
```

If the analyzer can establish that `calculateRevenue()` calls `revenueService.calculate()`, and that call continues to a repository operation, it should preserve the useful chain even if the initiating route, cron job, CLI command, or other trigger is unknown.

Possible output:

```text
calculateRevenue()
    → revenueService.calculate()
    → repository.getRevenue()
```

The analyzer must not invent an entry point.

### Why both are supported

Entry-point flows provide contextual behavior—for example, what happens when a route is called.

Standalone chains preserve useful structural and behavioral information that would otherwise be lost simply because the starting trigger is unknown.

---

## 7. Relationship Derivation Principles

Execution Flow should follow these principles:

### Evidence-based

Derived relationships must be supported by available static facts.

### No invented connections

When the analyzer cannot establish a relationship, it must not manufacture one merely to complete a path.

### Preserve uncertainty

Ambiguous or dynamic relationships should retain an uncertainty or unresolved representation when the output contract supports it.

### Use earlier-stage facts

Execution Flow should consume facts and resolved identities from earlier stages instead of duplicating their responsibilities.

### Keep package boundaries

Execution Flow derives behavioral relationships; Graph Engine constructs the navigable graph from the supplied relationship data.

---

## 8. Conceptual Output

The following is illustrative—not a finalized contract:

```ts
interface ExecutionFlowResult {
  relationships: DerivedRelationship[];
  flows: ExecutionFlow[];
  standaloneChains: StandaloneCallChain[];
  diagnostics?: ExecutionFlowDiagnostic[];
}
```

Possible conceptual information:

- Relationship source and target
- Relationship type
- Supporting evidence
- Source location
- Confidence or uncertainty, where needed
- Whether a relationship is resolved, unresolved, or ambiguous
- Entry-point information for recognized flows
- Ordered steps or relationships in a derived path

Exact interfaces, names, fields, enums, confidence semantics, diagnostics, and result organization remain open for later contract design.

---

## 9. Initial Supported Scenarios

The design should be able to accommodate scenarios such as:

| Scenario | Expected analysis behavior |
|---|---|
| Route calls a handler directly | Derive the direct connection |
| Handler calls a service | Derive the service relationship |
| Service calls a repository | Continue the path where evidence supports it |
| Call occurs through a variable or instance | Attempt static resolution |
| Constructor dependency is statically identifiable | Use it as evidence for a relationship |
| Cron/scheduler invokes a callback | Derive a recognized background flow where adapter facts exist |
| Queue/worker relationships are identified | Derive the corresponding flow where supported |
| A chain has no recognized starting point | Preserve it as a standalone chain |
| A call is dynamic or ambiguous | Preserve uncertainty; do not invent the target |
| Recursive or cyclic relationships occur | Handle safely without infinite traversal |

This table describes the intended capability, not a promise that every scenario will be fully supported in the first implementation.

---

## 10. Implementation Considerations

The following are considerations for implementation and are not yet finalized design decisions:

- Relationship and path data structures
- Relationship type taxonomy
- Flow identity and deduplication
- Evidence and confidence representation
- Unresolved/ambiguous relationship schema
- Cycle detection strategy
- Path traversal strategy
- Limits or safeguards for very large repositories
- Diagnostic types and severity
- Whether output is organized primarily by entry point, relationship, package, or a combination
- Exact supported indirect-call patterns for Phase 1

These should be decided as implementation details or through a follow-up contract/design review where necessary.

---

## 11. Testing Strategy

Tests should validate behavior and boundaries.

### Relationship derivation

- Direct function calls
- Method calls
- Calls through variables
- Calls through instances
- Alias-based references
- Constructor dependencies where statically identifiable
- Calls across files
- Calls across packages when supported by prior-stage facts

### Entry-point flows

- HTTP route to handler
- Handler to service
- Service to repository
- Scheduler/cron to callback
- Queue/worker relationships when supported

### Standalone chains

- Chain with no recognized entry point
- Chain that still contains useful derived relationships
- No invented initiating trigger

### Uncertainty

- Dynamic call
- Ambiguous target
- Missing evidence
- Unsupported relationship pattern

### Cycle safety

- Recursive function
- Circular call relationship
- Cyclic dependency scenario

### Boundaries

- Does not execute application code
- Does not perform repository discovery
- Does not parse source itself
- Does not resolve symbol identity independently of Symbol Resolution
- Does not build the graph itself
- Does not perform indexing or retrieval

---

## 12. Proposed Implementation Sequence

When implementation begins, a possible sequence is:

1. Define and review Execution Flow input/output contracts.
2. Establish relationship derivation from direct resolved calls.
3. Add instance, variable, alias, callback, and constructor-dependency patterns supported by evidence.
4. Derive known entry-point flows from Framework Adapter facts.
5. Preserve standalone call chains.
6. Add cycle-safe traversal.
7. Add uncertainty/unresolved handling.
8. Add diagnostics and safeguards.
9. Unit tests for derivation rules.
10. Integration tests using outputs from earlier pipeline stages.
11. Wire the Execution Flow pipeline stage.
12. Validate its output with Graph Engine integration.

The exact order may change based on implementation complexity and the first vertical slice.

---

## 13. Decisions Summary

| Decision | Status | Summary |
|---|---|---|
| Decision 1 — Static relationship derivation | **Approved** | Derive relationships from static evidence, including indirect connections where possible; preserve uncertainty for genuinely unresolved cases. |
| Decision 2 — Multi-layer execution paths | **Approved, flexible** | Derive paths across files/packages, handle cycles safely, and avoid arbitrary depth limits; simplify Phase 1 if implementation reality requires it. |
| Decision 3 — Entry-point flows and standalone chains | **Approved** | Support both recognized entry-point flows and useful standalone chains where the initiating entry point is unknown. |

---

## 14. Open Items

These items are intentionally not locked by this LLD:

- Exact contracts and interfaces
- Relationship type taxonomy
- Flow and chain representation
- Evidence format
- Confidence/uncertainty semantics
- Diagnostics
- Deduplication and identity
- Cycle handling implementation
- Static tracing limitations and safeguards
- Phase 1 depth/coverage boundaries

These open items should not be interpreted as blockers to the approved architectural direction.

---

## 15. Boundary Summary

```text
Static Analysis
    └── Extracts syntax-level facts

Symbol Resolution
    └── Establishes symbol/reference identity

Framework Adapters
    └── Adds framework-specific facts such as routes, jobs, and handlers

Execution Flow
    └── Derives behavioral relationships and execution paths
        ├── Recognized entry-point flows
        └── Standalone call chains

Graph Engine
    └── Builds and exposes the navigable graph

Knowledge Indexing
    └── Produces index-ready knowledge artifacts
```

**Core rule:** Execution Flow derives behavioral relationships from prior analysis. It does not execute the application, invent unknown connections, or take ownership of graph construction.
