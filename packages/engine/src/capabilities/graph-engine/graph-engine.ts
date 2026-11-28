import type { GraphResult, GraphNode, GraphConnections, GraphData } from './graph.types';
import type { GraphIndexer } from './graph-indexer';

export class GraphEngine {
  private currentGraph: GraphData | null = null;
  private indexer: GraphIndexer | null = null;

  setGraph(graph: GraphData, indexer: GraphIndexer): void {
    this.currentGraph = graph;
    this.indexer = indexer;
  }

  getGraph(): GraphData | null {
    return this.currentGraph;
  }

  getNode(nodeId: string): GraphNode | null {
    return this.indexer ? this.indexer.getNode(nodeId) : null;
  }

  getConnections(nodeId: string): GraphConnections | null {
    return this.indexer ? this.indexer.getConnections(nodeId) : null;
  }
}
