import type { PipelineStage } from './pipeline-stage';
import type { AnalysisContext } from '../contracts/analysis-context';
import type { StageRunner } from './stage-runner';

export class AnalysisPipeline {
  constructor(
    private stages: PipelineStage[],
    private stageRunner: StageRunner
  ) {}

  async execute(context: AnalysisContext): Promise<void> {
    for (const stage of this.stages) {
      await this.stageRunner.run(stage, context);
    }
  }
}
