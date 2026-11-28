import type { PipelineStage } from '../pipeline/pipeline-stage';
import type { AnalysisContext } from '../contracts/analysis-context';
import type { RepositoryScanner } from '../capabilities/repository-scanner/scanner';

export class RepositoryScanStage implements PipelineStage {
  readonly id = 'repository-scan';
  readonly name = 'Repository Scanner';

  constructor(private scanner: RepositoryScanner) {}

  async execute(context: AnalysisContext): Promise<void> {
    const result = await this.scanner.scan(context.request.repositoryPath, context.signal);
    context.scanResult = result;
  }
}
