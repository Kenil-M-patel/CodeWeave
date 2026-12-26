import type { AnalysisOptions } from './contracts/analysis-request';
import type { AnalysisResult } from './contracts/analysis-result';
import type { AnalysisOrchestrator } from './orchestration/orchestrator';
import type { ProgressReporter, EventListener } from './shared/progress-reporter';
import type { RepositoryScanner } from './capabilities/repository-scanner/scanner';
import type { ScanResult, ScannerConfig } from './capabilities/repository-scanner/scanner.types';
import type { GraphEngine } from './capabilities/graph-engine/graph-engine';
import type { Retriever } from './capabilities/retrieval/retriever';
import { EngineError } from './shared/errors';

export class Engine {
  private isDisposed = false;

  constructor(
    private orchestrator: AnalysisOrchestrator,
    private reporter: ProgressReporter,
    public readonly scanner: RepositoryScanner,
    public readonly graph: GraphEngine,
    public readonly retrieval: Retriever
  ) {}

  /**
   * Run the complete multi-stage analysis pipeline (Scanner -> Static Analysis -> etc.)
   */
  async analyze(options: AnalysisOptions): Promise<AnalysisResult> {
    if (this.isDisposed) {
      throw new EngineError('Engine is disposed and cannot accept new analysis requests', 'ENGINE_DISPOSED');
    }
    return this.orchestrator.run(options);
  }

  /**
   * Run the scanner independently without executing the rest of the analysis pipeline.
   * Discovers files, ignores, sizes, and monorepo workspaces.
   */
  async scan(repositoryPath: string, signal?: AbortSignal): Promise<ScanResult> {
    if (this.isDisposed) {
      throw new EngineError('Engine is disposed and cannot accept new scan requests', 'ENGINE_DISPOSED');
    }
    return this.scanner.scan(repositoryPath, signal);
  }

  onEvent(listener: EventListener): () => void {
    return this.reporter.subscribe(listener);
  }

  async dispose(): Promise<void> {
    if (this.isDisposed) return;
    this.isDisposed = true;
    this.reporter.clear();
  }
}

