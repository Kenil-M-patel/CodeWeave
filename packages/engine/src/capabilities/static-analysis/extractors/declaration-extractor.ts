import type { NormalizedNode } from '../normalization/syntax-normalizer.ts';
import type { SyntaxDeclaration, DeclarationKind, SyntaxModifier } from '../static-analysis.types.ts';

/**
 * Extracts classes, functions, interfaces, type aliases, enums, variables, and class methods.
 */
export class DeclarationExtractor {
  extract(root: NormalizedNode, filePath: string): SyntaxDeclaration[] {
    const declarations: SyntaxDeclaration[] = [];
    this.collectDeclarations(root, filePath, declarations, false, undefined);
    return declarations;
  }

  private collectDeclarations(
    node: NormalizedNode,
    filePath: string,
    results: SyntaxDeclaration[],
    isParentExported: boolean,
    parentId?: string
  ): void {
    const isExported = isParentExported || node.type === 'export' || node.modifiers?.includes('export') || false;

    // Functions
    if (node.type === 'function' && node.name) {
      const id = this.createId(filePath, node.name, parentId);
      results.push({
        id,
        name: node.name,
        kind: 'function',
        isExported,
        isAsync: Boolean(node.attributes?.isAsync),
        isGenerator: Boolean(node.attributes?.isGenerator),
        modifiers: node.modifiers as SyntaxModifier[] | undefined,
        parentId,
        location: node.location
      });
      return;
    }

    // Classes
    if (node.type === 'class' && node.name) {
      const classId = this.createId(filePath, node.name, parentId);
      results.push({
        id: classId,
        name: node.name,
        kind: 'class',
        isExported,
        modifiers: node.modifiers as SyntaxModifier[] | undefined,
        parentId,
        location: node.location
      });

      // Extract methods, constructor, and fields inside this class
      for (const member of node.children) {
        if (member.type === 'method' || member.type === 'constructor' || member.type === 'property') {
          const memberName = member.name ?? (member.type === 'constructor' ? 'constructor' : '');
          if (memberName) {
            const memberId = this.createId(filePath, `${node.name}.${memberName}`);
            results.push({
              id: memberId,
              name: memberName,
              kind: member.type as DeclarationKind,
              isExported: false,
              isAsync: member.modifiers?.includes('async') || false,
              modifiers: member.modifiers as SyntaxModifier[] | undefined,
              parentId: classId,
              location: member.location
            });
          }
        }
      }
      return;
      return;
    }

    // Interfaces
    if (node.type === 'interface' && node.name) {
      const id = this.createId(filePath, node.name, parentId);
      results.push({
        id,
        name: node.name,
        kind: 'interface',
        isExported,
        location: node.location
      });
      return;
    }

    // Type Aliases
    if (node.type === 'typeAlias' && node.name) {
      const id = this.createId(filePath, node.name, parentId);
      results.push({
        id,
        name: node.name,
        kind: 'typeAlias',
        isExported,
        location: node.location
      });
      return;
    }

    // Enums
    if (node.type === 'enum' && node.name) {
      const id = this.createId(filePath, node.name, parentId);
      results.push({
        id,
        name: node.name,
        kind: 'enum',
        isExported,
        location: node.location
      });
      return;
    }

    // Variables (top-level or exported)
    if (node.type === 'variable') {
      for (const declarator of node.children) {
        if (declarator.name) {
          const id = this.createId(filePath, declarator.name, parentId);
          results.push({
            id,
            name: declarator.name,
            kind: 'variable',
            isExported,
            modifiers: node.modifiers as SyntaxModifier[] | undefined,
            location: declarator.location
          });
        }
      }
    }

    // Recurse down children (carrying export status if this node was an export wrapper)
    for (const child of node.children) {
      this.collectDeclarations(child, filePath, results, isExported, parentId);
    }
  }

  private createId(filePath: string, name: string, parentId?: string): string {
    const cleanPath = filePath.replace(/\\/g, '/');
    return parentId ? `${parentId}.${name}` : `decl:${cleanPath}:${name}`;
  }
}
