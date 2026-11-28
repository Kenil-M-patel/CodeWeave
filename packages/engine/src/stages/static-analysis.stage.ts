import type { PipelineStage } from '../pipeline/pipeline-stage.ts';
import type { AnalysisContext } from '../contracts/analysis-context.ts';
import type { StaticAnalyzer } from '../capabilities/static-analysis/static-analyzer.ts';
import type { ScanResult } from '../capabilities/repository-scanner/scanner.types.ts';

export class StaticAnalysisStage implements PipelineStage {
  readonly id = 'static-analysis';
  readonly name = 'Static Analysis';
  readonly dependencies = ['repository-scan'];

  constructor(private analyzer: StaticAnalyzer) {}

  async execute(context: AnalysisContext): Promise<void> {
    const scan = context.scanResult as ScanResult | undefined;
    const files = scan?.files ?? [];

    const result = await this.analyzer.analyzeFiles(files, context.signal);
    context.staticAnalysisResult = result;

    // Forward any static analysis diagnostics to the global analysis context
    if (result.diagnostics.length > 0) {
      for (const diag of result.diagnostics) {
        context.diagnostics.push({
          stageId: this.id,
          code: 'STATIC_ANALYSIS_DIAGNOSTIC',
          message: diag.message,
          severity: diag.severity,
          filePath: diag.filePath
        });
      }
    }
  }
}

