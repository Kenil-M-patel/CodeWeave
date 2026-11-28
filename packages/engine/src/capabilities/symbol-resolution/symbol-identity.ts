export function createSymbolId(filePath: string, symbolName: string): string {
  return `sym:${filePath}:${symbolName}`;
}
