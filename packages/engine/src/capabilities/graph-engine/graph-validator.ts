import type { GraphData } from './graph.types';

export class GraphValidator {
  validate(data: GraphData): { valid: boolean; errors: string[] } {
    return { valid: true, errors: [] };
  }
}
