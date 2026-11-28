import type { CodeChunk } from '../knowledge-indexing/indexing.types';

export interface SearchQuery {
  query: string;
  limit?: number;
  filter?: Record<string, unknown>;
}

export interface SearchResult {
  chunk: CodeChunk;
  score: number;
}
