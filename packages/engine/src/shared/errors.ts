export class EngineError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: unknown,
    public override readonly cause?: unknown
  ) {
    super(message);
    this.name = 'EngineError';
  }
}

export class StageExecutionError extends EngineError {
  constructor(
    public readonly stageId: string,
    message: string,
    details?: unknown,
    cause?: unknown
  ) {
    super(message, `STAGE_ERROR_${stageId.toUpperCase()}`, details, cause);
    this.name = 'StageExecutionError';
  }
}
