export interface CodeChunk {
  id: string;
  filePath: string;
  content: string;
  symbolId?: string;
  startLine: number;
  endLine: number;
  metadata: Record<string, unknown>;
  embedding?: number[];
}

export interface KnowledgeIndexResult {
  totalChunks: number;
  embeddedChunks: number;
}
