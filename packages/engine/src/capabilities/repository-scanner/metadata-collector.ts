import type { SourceFileMetadata } from './scanner.types';

export class MetadataCollector {
  async collect(filePath: string, rootPath: string): Promise<SourceFileMetadata> {
    return {
      absolutePath: filePath,
      relativePath: filePath.replace(rootPath, ''),
      extension: '',
      sizeBytes: 0
    };
  }
}
