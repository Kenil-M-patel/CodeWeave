import type { AnalysisOptions } from '../contracts/analysis-request';
import type { AnalysisResult } from '../contracts/analysis-result';
import type { AnalysisContext } from '../contracts/analysis-context';
import type { EngineConfig } from '../config/engine-config';
import type { ProgressReporter } from '../shared/progress-reporter';
import type { AnalysisPipeline } from '../pipeline/pipeline';

export class AnalysisOrchestrator {
  constructor(
    private config: EngineConfig,
    private pipeline: AnalysisPipeline,
    private reporter: ProgressReporter
  ) {}

  async run(options: AnalysisOptions): Promise<AnalysisResult> {
    const runId = `run-${Date.now()}`;
    const startedAt = new Date();

    const context: AnalysisContext = {
      runId,
      request: options,
      startedAt,
      signal: options.signal,
      stageStates: new Map(),
      diagnostics: []
    };

    this.reporter.report({
      type: 'analysis:started',
      runId,
      timestamp: startedAt,
      message: `Analysis started for ${options.repositoryPath}`
    });

    try {
      await this.pipeline.execute(context);
      const completedAt = new Date();
      const durationMs = completedAt.getTime() - startedAt.getTime();

      const totalFilesDiscovered = context.scanResult?.files.length ?? 0;
      const totalFilesAnalyzed = context.staticAnalysisResult?.totalFilesAnalyzed ?? 0;
      const totalSymbolsIndexed = context.staticAnalysisResult?.totalDeclarations ?? 0;

      const result: AnalysisResult = {
        runId,
        status: 'completed',
        request: options,
        diagnostics: context.diagnostics,
        scan: context.scanResult,
        staticAnalysis: context.staticAnalysisResult,
        summary: {
          runId,
          status: 'completed',
          startedAt,
          completedAt,
          durationMs,
          totalFilesDiscovered,
          totalFilesAnalyzed,
          totalSymbolsIndexed,
          totalGraphNodes: 0,
          totalGraphEdges: 0
        }
      };

      this.reporter.report({
        type: 'analysis:completed',
        runId,
        timestamp: completedAt,
        message: 'Analysis completed successfully'
      });

      return result;
    } catch (err: unknown) {
      this.reporter.report({
        type: 'analysis:failed',
        runId,
        timestamp: new Date(),
        message: err instanceof Error ? err.message : String(err)
      });
      throw err;
    }
  }
}
