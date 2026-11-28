import { describe, it, expect, beforeAll } from 'vitest';
import { LanguageRegistry } from '../../src/capabilities/static-analysis/parser/language-registry';
import { TreeSitterParserAdapter } from '../../src/capabilities/static-analysis/parser/parser-adapter';

describe('Tree-sitter Parser & Language Selection', () => {
  let registry: LanguageRegistry;
  let adapter: TreeSitterParserAdapter;

  beforeAll(async () => {
    registry = new LanguageRegistry();
    adapter = new TreeSitterParserAdapter(registry);
    await adapter.initialize();
  });

  describe('LanguageRegistry', () => {
    it('maps file extensions to correct supported languages', () => {
      expect(registry.getLanguageForExtension('.ts')).toBe('typescript');
      expect(registry.getLanguageForExtension('.mts')).toBe('typescript');
      expect(registry.getLanguageForExtension('.tsx')).toBe('tsx');
      expect(registry.getLanguageForExtension('.js')).toBe('javascript');
      expect(registry.getLanguageForExtension('.mjs')).toBe('javascript');
      expect(registry.getLanguageForExtension('.jsx')).toBe('jsx');
      expect(registry.getLanguageForExtension('.png')).toBeUndefined();
    });

    it('handles compound file paths like declaration files (.d.ts)', () => {
      expect(registry.getLanguageForFilePath('types/index.d.ts')).toBe('typescript');
      expect(registry.getLanguageForFilePath('components/button.tsx')).toBe('tsx');
      expect(registry.getLanguageForFilePath('src/app.js')).toBe('javascript');
    });

    it('loads and caches WASM grammars efficiently', async () => {
      const lang1 = await registry.loadLanguage('typescript');
      expect(lang1).toBeDefined();

      const lang2 = await registry.loadLanguage('typescript');
      expect(lang2).toBe(lang1); // Must be the same cached instance!
    });
  });

  describe('TreeSitterParserAdapter', () => {
    it('parses TypeScript code into a valid AST tree', async () => {
      const code = `
        import { UserService } from './user';

        export interface User {
          id: string;
          name: string;
        }

        export async function getUser(id: string): Promise<User> {
          return await UserService.findById(id);
        }
      `;

      const parsed = await adapter.parse(code, 'typescript');
      expect(parsed.tree).toBeDefined();
      expect(parsed.language).toBe('typescript');
      expect(parsed.tree.rootNode.type).toBe('program');
      expect(parsed.tree.rootNode.childCount).toBeGreaterThan(0);
    });

    it('parses React TSX components into a valid AST tree', async () => {
      const code = `
        export const MyButton = ({ label }: { label: string }) => {
          return <button onClick={() => console.log('clicked')}>{label}</button>;
        };
      `;

      const parsed = await adapter.parse(code, 'tsx');
      expect(parsed.tree).toBeDefined();
      expect(parsed.language).toBe('tsx');
      expect(parsed.tree.rootNode.type).toBe('program');
    });

    it('handles incomplete or broken syntax gracefully without throwing', async () => {
      // Syntax with missing closing brace and typo
      const brokenCode = `
        function broken(a: number {
          return a +
      `;

      const parsed = await adapter.parse(brokenCode, 'typescript');
      expect(parsed.tree).toBeDefined();
      expect(parsed.tree.rootNode.type).toBe('program');
      // Tree-sitter still constructs a tree and marks errors internally
      expect(parsed.tree.rootNode.hasError).toBe(true);
    });
  });
});
