import { Notice, TFolder, TFile, type Plugin } from 'obsidian';
import { NewCodeModal } from '../ui/NewCodeModal';
import { CodeView } from '../editor/CodeView';
import { CODE_VIEW, CODE_EXTENSIONS } from '../editor/LanguageRegistry';
import type { ExecutionManager } from '../execution/ExecutionManager';
import type { TerminalManager } from '../terminal/TerminalManager';
import { IDESettings } from '../settings/IDESettings';
import type { SettingsManager } from './SettingsManager';
import { EventBus, type LifecycleEvents } from './EventBus';

export class PluginLifecycle {
  private readonly events = new EventBus<LifecycleEvents>();
  constructor(
    private readonly plugin: Plugin,
    private readonly settings: SettingsManager,
    private readonly execution: ExecutionManager,
    private readonly terminal: TerminalManager,
  ) {}
  register(): void {
    const plugin = this.plugin;
    plugin.registerView(CODE_VIEW, leaf => new CodeView(leaf, this.execution, this.settings));
    for (const extension of CODE_EXTENSIONS) {
      try { plugin.registerExtensions([extension], CODE_VIEW); }
      catch (error) {
        console.warn('[Obsidian IDE] Could not register .' + extension, error);
        new Notice('Obsidian IDE: .' + extension + ' is already handled by another plugin. Disable that plugin to use this editor.');
      }
    }
    plugin.registerEvent(plugin.app.workspace.on('file-menu', (menu, file) => {
      const folder = file instanceof TFolder ? file : file instanceof TFile ? file.parent : null;
      if (!folder) return;
      menu.addItem(item => item.setTitle('New code').setIcon('file-code').onClick(() => {
        new NewCodeModal(plugin.app, folder).open();
      }));
    }));
    plugin.addCommand({
      id: 'new-code', name: 'New code',
      callback: () => new NewCodeModal(plugin.app, plugin.app.workspace.getActiveFile()?.parent ?? plugin.app.vault.getRoot()).open(),
    });
    plugin.addSettingTab(new IDESettings(plugin, this.settings));
    this.events.on('layoutChange', () => this.terminal.onLayoutChange());
    plugin.registerEvent(plugin.app.workspace.on('layout-change', () => this.events.emit('layoutChange', undefined)));
    plugin.addCommand({
      id: 'toggle-terminal', name: 'Toggle bottom terminal',
      hotkeys: [{ modifiers: ['Mod'], key: 'j' }],
      callback: () => this.terminal.getPanel().toggle(),
    });
    plugin.addCommand({
      id: 'new-shell', name: 'New terminal shell',
      callback: () => { try { this.terminal.getPanel().shell(); } catch (error) { new Notice(String(error)); } },
    });
    plugin.addCommand({
      id: 'run-file', name: 'Run active code file',
      checkCallback: checking => {
        const view = plugin.app.workspace.getActiveViewOfType(CodeView);
        if (!view || !view.canRun()) return false;
        if (!checking) void view.run();
        return true;
      },
    });
  }
  dispose(): void {
    this.events.clear();
    this.terminal.dispose();
    this.plugin.app.workspace.detachLeavesOfType(CODE_VIEW);
  }
}
