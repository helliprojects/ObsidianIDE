import type { Plugin } from 'obsidian';

export type Config = { node: string; python: string; shell: string; terminalHeight: number };
export const defaults: Config = {node:'',terminalHeight:240,python:process.platform==='win32'?'python':'python3',shell:process.platform==='win32'?'powershell.exe':(process.env.SHELL||'/bin/bash')};

export class SettingsManager {
  config: Config = { ...defaults };
  constructor(private readonly plugin: Plugin) {}
  async load(): Promise<void> {
    this.config = { ...defaults, ...await this.plugin.loadData() };
  }
  async save(): Promise<void> {
    await this.plugin.saveData(this.config);
  }
  async setExecutable(key: 'node' | 'python' | 'shell', value: string): Promise<void> {
    this.config[key] = value.trim() || defaults[key];
    await this.save();
  }
}
