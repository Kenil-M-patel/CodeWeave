import type { WorkspaceInfo } from './scanner.types';

export class WorkspaceDetector {
  async detect(rootPath: string): Promise<WorkspaceInfo[]> {
    return [];
  }
}
