import { join } from 'node:path';
import { existsSync } from 'node:fs';
import type { PluginManifest } from 'obsidian';
import type { SettingsManager } from '../core/SettingsManager';
import type { WorkspaceTrust } from '../security/WorkspaceTrust';

export class RuntimeResolver {
  constructor(
    private readonly manifest: PluginManifest,
    private readonly settings: SettingsManager,
    private readonly workspace: WorkspaceTrust,
  ) {}
  pluginPath(): string {
    if (!this.manifest.dir) throw Error('Cannot locate plugin directory');
    return this.workspace.localPath(this.manifest.dir);
  }
  nodeExecutable(): string {
    const configured = this.settings.config.node;
    if (configured.trim()) return configured;
    const bundled = join(this.pluginPath(), 'runtime', process.platform === 'win32' ? 'node.exe' : 'node');
    return existsSync(bundled) ? bundled : 'node';
  }
  bridgePath(): string { return join(this.pluginPath(), 'bridge', 'pty.cjs'); }
}
