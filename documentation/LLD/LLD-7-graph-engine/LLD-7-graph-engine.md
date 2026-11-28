# LLD #7 — Graph Engine

**Project:** AI Codebase Intelligence Platform  
**Capability:** Graph Engine  
**Status:** V1 design decisions finalized; UI expansion behavior deferred  
**Scope:** Backend graph construction, validation, indexing, retention, and retrieval

---

## 1. Purpose

The Graph Engine converts analysis results produced by earlier pipeline capabilities into a unified, validated graph representation of the codebase.

It is a backend capability. It is not a visualization layer and does not own UI behavior, graph layout, rendering, or user interaction.

## 2. Pipeline Position

The Graph Engine consumes the results of the preceding capabilities:

1. Repository Scanner
2. Static Analysis
3. Symbol Resolution
4. Framework Adapters
5. Execution Flow
6. **Graph Engine**
7. Knowledge Indexing

The Engine/Orchestrator composes and coordinates the capabilities. The Graph Engine constructs graph data from available analysis results.

## 3. Responsibilities

The Graph Engine is responsible for:

- Constructing a unified graph from capability outputs.
- Mapping capability-specific results into standardized graph nodes and edges.
- Normalizing graph data.
- Validating graph integrity.
- Deduplicating and merging compatible records.
- Retaining relationship provenance and supporting evidence.
- Supporting partial graph generation.
- Maintaining in-memory lookup indexes.
- Retaining graph data with the Analysis Result.
- Retrieving the graph, individual nodes, and immediate connections.

It does **not**:

- Perform source-code analysis or invent relationships.
- Depend on capability packages.
- Rerun upstream analysis when graph data is retrieved or expanded.
- Render or lay out the graph.
- Define frontend clicks, animation, zoom, expansion ordering, or UI presentation.

## 4. Graph Model

The graph is represented as flat collections of nodes and edges. It is a graph, not a nested tree: containment is one relationship type, and cross-file links, cycles, and shared connections are valid.

### 4.1 Initial Node Types

V1 uses TypeScript string unions for supported node types.

```ts
type GraphNodeType =
  | "module"
  | "file"
  | "class"
  | "function"
  | "method"
  | "route"
  | "worker";
```

These are the initial supported types. The union can be extended as analysis capabilities evolve. No dynamic type registry/plugin mechanism is required for V1.

### 4.2 Initial Edge Types

```ts
type GraphEdgeType =
  | "contains"
  | "calls"
  | "imports"
  | "depends_on"
  | "routes_to"
  | "triggers";
```

Node types describe **what an entity is**. Edge types describe **how entities relate**. Relationships are directional.

### 4.3 Graph Node Structure

Common fields are standardized. Type-specific information may be carried in controlled metadata.

```ts
interface GraphNode {
  id: string;
  type: GraphNodeType;
  name: string;
  filePath?: string;
  location?: SourceLocation;
  metadata?: Record<string, unknown>;
}

interface SourceLocation {
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
}
```

- `id`: unique graph identifier; deterministic wherever practical.
- `type`: supported node type.
- `name`: human-readable entity name.
- `filePath`: repository-relative file path, when applicable.
- `location`: source location, when available.
- `metadata`: optional type-specific information. Metadata should follow controlled schemas as capabilities evolve, rather than becoming an unstructured dumping ground.

Example:

```json
{
  "id": "fn:src/services/user.ts:getUserById",
  "type": "function",
  "name": "getUserById",
  "filePath": "src/services/user.ts",
  "location": {
    "startLine": 12,
    "startColumn": 0,
    "endLine": 25,
    "endColumn": 1
  },
  "metadata": {
    "exported": true,
    "async": true
  }
}
```

### 4.4 Graph Edge Structure

```ts
interface GraphEdge {
  id: string;
  type: GraphEdgeType;
  source: string;
  target: string;
  metadata?: Record<string, unknown>;
}
```

- `id`: unique relationship identifier; deterministic where practical.
- `type`: relationship type.
- `source`: originating node ID.
- `target`: destination node ID.
- `metadata`: optional supporting information, provenance, and evidence.

Example:

```json
{
  "id": "edge-controller-service-call",
  "type": "calls",
  "source": "fn:controller:getUser",
  "target": "fn:service:getUserById",
  "metadata": {
    "origin": "symbol-resolution",
    "evidence": "direct-call-expression",
    "resolution": "resolved",
    "sourceLocation": {
      "filePath": "src/controllers/user.ts",
      "line": 42
    }
  }
}
```

