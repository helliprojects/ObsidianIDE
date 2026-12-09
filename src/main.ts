import { Plugin } from 'obsidian';
import { SettingsManager } from './core/SettingsManager';
import { PluginLifecycle } from './core/PluginLifecycle';
import { WorkspaceTrust } from './security/WorkspaceTrust';
import { RuntimeResolver } from './execution/RuntimeResolver';
import { ExecutionManager } from './execution/ExecutionManager';
import { TerminalManager } from './terminal/TerminalManager';

export default class IDE extends Plugin {
  private lifecycle?: PluginLifecycle;
  private terminal?: TerminalManager;

  // Retain the diagnostic surface used by the real Obsidian E2E harness.
  get panel() { return this.terminal?.panel; }

  async onload(): Promise<void> {
    const settings = new SettingsManager(this);
    await settings.load();
    const workspace = new WorkspaceTrust(this.app);
    const runtime = new RuntimeResolver(this.manifest, settings, workspace);
    const terminal = new TerminalManager(this.app, settings, runtime, workspace);
    const execution = new ExecutionManager(settings, workspace, runtime, terminal);
    this.terminal = terminal;
    this.lifecycle = new PluginLifecycle(this, settings, execution, terminal);
    this.lifecycle.register();
  }

  onunload(): void {
    this.lifecycle?.dispose();
    this.lifecycle = undefined;
    this.terminal = undefined;
  }
}
