import type { GraphData, GraphNode, GraphEdge, GraphConnections } from './graph.types';

export class GraphIndexer {
  private nodesById = new Map<string, GraphNode>();
  private outgoingEdges = new Map<string, GraphEdge[]>();
  private incomingEdges = new Map<string, GraphEdge[]>();

  index(data: GraphData): void {
    this.nodesById.clear();
    this.outgoingEdges.clear();
    this.incomingEdges.clear();

    for (const node of data.nodes) {
      this.nodesById.set(node.id, node);
    }
    for (const edge of data.edges) {
      const outList = this.outgoingEdges.get(edge.source) ?? [];
      outList.push(edge);
      this.outgoingEdges.set(edge.source, outList);

      const inList = this.incomingEdges.get(edge.target) ?? [];
      inList.push(edge);
      this.incomingEdges.set(edge.target, inList);
    }
  }

  getNode(nodeId: string): GraphNode | null {
    return this.nodesById.get(nodeId) ?? null;
  }

  getConnections(nodeId: string): GraphConnections | null {
    const node = this.getNode(nodeId);
    if (!node) return null;
    return {
      node,
      incoming: this.incomingEdges.get(nodeId) ?? [],
      outgoing: this.outgoingEdges.get(nodeId) ?? []
    };
  }
}