## 5. Graph Integrity and Validation

The Graph Engine validates and normalizes the graph before retaining it.

| Condition | V1 behavior |
|---|---|
| Duplicate node IDs | Merge compatible information; flag conflicts |
| Duplicate edges | Deduplicate identical relationships |
| Missing edge endpoints | Reject/flag invalid edge; do not create fake nodes |
| Unknown node/edge type | Reject invalid record |
| Self-referencing edge | Permit when relationship is legitimate |
| Cycles | Permit; real code can have cycles and recursion |
| Missing optional metadata | Permit |
| Invalid individual record | Skip and record a diagnostic |

Cycles are valid graph data. Traversal and connection lookup must be cycle-safe and must not loop indefinitely.

## 6. Graph Construction Ownership

Graph Engine owns construction and normalization.

- Upstream capabilities produce their own analysis-domain results.
- Graph Engine consumes those results and maps them into the standardized graph model.
- Graph Engine validates, normalizes, deduplicates, merges compatible data, and indexes the graph.
- Capability packages do not depend on the Graph Engine's internal graph model.

This preserves modularity and prevents graph-model changes from requiring graph-specific dependencies inside every analysis capability.

## 7. Partial Graph Generation

Graph generation supports partial input/results.

- Completed capabilities contribute their valid results.
- Partial capabilities contribute the valid data they produced.
- Failed capabilities contribute no data unless valid output was already produced and retained.
- Missing relationships are not invented.
- Graph-level status and partial reasons communicate incompleteness.

A capability failure should not automatically invalidate graph information contributed by other capabilities.

## 8. Graph Generation Strategy

V1 uses a **full graph rebuild** whenever graph generation is required.

Graph generation is needed when:

- No graph exists for the analysis result.
- The retained graph is missing, stale, or invalid.
- A new analysis result is produced.
- Explicit graph regeneration is requested.

Graph retrieval, page revisits, and expansion/connection requests must reuse the retained graph and must not rerun the full analysis pipeline or rebuild the graph unnecessarily.

Incremental graph updates are deferred.

## 9. Graph Engine API Scope

The initial API consists of four operations:

```ts
interface GraphEngine {
  buildGraph(input: GraphBuildInput): GraphResult;

  getGraph(): GraphResult | null;

  getNode(nodeId: string): GraphNode | null;

  getConnections(nodeId: string): GraphConnections;
}
```

Responsibilities:

- `buildGraph()`: construct, validate, normalize, deduplicate, and index the graph.
- `getGraph()`: retrieve the retained graph.
- `getNode()`: retrieve a node by ID.
- `getConnections()`: retrieve the immediate incoming/outgoing connections of a node.

The Orchestrator determines when these operations are called. Advanced graph queries, pathfinding, configurable traversal, and query languages are not part of V1.

## 10. Graph Representation and Indexes

The primary representation is flat collections:

```ts
interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  metadata: GraphMetadata;
}
```

Indexes are maintained in working memory for efficient access:

- `nodesById`
- `edgesById`
- `outgoingEdges`
- `incomingEdges`
- `nodesByFile`

The flat graph remains authoritative. Indexes are derived structures used to accelerate retrieval and connection lookups.

## 11. Persistence and Index Lifecycle

Persist graph data (nodes, edges, metadata) with the Analysis Result. Do not persist the in-memory indexes for V1.

When graph data is loaded into the Graph Engine's working state, reconstruct indexes from the persisted graph. This keeps storage portable and avoids serialized-index consistency problems.

Lifecycle:

```text
Persisted Graph Data (nodes, edges, metadata)
                    |
                    v
             Load Graph Data
                    |
                    v
             Rebuild Indexes
                    |
                    v
       Working Graph Ready for Queries
```

## 12. Relationship Provenance

Graph relationships retain provenance/supporting evidence where available, such as:

- Originating capability (e.g. Symbol Resolution, Framework Adapters, Execution Flow).
- Evidence type that established the relationship.
- Source location of the evidence.

Provenance is backend data for traceability, debugging, and evaluating graph accuracy. UI display is deferred.

## 13. Graph-Level Metadata

The graph result retains metadata:

```ts
interface GraphMetadata {
  graphId: string;
  analysisId: string;
  status: "complete" | "partial";
  generatedAt: string;
  nodeCount: number;
  edgeCount: number;
  version: number;
  partialReasons?: string[];
}
```

