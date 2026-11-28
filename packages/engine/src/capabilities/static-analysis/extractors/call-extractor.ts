import type { NormalizedNode } from '../normalization/syntax-normalizer';
import type { SyntaxCallSite } from '../static-analysis.types';

export class CallExtractor {
  extract(root: NormalizedNode, filePath: string): SyntaxCallSite[] {
    return [];
  }
}
