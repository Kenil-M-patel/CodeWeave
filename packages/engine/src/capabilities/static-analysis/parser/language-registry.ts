export class LanguageRegistry {
  private extensionMap = new Map<string, string>([
    ['.js', 'javascript'],
    ['.jsx', 'javascript'],
    ['.ts', 'typescript'],
    ['.tsx', 'tsx']
  ]);

  getLanguageForExtension(ext: string): string | undefined {
    return this.extensionMap.get(ext.toLowerCase());
  }
}