- `graphId`: identity of this generated graph.
- `analysisId`: analysis result this graph belongs to.
- `status`: complete or partial.
- `generatedAt`: graph generation completion time.
- `nodeCount` / `edgeCount`: unique retained counts.
- `version`: graph schema version, not application release version.
- `partialReasons`: reasons for incompleteness when partial.

## 14. Input Contract

The Orchestrator assembles a dedicated `GraphBuildInput` and passes it to Graph Engine. Graph Engine does not need the entire Engine `AnalysisContext`.

The input contains repository information, relevant capability outputs, and capability statuses needed for graph construction and partial-graph handling.

Illustrative shape (to be refined alongside the actual contracts of preceding LLDs):

```ts
interface GraphBuildInput {
  repository: RepositoryInfo;
  scanner: ScannerResult;
  staticAnalysis?: StaticAnalysisResult;
  symbolResolution?: SymbolResolutionResult;
  frameworkAdapters?: FrameworkAdapterResult;
  executionFlow?: ExecutionFlowResult;
  capabilityStatuses: CapabilityStatusMap;
}
```

This is an illustrative contract; exact property types/names should align with the finalized contracts of upstream packages. Orchestrator remains the integration layer.

## 15. Error Handling

| Error | Behavior |
|---|---|
| Missing capability result | Build from remaining available results |
| Partial capability output | Use valid output; mark graph partial |
| Invalid individual node/edge | Skip record and add diagnostic |
| Duplicate/conflicting records | Deduplicate or flag conflict |
| Fatal graph-construction failure | Return graph-generation failure |
| Index-construction failure | Graph not ready for retrieval; return failure |

Recoverable graph errors should not crash the entire repository analysis. If graph generation fails, unrelated analysis results remain valid and retainable.

## 16. V1 Scope

### Included

- Unified graph construction.
- Capability-output mapping/normalization.
- Node/edge validation and integrity checks.
- Deduplication and compatible merging.
- Partial graph generation.
- Relationship provenance.
- Graph-level metadata and diagnostics.
- In-memory lookup indexes.
- Graph retention with Analysis Result.
- Graph retrieval, node retrieval, immediate connections.
- Full graph rebuild when generation/regeneration is required.

### Deferred

- Graph visualization and layout.
- UI expansion and click behavior.
- Expansion priority (same-file, downstream, sideways).
- Frontend interaction, animation, zoom, and presentation.
- Advanced graph query APIs, pathfinding, traversal controls.
- Incremental graph updates.
- Dedicated graph database.
- Graph filtering and configurable expansion rules.

## 17. Pending Note — UI Expansion Behavior

The prior discussion proposed an expansion priority of same-file connections first, then downstream dependencies, then sideways connections. This is **not finalized** and is **not a Graph Engine requirement**.

Revisit this in the UI/Visualization LLD. The Graph Engine provides graph data and immediate connection retrieval without imposing UI-specific expansion priority.

## 18. Decision Summary

| # | Decision | V1 outcome |
|---|---|---|
| 7 | Node and edge types | TypeScript string unions |
| 8 | Node and edge structure | Standard fields + controlled optional metadata |
| 9 | Integrity and validation | Validate, deduplicate, merge compatible data, preserve valid cycles |
| 10 | Lookup performance | In-memory indexes |
| 11 | Expansion amount | One-level/immediate connections only; no automatic deeper traversal |
| 12 | Expansion priority | UI behavior deferred; engine does not enforce same-file/downstream/sideways priority |
| 13 | Construction ownership | Graph Engine owns graph mapping and construction |
| 14 | Incomplete analysis | Generate partial graph from available valid results |
| 15 | Rebuild strategy | Full rebuild when graph generation/regeneration is needed |
| 16 | Engine operations | `buildGraph`, `getGraph`, `getNode`, `getConnections` |
| 17 | Representation | Flat nodes and edges with indexes |
| 18 | Provenance | Retain relationship origin and evidence |
| 19 | Graph metadata | Identity, analysis association, status, timestamp, counts, schema version, partial reasons |
| 20 | Persistence/index lifecycle | Persist graph data; rebuild indexes when loaded |
| 21 | Input contract | Dedicated `GraphBuildInput` assembled by Orchestrator |
| 22 | Error handling | Recoverable errors produce diagnostics; fatal build/index errors fail graph generation |
| 23 | Scope boundary | Backend engine now; UI and advanced graph features deferred |

---

**End of LLD #7 — Graph Engine**
