import type { EngineEvent } from '../contracts/events';

export type EventListener = (event: EngineEvent) => void;

export class ProgressReporter {
  private listeners: Set<EventListener> = new Set();

  subscribe(listener: EventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  report(event: EngineEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch {
        // Prevent listener failures from terminating analysis
      }
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
