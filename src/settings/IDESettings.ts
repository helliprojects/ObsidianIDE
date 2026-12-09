import { PluginSettingTab, Setting, type Plugin } from 'obsidian';
import type { SettingsManager } from '../core/SettingsManager';

export class IDESettings extends PluginSettingTab {
  constructor(plugin: Plugin, private readonly settings: SettingsManager) { super(plugin.app, plugin); }
  display(): void {
    this.containerEl.empty();
    for (const [key,label] of [['node','Node.js executable'],['python','Python executable'],['shell','Shell executable']] as const) {
      new Setting(this.containerEl).setName(label)
        .setDesc(key==='node'?'Leave empty to use bundled Node.js when available; otherwise PATH.':'Executable name or absolute path; no command arguments.')
        .addText(t => t.setValue(this.settings.config[key]).onChange(v => this.settings.setExecutable(key,v)));
    }
  }
}
