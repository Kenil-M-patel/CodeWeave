import type { AnalysisContext } from '../contracts/analysis-context';

export interface PipelineStage {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly dependencies?: string[];

  execute(context: AnalysisContext): Promise<void>;
}
