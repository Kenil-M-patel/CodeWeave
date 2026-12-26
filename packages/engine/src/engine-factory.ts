import type { EngineConfig } from './config/engine-config';
import { getDefaultEngineConfig } from './config/default-config';
import { validateEngineConfig } from './config/config-validator';
import { Engine } from './engine';
import { ProgressReporter } from './shared/progress-reporter';
import { AnalysisPipeline } from './pipeline/pipeline';
import { StageRunner } from './pipeline/stage-runner';
import { AnalysisOrchestrator } from './orchestration/orchestrator';
import { ComponentRegistry } from './orchestration/component-registry';

// Capabilities
import { RepositoryScanner } from './capabilities/repository-scanner/scanner';
import { StaticAnalyzer } from './capabilities/static-analysis/static-analyzer';
import { SymbolResolver } from './capabilities/symbol-resolution/symbol-resolver';
import { FrameworkAdapterRunner } from './capabilities/framework-adapters/framework-adapter-runner';
import { ExecutionFlowAnalyzer } from './capabilities/execution-flow/execution-flow-analyzer';
import { GraphBuilder } from './capabilities/graph-engine/graph-builder';
import { GraphEngine } from './capabilities/graph-engine/graph-engine';
import { KnowledgeIndexer } from './capabilities/knowledge-indexing/knowledge-indexer';
import { Retriever } from './capabilities/retrieval/retriever';

// Stages
import { RepositoryScanStage } from './stages/repository-scan.stage';
import { StaticAnalysisStage } from './stages/static-analysis.stage';
import { SymbolResolutionStage } from './stages/symbol-resolution.stage';
import { FrameworkAnalysisStage } from './stages/framework-analysis.stage';
import { ExecutionFlowStage } from './stages/execution-flow.stage';
import { GraphBuildStage } from './stages/graph-build.stage';
import { KnowledgeIndexingStage } from './stages/knowledge-indexing.stage';
import { RetrievalStage } from './stages/retrieval.stage';
import { EngineError } from './shared/errors';

export function createEngine(config?: EngineConfig): Engine {
  const mergedConfig = { ...getDefaultEngineConfig(), ...config };
  const validation = validateEngineConfig(mergedConfig);
  if (!validation.valid) {
    throw new EngineError(`Invalid engine configuration: ${validation.errors.join(', ')}`, 'INVALID_CONFIG');
  }

  const reporter = new ProgressReporter();
  const registry = new ComponentRegistry();

  // Instantiate capability subsystems
  const scanner = new RepositoryScanner(mergedConfig.repository);
  const analyzer = new StaticAnalyzer();
  const resolver = new SymbolResolver();
  const frameworkRunner = new FrameworkAdapterRunner();
  const flowAnalyzer = new ExecutionFlowAnalyzer();
  const graphBuilder = new GraphBuilder();
  const graphEngine = new GraphEngine();
  const indexer = new KnowledgeIndexer();
  const retriever = new Retriever();

  registry.register('scanner', scanner);
  registry.register('analyzer', analyzer);
  registry.register('resolver', resolver);
  registry.register('frameworkRunner', frameworkRunner);
  registry.register('flowAnalyzer', flowAnalyzer);
  registry.register('graphBuilder', graphBuilder);
  registry.register('graphEngine', graphEngine);
  registry.register('indexer', indexer);
  registry.register('retriever', retriever);

  // Wire pipeline stages
  const stages = [
    new RepositoryScanStage(scanner),
    new StaticAnalysisStage(analyzer),
    new SymbolResolutionStage(resolver),
    new FrameworkAnalysisStage(frameworkRunner),
    new ExecutionFlowStage(flowAnalyzer),
    new GraphBuildStage(graphBuilder),
    new KnowledgeIndexingStage(indexer),
    new RetrievalStage(retriever)
  ];

  const stageRunner = new StageRunner(reporter);
  const pipeline = new AnalysisPipeline(stages, stageRunner);
  const orchestrator = new AnalysisOrchestrator(mergedConfig, pipeline, reporter);

  return new Engine(orchestrator, reporter, scanner, graphEngine, retriever);
}

/**
 * Standalone convenience function to run only the Repository Scanner
 * without needing to configure or instantiate a full Engine pipeline.
 */
export async function scanRepository(
  repositoryPath: string,
  config?: import('./capabilities/repository-scanner/scanner.types').ScannerConfig,
  signal?: AbortSignal
): Promise<import('./capabilities/repository-scanner/scanner.types').ScanResult> {
  const scanner = new RepositoryScanner(config);
  return scanner.scan(repositoryPath, signal);
}

