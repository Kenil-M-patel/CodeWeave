export class RepositoryValidator {
  async validate(rootPath: string): Promise<{ valid: boolean; normalizedPath: string; error?: string }> {
    return { valid: true, normalizedPath: rootPath };
  }
}
