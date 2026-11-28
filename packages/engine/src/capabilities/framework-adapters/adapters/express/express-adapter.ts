import type { PackageAnalysisView } from '../../package-analysis-view';
import type { FrameworkRouteFact } from '../../framework-adapter.types';

export class ExpressAdapter {
  extractRoutes(view: PackageAnalysisView): FrameworkRouteFact[] {
    return [];
  }
}
