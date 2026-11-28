import { describe, it, expect, beforeAll } from 'vitest';
import { LanguageRegistry } from '../../src/capabilities/static-analysis/parser/language-registry';
import { TreeSitterParserAdapter } from '../../src/capabilities/static-analysis/parser/parser-adapter';
import { SyntaxNormalizer } from '../../src/capabilities/static-analysis/normalization/syntax-normalizer';
import { ImportExtractor } from '../../src/capabilities/static-analysis/extractors/import-extractor';
import { ExportExtractor } from '../../src/capabilities/static-analysis/extractors/export-extractor';
import { DeclarationExtractor } from '../../src/capabilities/static-analysis/extractors/declaration-extractor';
import { CallExtractor } from '../../src/capabilities/static-analysis/extractors/call-extractor';

describe('Extractors (Step 6)', () => {
  let registry: LanguageRegistry;
  let adapter: TreeSitterParserAdapter;
  let normalizer: SyntaxNormalizer;
  let importExtractor: ImportExtractor;
  let exportExtractor: ExportExtractor;
  let declarationExtractor: DeclarationExtractor;
  let callExtractor: CallExtractor;

  beforeAll(async () => {
    registry = new LanguageRegistry();
    adapter = new TreeSitterParserAdapter(registry);
    await adapter.initialize();

    normalizer = new SyntaxNormalizer();
    importExtractor = new ImportExtractor();
    exportExtractor = new ExportExtractor();
    declarationExtractor = new DeclarationExtractor();
    callExtractor = new CallExtractor();
  });

  it('extracts imports (default, named, and type-only)', async () => {
    const code = `
      import express from 'express';
      import { Router, Request as Req } from 'express';
      import type { UserConfig } from './config';
    `;

    const ast = await adapter.parse(code, 'typescript');
    const root = normalizer.normalize(ast);
    const imports = importExtractor.extract(root, 'src/server.ts');

    expect(imports.length).toBe(3);

    // 1. Default import
    expect(imports[0]?.sourceModule).toBe('express');
    expect(imports[0]?.importedNames[0]?.name).toBe('express');
    expect(imports[0]?.importedNames[0]?.isDefault).toBe(true);

    // 2. Named imports with alias
    expect(imports[1]?.sourceModule).toBe('express');
    expect(imports[1]?.importedNames.length).toBe(2);
    expect(imports[1]?.importedNames[0]?.name).toBe('Router');
    expect(imports[1]?.importedNames[1]?.name).toBe('Request');
    expect(imports[1]?.importedNames[1]?.alias).toBe('Req');

    // 3. Type-only import
    expect(imports[2]?.sourceModule).toBe('./config');
    expect(imports[2]?.isTypeOnly).toBe(true);
  });

  it('extracts exports (declarations, default exports, and re-exports)', async () => {
    const code = `
      export function helper() {}
      export default class MainApp {}
      export * from './submodule';
    `;

    const ast = await adapter.parse(code, 'typescript');
    const root = normalizer.normalize(ast);
    const exports = exportExtractor.extract(root, 'src/index.ts');

    expect(exports.length).toBe(3);

    // 1. Export function
    expect(exports[0]?.name).toBe('helper');
    expect(exports[0]?.isDefault).toBe(false);

    // 2. Default export
    expect(exports[1]?.name).toBe('default');
    expect(exports[1]?.alias).toBe('MainApp');
    expect(exports[1]?.isDefault).toBe(true);

    // 3. Re-export
    expect(exports[2]?.isReExport).toBe(true);
    expect(exports[2]?.reExportSourceModule).toBe('./submodule');
  });

  it('extracts declarations and maintains parentId hierarchy for class methods', async () => {
    const code = `
      export class UserService {
        private db: string;

        constructor() {}

        async findUser(id: string) {
          return null;
        }
      }

      export interface User {
        id: string;
      }
    `;

    const ast = await adapter.parse(code, 'typescript');
    const root = normalizer.normalize(ast);
    const declarations = declarationExtractor.extract(root, 'src/user.ts');

    // Class, property (db), constructor, method (findUser), interface (User)
    expect(declarations.length).toBe(5);

    const classDecl = declarations.find((d) => d.kind === 'class');
    expect(classDecl).toBeDefined();
    expect(classDecl?.name).toBe('UserService');
    expect(classDecl?.isExported).toBe(true);
    expect(classDecl?.id).toBe('decl:src/user.ts:UserService');

    const propDecl = declarations.find((d) => d.kind === 'property');
    expect(propDecl).toBeDefined();
    expect(propDecl?.name).toBe('db');
    expect(propDecl?.parentId).toBe(classDecl?.id);

    // Method inside class has parentId pointing to the class
    const methodDecl = declarations.find((d) => d.name === 'findUser');
    expect(methodDecl).toBeDefined();
    expect(methodDecl?.kind).toBe('method');
    expect(methodDecl?.isAsync).toBe(true);
    expect(methodDecl?.parentId).toBe(classDecl?.id);

    const interfaceDecl = declarations.find((d) => d.kind === 'interface');
    expect(interfaceDecl?.name).toBe('User');
    expect(interfaceDecl?.isExported).toBe(true);
  });

  it('extracts call sites and binds them to the enclosing function/method', async () => {
    const code = `
      export class OrderService {
        processOrder(orderId: string) {
          logger.info("Processing", orderId);
          saveToDatabase();
        }
      }

      function standalone() {
        alert("done");
      }
    `;

    const ast = await adapter.parse(code, 'typescript');
    const root = normalizer.normalize(ast);
    const declarations = declarationExtractor.extract(root, 'src/order.ts');
    const calls = callExtractor.extract(root, 'src/order.ts', declarations);

    expect(calls.length).toBe(3);

    // logger.info call
    const loggerCall = calls.find((c) => c.calleeName === 'logger.info');
    expect(loggerCall).toBeDefined();
    expect(loggerCall?.isMethodCall).toBe(true);
    expect(loggerCall?.receiver).toBe('logger');
    expect(loggerCall?.argumentCount).toBe(2);
    // Verified: enclosing declaration is processOrder method!
    expect(loggerCall?.enclosingDeclarationId).toContain('OrderService.processOrder');

    // alert call
    const alertCall = calls.find((c) => c.calleeName === 'alert');
    expect(alertCall).toBeDefined();
    expect(alertCall?.enclosingDeclarationId).toContain('standalone');
  });
});
