import type { PackageAnalysisView } from './package-analysis-view';
import type { FrameworkDetectionResult } from './framework-adapter.types';

export class FrameworkDetector {
  detect(view: PackageAnalysisView): FrameworkDetectionResult[] {
    return [];
  }
}
