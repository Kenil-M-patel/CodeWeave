import { describe, it, expect, beforeAll } from 'vitest';
import { LanguageRegistry } from '../../src/capabilities/static-analysis/parser/language-registry';
import { TreeSitterParserAdapter } from '../../src/capabilities/static-analysis/parser/parser-adapter';
import { SyntaxNormalizer } from '../../src/capabilities/static-analysis/normalization/syntax-normalizer';

describe('SyntaxNormalizer (Step 4)', () => {
  let registry: LanguageRegistry;
  let adapter: TreeSitterParserAdapter;
  let normalizer: SyntaxNormalizer;

  beforeAll(async () => {
    registry = new LanguageRegistry();
    adapter = new TreeSitterParserAdapter(registry);
    await adapter.initialize();
    normalizer = new SyntaxNormalizer();
  });

  it('normalizes imports and extracts sourceModule and isTypeOnly', async () => {
    const code = `
      import { UserService } from './user.service';
      import type { UserConfig } from './config';
    `;

    const ast = await adapter.parse(code, 'typescript');
    const root = normalizer.normalize(ast);

    expect(root.type).toBe('program');
    const imports = root.children.filter((c) => c.type === 'import');
    expect(imports.length).toBe(2);

    expect(imports[0]?.attributes?.sourceModule).toBe('./user.service');
    expect(imports[0]?.attributes?.isTypeOnly).toBe(false);

    expect(imports[1]?.attributes?.sourceModule).toBe('./config');
    expect(imports[1]?.attributes?.isTypeOnly).toBe(true);
  });

  it('normalizes functions, classes, methods, and properties', async () => {
    const code = `
      export class AuthService {
        private secret: string;

        constructor() {
          this.secret = 'xyz';
        }

        async validateUser(token: string) {
          return true;
        }
      }

      export async function helper() {}
    `;

    const ast = await adapter.parse(code, 'typescript');
    const root = normalizer.normalize(ast);

    // Check class inside export
    const exports = root.children.filter((c) => c.type === 'export');
    expect(exports.length).toBe(2);

    const classNode = exports[0]?.children.find((c) => c.type === 'class');
    expect(classNode).toBeDefined();
    expect(classNode?.name).toBe('AuthService');

    // Check methods inside class
    const constructorNode = classNode?.children.find((c) => c.type === 'constructor');
    expect(constructorNode).toBeDefined();

    const methodNode = classNode?.children.find((c) => c.type === 'method');
    expect(methodNode?.name).toBe('validateUser');
    expect(methodNode?.modifiers).toContain('async');

    // Check standalone function
    const fnNode = exports[1]?.children.find((c) => c.type === 'function');
    expect(fnNode?.name).toBe('helper');
    expect(fnNode?.modifiers).toContain('async');
  });

  it('normalizes call expressions with method receivers and argument counts', async () => {
    const code = `
      function run() {
        console.log("hello", 42);
        compute();
      }
    `;

    const ast = await adapter.parse(code, 'typescript');
    const root = normalizer.normalize(ast);

    // Recursively collect all call nodes
    function findCalls(node: any): any[] {
      let results: any[] = [];
      if (node.type === 'call') results.push(node);
      for (const child of node.children) {
        results = results.concat(findCalls(child));
      }
      return results;
    }

    const calls = findCalls(root);
    expect(calls.length).toBe(2);

    // Method call: console.log(...)
    const consoleCall = calls.find((c) => c.name === 'console.log');
    expect(consoleCall).toBeDefined();
    expect(consoleCall.attributes.isMethodCall).toBe(true);
    expect(consoleCall.attributes.receiver).toBe('console');
    expect(consoleCall.attributes.methodName).toBe('log');
    expect(consoleCall.attributes.argumentCount).toBe(2);

    // Direct call: compute()
    const directCall = calls.find((c) => c.name === 'compute');
    expect(directCall).toBeDefined();
    expect(directCall.attributes.isMethodCall).toBe(false);
    expect(directCall.attributes.argumentCount).toBe(0);
  });
});
