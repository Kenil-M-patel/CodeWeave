export type GraphNodeType =
  | 'module'
  | 'file'
  | 'class'
  | 'function'
  | 'method'
  | 'route'
  | 'worker';

export type GraphEdgeType =
  | 'contains'
  | 'calls'
  | 'imports'
  | 'depends_on'
  | 'routes_to'
  | 'triggers';

export interface GraphNode {
  id: string;
  type: GraphNodeType;
  name: string;
  filePath?: string;
  metadata?: Record<string, unknown>;
}

export interface GraphEdge {
  id: string;
  type: GraphEdgeType;
  source: string;
  target: string;
  metadata?: Record<string, unknown>;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface GraphConnections {
  node: GraphNode;
  incoming: GraphEdge[];
  outgoing: GraphEdge[];
}

export interface GraphResult {
  graphId: string;
  status: 'complete' | 'partial';
  data: GraphData;
  nodeCount: number;
  edgeCount: number;
}
