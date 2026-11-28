import type { NormalizedNode } from '../normalization/syntax-normalizer';
import type { SyntaxDeclaration } from '../static-analysis.types';

export class DeclarationExtractor {
  extract(root: NormalizedNode, filePath: string): SyntaxDeclaration[] {
    return [];
  }
}
