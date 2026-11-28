import type { PipelineStage } from '../pipeline/pipeline-stage';
import type { AnalysisContext } from '../contracts/analysis-context';
import type { SymbolResolver } from '../capabilities/symbol-resolution/symbol-resolver';
import type { StaticAnalysisResult } from '../capabilities/static-analysis/static-analysis.types';
import type { ScanResult } from '../capabilities/repository-scanner/scanner.types';

export class SymbolResolutionStage implements PipelineStage {
  readonly id = 'symbol-resolution';
  readonly name = 'Symbol Resolution';
  readonly dependencies = ['static-analysis'];

  constructor(private resolver: SymbolResolver) {}

  async execute(context: AnalysisContext): Promise<void> {
    const staticResult = context.staticAnalysisResult as StaticAnalysisResult;
    const scan = context.scanResult as ScanResult | undefined;
    context.symbolResolutionResult = await this.resolver.resolve(
      staticResult,
      scan?.workspaces ?? [],
      context.signal
    );
  }
}
