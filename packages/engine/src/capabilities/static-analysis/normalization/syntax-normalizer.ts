import type { ParsedAst } from '../parser/parser-adapter';

export interface NormalizedNode {
  type: string;
  children: NormalizedNode[];
  raw?: unknown;
}

export class SyntaxNormalizer {
  normalize(ast: ParsedAst): NormalizedNode {
    return { type: 'program', children: [] };
  }
}
