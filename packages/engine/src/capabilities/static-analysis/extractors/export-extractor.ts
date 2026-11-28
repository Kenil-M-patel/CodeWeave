import type { NormalizedNode } from '../normalization/syntax-normalizer';
import type { SyntaxExport } from '../static-analysis.types';

export class ExportExtractor {
  extract(root: NormalizedNode, filePath: string): SyntaxExport[] {
    return [];
  }
}
