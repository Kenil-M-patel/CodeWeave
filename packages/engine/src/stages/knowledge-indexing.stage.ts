import type { PipelineStage } from '../pipeline/pipeline-stage';
import type { AnalysisContext } from '../contracts/analysis-context';
import type { KnowledgeIndexer } from '../capabilities/knowledge-indexing/knowledge-indexer';
import type { GraphResult } from '../capabilities/graph-engine/graph.types';

export class KnowledgeIndexingStage implements PipelineStage {
  readonly id = 'knowledge-indexing';
  readonly name = 'Knowledge Indexing';
  readonly dependencies = ['graph-build'];

  constructor(private indexer: KnowledgeIndexer) {}

  async execute(context: AnalysisContext): Promise<void> {
    const graphRes = context.graphResult as GraphResult | undefined;
    if (graphRes) {
      context.knowledgeIndexResult = await this.indexer.index(graphRes.data, context.signal);
    }
  }
}
