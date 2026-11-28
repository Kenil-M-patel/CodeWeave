export interface EmbeddingProvider {
  generateEmbeddings(texts: string[]): Promise<number[][]>;
}

export class LocalEmbeddingProvider implements EmbeddingProvider {
  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    return texts.map(() => []);
  }
}
