import type { NormalizedNode } from '../normalization/syntax-normalizer';
import type { SyntaxImport } from '../static-analysis.types';

export class ImportExtractor {
  extract(root: NormalizedNode, filePath: string): SyntaxImport[] {
    return [];
  }
}
