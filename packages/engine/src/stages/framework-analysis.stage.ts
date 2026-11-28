import type { PipelineStage } from '../pipeline/pipeline-stage';
import type { AnalysisContext } from '../contracts/analysis-context';
import type { FrameworkAdapterRunner } from '../capabilities/framework-adapters/framework-adapter-runner';
import type { StaticAnalysisResult } from '../capabilities/static-analysis/static-analysis.types';
import type { SymbolResolutionResult } from '../capabilities/symbol-resolution/symbol-resolution.types';
import type { ScanResult } from '../capabilities/repository-scanner/scanner.types';

export class FrameworkAnalysisStage implements PipelineStage {
  readonly id = 'framework-analysis';
  readonly name = 'Framework Adapters';
  readonly dependencies = ['symbol-resolution'];

  constructor(private runner: FrameworkAdapterRunner) {}

  async execute(context: AnalysisContext): Promise<void> {
    const scan = context.scanResult as ScanResult | undefined;
    const staticResult = context.staticAnalysisResult as StaticAnalysisResult;
    const symbols = context.symbolResolutionResult as SymbolResolutionResult;

    const primaryWorkspace = scan?.workspaces[0] ?? { path: context.request.repositoryPath, packagePath: '' };
    context.frameworkAdapterResult = await this.runner.runAdapters({
      workspace: primaryWorkspace,
      staticAnalysis: staticResult,
      symbols
    });
  }
}
