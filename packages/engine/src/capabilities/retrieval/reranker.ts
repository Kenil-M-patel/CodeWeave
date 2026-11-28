import type { SearchResult } from './retrieval.types';

export class Reranker {
  rerank(results: SearchResult[]): SearchResult[] {
    return results;
  }
}
