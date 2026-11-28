import type { PipelineStage } from '../pipeline/pipeline-stage';
import type { AnalysisContext } from '../contracts/analysis-context';
import type { GraphBuilder } from '../capabilities/graph-engine/graph-builder';
import type { SymbolResolutionResult } from '../capabilities/symbol-resolution/symbol-resolution.types';
import type { ExecutionFlowResult } from '../capabilities/execution-flow/execution-flow.types';

export class GraphBuildStage implements PipelineStage {
  readonly id = 'graph-build';
  readonly name = 'Graph Engine';
  readonly dependencies = ['symbol-resolution'];

  constructor(private builder: GraphBuilder) {}

  async execute(context: AnalysisContext): Promise<void> {
    const symbols = context.symbolResolutionResult as SymbolResolutionResult | undefined;
    const flow = context.executionFlowResult as ExecutionFlowResult | undefined;
    context.graphResult = this.builder.build(symbols, flow);
  }
}
