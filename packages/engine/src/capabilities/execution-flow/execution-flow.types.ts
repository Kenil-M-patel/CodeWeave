export interface ExecutionStep {
  stepIndex: number;
  callerSymbolId: string;
  calleeSymbolId: string;
  callType: 'direct' | 'method' | 'variable' | 'callback';
}

export interface ExecutionFlowPath {
  id: string;
  entryPointType: 'http_route' | 'worker_job' | 'cron' | 'standalone';
  entryPointIdentifier: string;
  steps: ExecutionStep[];
}

export interface ExecutionFlowResult {
  paths: ExecutionFlowPath[];
  standaloneChains: ExecutionStep[][];
  detectedCycles: string[][];
}
