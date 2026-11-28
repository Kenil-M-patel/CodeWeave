import type { NormalizedNode } from '../normalization/syntax-normalizer.ts';
import type { SyntaxImport, ImportedSymbol } from '../static-analysis.types.ts';

/**
 * Extracts all import declarations, imported symbol names, aliases, and source modules.
 */
export class ImportExtractor {
  extract(root: NormalizedNode, filePath: string): SyntaxImport[] {
    const imports: SyntaxImport[] = [];
    this.collectImports(root, imports);
    return imports;
  }

  private collectImports(node: NormalizedNode, results: SyntaxImport[]): void {
    if (node.type === 'import') {
      const sourceModule = (node.attributes?.sourceModule as string) ?? '';
      const isTypeOnly = Boolean(node.attributes?.isTypeOnly);
      const importedNames = this.extractImportedNames(node);

      results.push({
        sourceModule,
        importedNames,
        isTypeOnly: isTypeOnly || undefined,
        location: node.location
      });
      return;
    }

    for (const child of node.children) {
      this.collectImports(child, results);
    }
  }

  private extractImportedNames(node: NormalizedNode): ImportedSymbol[] {
    const symbols: ImportedSymbol[] = [];

    const findSymbols = (current: NormalizedNode) => {
      for (const child of current.children) {
        if (child.rawType === 'identifier') {
          symbols.push({
            name: child.text ?? child.name ?? 'default',
            isDefault: true
          });
        } else if (child.rawType === 'namespace_import') {
          const aliasNode = child.children.find((c) => c.rawType === 'identifier');
          symbols.push({
            name: '*',
            alias: aliasNode?.text ?? aliasNode?.name,
            isNamespace: true
          });
        } else if (child.rawType === 'named_imports') {
          for (const specifier of child.children) {
            if (specifier.rawType === 'import_specifier') {
              const importedName = specifier.name ?? specifier.children[0]?.text ?? '';
              const alias = specifier.children.length > 1 ? specifier.children[1]?.text : undefined;

              if (importedName) {
                symbols.push({
                  name: importedName,
                  alias: alias && alias !== importedName ? alias : undefined
                });
              }
            }
          }
        } else if (child.rawType === 'import_clause') {
          findSymbols(child);
        }
      }
    };

    findSymbols(node);
    return symbols;
  }
}
