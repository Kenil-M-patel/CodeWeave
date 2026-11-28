export type EngineEventType =
  | 'analysis:started'
  | 'analysis:progress'
  | 'analysis:completed'
  | 'analysis:failed'
  | 'analysis:cancelled'
  | 'stage:started'
  | 'stage:progress'
  | 'stage:completed'
  | 'stage:skipped'
  | 'stage:failed';

export interface EngineEvent {
  type: EngineEventType;
  runId: string;
  timestamp: Date;
  stageId?: string;
  progressPercent?: number;
  message?: string;
  data?: unknown;
}
