import type { CodeChunk } from './indexing.types';

export class MetadataEnricher {
  enrich(chunks: CodeChunk[], context: Record<string, unknown>): CodeChunk[] {
    return chunks;
  }
}
