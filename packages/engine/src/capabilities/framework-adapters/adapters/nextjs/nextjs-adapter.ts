import type { PackageAnalysisView } from '../../package-analysis-view';
import type { FrameworkRouteFact } from '../../framework-adapter.types';

export class NextJsAdapter {
  extractRoutes(view: PackageAnalysisView): FrameworkRouteFact[] {
    return [];
  }
}
