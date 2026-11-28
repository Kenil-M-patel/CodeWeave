import type { PipelineStage } from '../pipeline/pipeline-stage';
import type { AnalysisContext } from '../contracts/analysis-context';
import type { StaticAnalyzer } from '../capabilities/static-analysis/static-analyzer';
import type { ScanResult } from '../capabilities/repository-scanner/scanner.types';

export class StaticAnalysisStage implements PipelineStage {
  readonly id = 'static-analysis';
  readonly name = 'Static Analysis';
  readonly dependencies = ['repository-scan'];

  constructor(private analyzer: StaticAnalyzer) {}

  async execute(context: AnalysisContext): Promise<void> {
    const scan = context.scanResult as ScanResult | undefined;
    const files = scan?.files ?? [];
    context.staticAnalysisResult = await this.analyzer.analyzeFiles(files, context.signal);
  }
}
