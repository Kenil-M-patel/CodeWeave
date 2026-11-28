import * as path from 'node:path';
import * as fs from 'node:fs/promises';
import type { WorkspaceInfo } from './scanner.types.ts';

/**
 * Detects workspace/package boundaries in a repository (e.g. pnpm, npm/yarn workspaces, or single package).
 */
export class WorkspaceDetector {
  async detect(rootPath: string): Promise<WorkspaceInfo[]> {
    const canonicalRoot = path.resolve(rootPath);
    const workspaces: WorkspaceInfo[] = [];

    // 1. Check for pnpm-workspace.yaml
    const pnpmWorkspacePath = path.join(canonicalRoot, 'pnpm-workspace.yaml');
    let patterns: string[] = [];

    try {
      const pnpmContent = await fs.readFile(pnpmWorkspacePath, 'utf8');
      patterns = this.parseWorkspaceYaml(pnpmContent);
    } catch {
      // Not a pnpm workspace, check package.json
    }

    // 2. If no pnpm workspace, check root package.json for "workspaces" field
    if (patterns.length === 0) {
      const rootPackageJson = path.join(canonicalRoot, 'package.json');
      try {
        const pkgContent = await fs.readFile(rootPackageJson, 'utf8');
        const pkg = JSON.parse(pkgContent) as { workspaces?: string[] | { packages?: string[] } };
        if (Array.isArray(pkg.workspaces)) {
          patterns = pkg.workspaces;
        } else if (Array.isArray(pkg.workspaces?.packages)) {
          patterns = pkg.workspaces.packages;
        }
      } catch {
        // No root package.json or invalid JSON
      }
    }

    // 3. Resolve directory patterns (e.g. "packages/*", "apps/*")
    for (const pattern of patterns) {
      const baseDir = pattern.replace(/\/\*+$/, '');
      const fullBaseDir = path.join(canonicalRoot, baseDir);

      try {
        const entries = await fs.readdir(fullBaseDir, { withFileTypes: true });
        for (const entry of entries) {
          if (entry.isDirectory()) {
            const packageDir = path.join(fullBaseDir, entry.name);
            const packageJsonPath = path.join(packageDir, 'package.json');

            try {
              const pkgRaw = await fs.readFile(packageJsonPath, 'utf8');
              const pkgJson = JSON.parse(pkgRaw) as { name?: string };

              workspaces.push({
                path: path.relative(canonicalRoot, packageDir).replace(/\\/g, '/'),
                packagePath: path.relative(canonicalRoot, packageJsonPath).replace(/\\/g, '/'),
                name: pkgJson.name ?? entry.name
              });
            } catch {
              // Directory does not have a valid package.json; not a workspace package
            }
          }
        }
      } catch {
        // Base folder (e.g. apps/) does not exist; continue
      }
    }

    // 4. Fallback: if no workspaces detected, check if root itself is a package
    if (workspaces.length === 0) {
      const rootPkgPath = path.join(canonicalRoot, 'package.json');
      try {
        const pkgRaw = await fs.readFile(rootPkgPath, 'utf8');
        const pkgJson = JSON.parse(pkgRaw) as { name?: string };
        workspaces.push({
          path: '.',
          packagePath: 'package.json',
          name: pkgJson.name ?? path.basename(canonicalRoot)
        });
      } catch {
        // Plain folder without package.json
      }
    }

    return workspaces;
  }

  private parseWorkspaceYaml(content: string): string[] {
    const patterns: string[] = [];
    const lines = content.split(/\r?\n/);
    let inPackages = false;

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('packages:')) {
        inPackages = true;
        continue;
      }
      if (inPackages) {
        if (trimmed.startsWith('-')) {
          const pattern = trimmed.replace(/^-\s*['"]?/, '').replace(/['"]?\s*$/, '');
          if (pattern) patterns.push(pattern);
        } else if (trimmed && !trimmed.startsWith('#')) {
          break; // Exited packages block
        }
      }
    }
    return patterns;
  }
}
