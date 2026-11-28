import type { AnalysisOptions } from './contracts/analysis-request';
import type { AnalysisResult } from './contracts/analysis-result';
import type { AnalysisOrchestrator } from './orchestration/orchestrator';
import type { ProgressReporter, EventListener } from './shared/progress-reporter';
import type { GraphEngine } from './capabilities/graph-engine/graph-engine';
import type { Retriever } from './capabilities/retrieval/retriever';
import { EngineError } from './shared/errors';

export class Engine {
  private isDisposed = false;

  constructor(
    private orchestrator: AnalysisOrchestrator,
    private reporter: ProgressReporter,
    public readonly graph: GraphEngine,
    public readonly retrieval: Retriever
  ) {}

  async analyze(options: AnalysisOptions): Promise<AnalysisResult> {
    if (this.isDisposed) {
      throw new EngineError('Engine is disposed and cannot accept new analysis requests', 'ENGINE_DISPOSED');
    }
    return this.orchestrator.run(options);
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
