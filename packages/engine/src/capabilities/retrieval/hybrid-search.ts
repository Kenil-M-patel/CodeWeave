import type { SearchQuery, SearchResult } from './retrieval.types';

export class HybridSearch {
  async execute(query: SearchQuery): Promise<SearchResult[]> {
    return [];
  }
}
