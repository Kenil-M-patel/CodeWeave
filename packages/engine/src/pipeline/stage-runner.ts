import type { PipelineStage } from './pipeline-stage';
import type { AnalysisContext } from '../contracts/analysis-context';
import type { ProgressReporter } from '../shared/progress-reporter';
import { StageExecutionError } from '../shared/errors';
import { throwIfCancelled } from '../shared/cancellation';

export class StageRunner {
  constructor(private reporter: ProgressReporter) {}

  async run(stage: PipelineStage, context: AnalysisContext): Promise<void> {
    throwIfCancelled(context.signal);
    const startedAt = new Date();

    context.stageStates.set(stage.id, {
      stageId: stage.id,
      name: stage.name,
      status: 'running',
      startedAt
    });

    this.reporter.report({
      type: 'stage:started',
      runId: context.runId,
      timestamp: startedAt,
      stageId: stage.id,
      message: `Starting ${stage.name}`
    });

    try {
      await stage.execute(context);
      const completedAt = new Date();
      const durationMs = completedAt.getTime() - startedAt.getTime();

      context.stageStates.set(stage.id, {
        stageId: stage.id,
        name: stage.name,
        status: 'completed',
        startedAt,
        completedAt,
        durationMs
      });

      this.reporter.report({
        type: 'stage:completed',
        runId: context.runId,
        timestamp: completedAt,
        stageId: stage.id,
        message: `Completed ${stage.name} in ${durationMs}ms`
      });
    } catch (err: unknown) {
      const failedAt = new Date();
      context.stageStates.set(stage.id, {
        stageId: stage.id,
        name: stage.name,
        status: 'failed',
        startedAt,
        completedAt: failedAt,
        error: err instanceof Error ? err : new Error(String(err))
      });

      this.reporter.report({
        type: 'stage:failed',
        runId: context.runId,
        timestamp: failedAt,
        stageId: stage.id,
        message: `Failed ${stage.name}: ${err instanceof Error ? err.message : String(err)}`
      });

      throw new StageExecutionError(stage.id, `Stage ${stage.name} failed`, undefined, err);
    }
  }
}
