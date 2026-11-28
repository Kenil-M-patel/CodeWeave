import { describe, it, expect, beforeAll } from 'vitest';
import * as path from 'node:path';
import { StaticAnalyzer } from '../../src/capabilities/static-analysis/static-analyzer';
import type { SourceFileMetadata } from '../../src/capabilities/repository-scanner/scanner.types';

describe('Static Analysis Fixtures Suite (Step 8)', () => {
  let analyzer: StaticAnalyzer;
  const fixturesRoot = path.resolve(__dirname, '../fixtures/static-analysis');

  beforeAll(() => {
    analyzer = new StaticAnalyzer();
  });

  it('analyzes TypeScript fixture with classes, interfaces, enums, types and methods', async () => {
    const tsFile = path.join(fixturesRoot, 'typescript/auth-service.ts');
    const fileMetadata: SourceFileMetadata = {
      relativePath: 'typescript/auth-service.ts',
      absolutePath: tsFile,
      extension: '.ts',
      sizeBytes: 800
    };

    const result = await analyzer.analyzeFiles([fileMetadata]);

    expect(result.totalFilesAnalyzed).toBe(1);
    expect(result.diagnostics.length).toBe(0);

    const facts = result.facts.get('typescript/auth-service.ts');
    expect(facts).toBeDefined();
    expect(facts?.language).toBe('typescript');

    // 1. Declarations: UserProfile (interface), Role (enum), UserId (typeAlias), AuthService (class),
    // and methods: constructor, authenticate, verifyToken, getUser
    const decls = facts!.declarations;
    const names = decls.map((d) => d.name);

    expect(names).toContain('UserProfile');
    expect(names).toContain('Role');
    expect(names).toContain('UserId');
    expect(names).toContain('AuthService');
    expect(names).toContain('authenticate');
    expect(names).toContain('verifyToken');
    expect(names).toContain('getUser');

    const authClass = decls.find((d) => d.name === 'AuthService');
    expect(authClass?.kind).toBe('class');
    expect(authClass?.isExported).toBe(true);

    const authMethod = decls.find((d) => d.name === 'authenticate');
    expect(authMethod?.kind).toBe('method');
    expect(authMethod?.isAsync).toBe(true);
    expect(authMethod?.parentId).toBe(authClass?.id);

    // 2. Call sites: this.verifyToken, this.getUser, this.activeUsers.get
    const calls = facts!.callSites;
    expect(calls.length).toBeGreaterThanOrEqual(3);

    const verifyCall = calls.find((c) => c.calleeName === 'this.verifyToken');
    expect(verifyCall).toBeDefined();
    expect(verifyCall?.receiver).toBe('this');
    expect(verifyCall?.enclosingDeclarationId).toBe(authMethod?.id);
  });

  it('analyzes TSX fixture with React hooks, props interface, and JSX elements', async () => {
    const tsxFile = path.join(fixturesRoot, 'typescript/user-badge.tsx');
    const fileMetadata: SourceFileMetadata = {
      relativePath: 'typescript/user-badge.tsx',
      absolutePath: tsxFile,
      extension: '.tsx',
      sizeBytes: 900
    };

    const result = await analyzer.analyzeFiles([fileMetadata]);

    expect(result.totalFilesAnalyzed).toBe(1);
    expect(result.diagnostics.length).toBe(0);

    const facts = result.facts.get('typescript/user-badge.tsx');
    expect(facts).toBeDefined();
    expect(facts?.language).toBe('tsx');

    // Imports: React, useState, useEffect from 'react', UserProfile from './auth-service'
    expect(facts?.imports.length).toBe(2);
    const reactImport = facts?.imports.find((i) => i.sourceModule === 'react');
    expect(reactImport).toBeDefined();
    expect(reactImport?.importedNames.some((n) => n.name === 'useState')).toBe(true);

    const authImport = facts?.imports.find((i) => i.sourceModule === './auth-service');
    expect(authImport).toBeDefined();
    expect(authImport?.isTypeOnly).toBe(true);

    // Declarations: UserBadgeProps, UserBadge
    const decls = facts!.declarations;
    expect(decls.some((d) => d.name === 'UserBadgeProps' && d.kind === 'interface')).toBe(true);
    expect(decls.some((d) => d.name === 'UserBadge')).toBe(true);

    // Call sites: useState, useEffect, setBadgeCount, onRefresh
    const calls = facts!.callSites;
    expect(calls.some((c) => c.calleeName === 'useState')).toBe(true);
    expect(calls.some((c) => c.calleeName === 'useEffect')).toBe(true);
    expect(calls.some((c) => c.calleeName === 'setBadgeCount')).toBe(true);
  });

  it('analyzes JavaScript fixture with functions, classes, and Node crypto imports', async () => {
    const jsFile = path.join(fixturesRoot, 'javascript/cache-store.js');
    const fileMetadata: SourceFileMetadata = {
      relativePath: 'javascript/cache-store.js',
      absolutePath: jsFile,
      extension: '.js',
      sizeBytes: 600
    };

    const result = await analyzer.analyzeFiles([fileMetadata]);

    expect(result.totalFilesAnalyzed).toBe(1);
    expect(result.diagnostics.length).toBe(0);

    const facts = result.facts.get('javascript/cache-store.js');
    expect(facts).toBeDefined();
    expect(facts?.language).toBe('javascript');

    // Imports
    expect(facts?.imports.length).toBe(2);
    expect(facts?.imports.some((i) => i.sourceModule === 'node:crypto')).toBe(true);
    expect(facts?.imports.some((i) => i.sourceModule === 'node:path')).toBe(true);

    // Declarations: hashString, CacheStore, get, set, DEFAULT_TIMEOUT_MS
    const decls = facts!.declarations;
    expect(decls.some((d) => d.name === 'hashString' && d.kind === 'function')).toBe(true);
    expect(decls.some((d) => d.name === 'CacheStore' && d.kind === 'class')).toBe(true);
    expect(decls.some((d) => d.name === 'get' && d.kind === 'method')).toBe(true);
    expect(decls.some((d) => d.name === 'DEFAULT_TIMEOUT_MS' && d.kind === 'variable')).toBe(true);

    // Call sites: createHash, update, digest, hashString
    const calls = facts!.callSites;
    expect(calls.some((c) => c.calleeName === 'createHash')).toBe(true);
    expect(calls.some((c) => c.calleeName === 'hashString')).toBe(true);
  });
});
