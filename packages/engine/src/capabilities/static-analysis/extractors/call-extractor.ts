import type { NormalizedNode } from '../normalization/syntax-normalizer.ts';
import type { SyntaxCallSite, SyntaxDeclaration } from '../static-analysis.types.ts';
import { LocationExtractor } from './location-extractor.ts';

/**
 * Extracts call sites and associates each call with its enclosing function or method declaration.
 */
export class CallExtractor {
  extract(
    root: NormalizedNode,
    filePath: string,
    declarations: SyntaxDeclaration[]
  ): SyntaxCallSite[] {
    const callSites: SyntaxCallSite[] = [];
    this.collectCalls(root, filePath, declarations, callSites);
    return callSites;
  }

  private collectCalls(
    node: NormalizedNode,
    filePath: string,
    declarations: SyntaxDeclaration[],
    results: SyntaxCallSite[]
  ): void {
    if (node.type === 'call' && node.name) {
      const cleanPath = filePath.replace(/\\/g, '/');
      const id = `call:${cleanPath}:${node.location.startLine}:${node.location.startColumn}`;

      // Use LocationExtractor to find the tightest enclosing function/method
      const enclosing = LocationExtractor.findEnclosing(declarations, node.location);

      results.push({
        id,
        enclosingDeclarationId: enclosing?.id,
        calleeName: node.name,
        receiver: node.attributes?.receiver as string | undefined,
        isMethodCall: Boolean(node.attributes?.isMethodCall),
        argumentCount: Number(node.attributes?.argumentCount ?? 0),
        location: node.location
      });
    }

    for (const child of node.children) {
      this.collectCalls(child, filePath, declarations, results);
    }
  }
}
