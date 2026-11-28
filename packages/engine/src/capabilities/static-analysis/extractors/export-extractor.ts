import type { NormalizedNode } from '../normalization/syntax-normalizer.ts';
import type { SyntaxExport } from '../static-analysis.types.ts';

/**
 * Extracts named exports, default exports, declaration exports, and re-exports.
 */
export class ExportExtractor {
  extract(root: NormalizedNode, filePath: string): SyntaxExport[] {
    const exports: SyntaxExport[] = [];
    this.collectExports(root, exports);
    return exports;
  }

  private collectExports(node: NormalizedNode, results: SyntaxExport[]): void {
    if (node.type === 'export') {
      const isDefault = Boolean(node.attributes?.isDefault);
      const reExportSource = node.attributes?.reExportSource as string | undefined;

      // 1. Export statement wrapping a declaration (e.g. export function foo() {})
      const declarationChild = node.children.find((c) =>
        ['function', 'class', 'interface', 'typeAlias', 'enum', 'variable'].includes(c.type)
      );

      if (declarationChild && declarationChild.name) {
        results.push({
          name: isDefault ? 'default' : declarationChild.name,
          alias: isDefault ? declarationChild.name : undefined,
          isDefault,
          isTypeOnly: declarationChild.type === 'interface' || declarationChild.type === 'typeAlias',
          location: node.location
        });
        return;
      }

      // 2. Export clause (e.g. export { a, b as c } or export * from './module')
      if (reExportSource) {
        results.push({
          name: '*',
          isReExport: true,
          reExportSourceModule: reExportSource,
          location: node.location
        });
        return;
      }

      // 3. Named export specifiers: export { a, b as c }
      for (const child of node.children) {
        if (child.rawType === 'export_clause') {
          for (const specifier of child.children) {
            const name = specifier.name ?? specifier.children[0]?.text ?? '';
            const alias = specifier.children.length > 1 ? specifier.children[1]?.text : undefined;
            if (name) {
              results.push({
                name,
                alias: alias && alias !== name ? alias : undefined,
                location: specifier.location
              });
            }
          }
        }
      }
      return;
    }

    for (const child of node.children) {
      this.collectExports(child, results);
    }
  }
}
