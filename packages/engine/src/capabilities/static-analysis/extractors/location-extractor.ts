import type Parser from 'web-tree-sitter';
import type { SourceLocation } from '../static-analysis.types.ts';

/**
 * Handles consistent source location and range mapping across AST nodes.
 * Standardizes:
 * - 1-based line numbers (standard for IDEs, editors, and humans).
 * - 0-based column numbers.
 * - Start and end character/byte offsets.
 * - Hierarchy mapping (identifying which declaration encloses a call site or nested node).
 */
export class LocationExtractor {
  /**
   * Extracts standardized SourceLocation from a Tree-sitter SyntaxNode.
   */
  static extractFromNode(node: Parser.SyntaxNode): SourceLocation {
    return {
      startLine: node.startPosition.row + 1,
      startColumn: node.startPosition.column,
      endLine: node.endPosition.row + 1,
      endColumn: node.endPosition.column,
      startOffset: node.startIndex,
      endOffset: node.endIndex
    };
  }

  /**
   * Formats a location into a readable string (e.g. "src/auth.ts:12:0-25:1" or "12:0-25:1").
   */
  static format(loc: SourceLocation, filePath?: string): string {
    const range = `${loc.startLine}:${loc.startColumn}-${loc.endLine}:${loc.endColumn}`;
    return filePath ? `${filePath}:${range}` : range;
  }

  /**
   * Checks whether the `parent` location completely encloses the `child` location.
   */
  static contains(parent: SourceLocation, child: SourceLocation): boolean {
    // Parent starts before or at child start
    const startsBefore =
      parent.startLine < child.startLine ||
      (parent.startLine === child.startLine && parent.startColumn <= child.startColumn);

    // Parent ends after or at child end
    const endsAfter =
      parent.endLine > child.endLine ||
      (parent.endLine === child.endLine && parent.endColumn >= child.endColumn);

    return startsBefore && endsAfter;
  }

  /**
   * Checks whether a specific line and column is inside the location.
   */
  static containsPosition(loc: SourceLocation, line: number, column: number): boolean {
    if (line < loc.startLine || line > loc.endLine) return false;
    if (line === loc.startLine && column < loc.startColumn) return false;
    if (line === loc.endLine && column > loc.endColumn) return false;
    return true;
  }

  /**
   * Given a list of items with locations (such as functions or classes),
   * finds the most specific (tightest) item enclosing the target location.
   */
  static findEnclosing<T extends { location: SourceLocation }>(
    candidates: T[],
    target: SourceLocation
  ): T | undefined {
    let bestMatch: T | undefined = undefined;
    let smallestSpan = Infinity;

    for (const candidate of candidates) {
      if (this.contains(candidate.location, target)) {
        // Compute span length to prefer smaller, inner functions over outer functions
        const span =
          (candidate.location.endOffset && candidate.location.startOffset)
            ? candidate.location.endOffset - candidate.location.startOffset
            : (candidate.location.endLine - candidate.location.startLine) * 1000 +
              (candidate.location.endColumn - candidate.location.startColumn);

        if (span < smallestSpan) {
          smallestSpan = span;
          bestMatch = candidate;
        }
      }
    }

    return bestMatch;
  }
}
