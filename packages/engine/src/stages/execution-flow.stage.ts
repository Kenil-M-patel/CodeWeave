import type { PipelineStage } from '../pipeline/pipeline-stage';
import type { AnalysisContext } from '../contracts/analysis-context';
import type { ExecutionFlowAnalyzer } from '../capabilities/execution-flow/execution-flow-analyzer';
import type { SymbolResolutionResult } from '../capabilities/symbol-resolution/symbol-resolution.types';
import type { FrameworkAdapterResult } from '../capabilities/framework-adapters/framework-adapter.types';

export class ExecutionFlowStage implements PipelineStage {
  readonly id = 'execution-flow';
  readonly name = 'Execution Flow';
  readonly dependencies = ['symbol-resolution'];

  constructor(private analyzer: ExecutionFlowAnalyzer) {}

  async execute(context: AnalysisContext): Promise<void> {
    const symbols = context.symbolResolutionResult as SymbolResolutionResult;
    const frameworks = context.frameworkAdapterResult as FrameworkAdapterResult | undefined;
    context.executionFlowResult = await this.analyzer.analyze(symbols, frameworks, context.signal);
  }
}
