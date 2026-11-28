import type { EngineConfig } from '../config/engine-config';
import type { AnalysisOptions } from '../contracts/analysis-request';

export interface AnalysisPlan {
  stageIds: string[];
}

export function createAnalysisPlan(config: EngineConfig, options: AnalysisOptions): AnalysisPlan {
  const stageIds: string[] = ['repository-scan', 'static-analysis'];

  if (config.stages?.runSymbolResolution !== false) {
    stageIds.push('symbol-resolution');
  }
  if (config.stages?.runFrameworkAdapters !== false) {
    stageIds.push('framework-analysis');
  }
  if (config.stages?.runExecutionFlow !== false) {
    stageIds.push('execution-flow');
  }
  if (config.stages?.buildGraph !== false) {
    stageIds.push('graph-build');
  }
  if (options.enableIndexing || config.stages?.runKnowledgeIndexing) {
    stageIds.push('knowledge-indexing');
  }

  return { stageIds };
}
