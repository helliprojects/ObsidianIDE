import { Notice, type App } from 'obsidian';
import type { SettingsManager } from '../core/SettingsManager';
import type { RuntimeResolver } from '../execution/RuntimeResolver';
import type { WorkspaceTrust } from '../security/WorkspaceTrust';
import { TerminalPanel } from './TerminalPanel';

export class TerminalManager {
  panel?: TerminalPanel;
  constructor(
    private readonly app: App,
    private readonly settings: SettingsManager,
    private readonly runtime: RuntimeResolver,
    private readonly workspace: WorkspaceTrust,
  ) {}
  getPanel(): TerminalPanel {
    return this.panel ??= new TerminalPanel(this.app, this.settings, this.runtime, this.workspace);
  }
  onLayoutChange(): void {
    if (!this.panel?.visible) return;
    try { this.panel.attach(); }
    catch (error) { this.panel.hide(); new Notice(String(error)); }
  }
  dispose(): void { this.panel?.dispose(); this.panel = undefined; }
}
