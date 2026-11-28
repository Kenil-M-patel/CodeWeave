import { describe, it, expect } from 'vitest';
import { LocationExtractor } from '../../src/capabilities/static-analysis/extractors/location-extractor';
import type { SourceLocation } from '../../src/capabilities/static-analysis/static-analysis.types';

describe('LocationExtractor (Step 5)', () => {
  it('formats source locations with and without file paths', () => {
    const loc: SourceLocation = {
      startLine: 10,
      startColumn: 2,
      endLine: 25,
      endColumn: 1
    };

    expect(LocationExtractor.format(loc)).toBe('10:2-25:1');
    expect(LocationExtractor.format(loc, 'src/auth.ts')).toBe('src/auth.ts:10:2-25:1');
  });

  it('determines if one location encloses another', () => {
    const parent: SourceLocation = {
      startLine: 5,
      startColumn: 0,
      endLine: 20,
      endColumn: 0
    };

    const insideChild: SourceLocation = {
      startLine: 8,
      startColumn: 4,
      endLine: 12,
      endColumn: 10
    };

    const outsideChild: SourceLocation = {
      startLine: 25,
      startColumn: 0,
      endLine: 30,
      endColumn: 0
    };

    expect(LocationExtractor.contains(parent, insideChild)).toBe(true);
    expect(LocationExtractor.contains(parent, outsideChild)).toBe(false);
  });

  it('identifies whether a line and column position is inside a range', () => {
    const loc: SourceLocation = {
      startLine: 10,
      startColumn: 5,
      endLine: 15,
      endColumn: 20
    };

    expect(LocationExtractor.containsPosition(loc, 12, 0)).toBe(true);
    expect(LocationExtractor.containsPosition(loc, 10, 4)).toBe(false); // Before start column
    expect(LocationExtractor.containsPosition(loc, 10, 5)).toBe(true);  // Exact start
    expect(LocationExtractor.containsPosition(loc, 16, 0)).toBe(false); // Past end line
  });

  it('finds the most specific (tightest) enclosing declaration for a call site', () => {
    // Outer class: lines 1 to 50
    const outerClass = {
      id: 'class:User',
      location: {
        startLine: 1,
        startColumn: 0,
        endLine: 50,
        endColumn: 1,
        startOffset: 0,
        endOffset: 1000
      }
    };

    // Inner method: lines 10 to 25
    const innerMethod = {
      id: 'method:login',
      location: {
        startLine: 10,
        startColumn: 2,
        endLine: 25,
        endColumn: 3,
        startOffset: 200,
        endOffset: 500
      }
    };

    // Call site inside the method: line 15
    const callSiteLocation: SourceLocation = {
      startLine: 15,
      startColumn: 4,
      endLine: 15,
      endColumn: 25,
      startOffset: 300,
      endOffset: 325
    };

    const candidates = [outerClass, innerMethod];
    const best = LocationExtractor.findEnclosing(candidates, callSiteLocation);

    // Must match the inner method, NOT the outer class!
    expect(best).toBeDefined();
    expect(best?.id).toBe('method:login');
  });
});
