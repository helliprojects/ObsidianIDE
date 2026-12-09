import type { Plugin } from 'obsidian';
import { DEFAULT_THEME, normalizeTheme, type ThemeId } from '../themes/ThemeRegistry';

export type Config = { node: string; python: string; shell: string; terminalHeight: number; theme: ThemeId };
export const defaults: Config = {theme:DEFAULT_THEME,node:'',terminalHeight:240,python:process.platform==='win32'?'python':'python3',shell:process.platform==='win32'?'powershell.exe':(process.env.SHELL||'/bin/bash')};

export class SettingsManager {
  config: Config = { ...defaults };
  constructor(private readonly plugin: Plugin) {}
  async load(): Promise<void> {
    this.config = { ...defaults, ...await this.plugin.loadData() };
    this.config.theme = normalizeTheme(this.config.theme);
  }
  async save(): Promise<void> {
    await this.plugin.saveData(this.config);
  }
  private themeListeners = new Set<(theme: ThemeId) => void>();
  onThemeChange(listener: (theme: ThemeId) => void): () => void {
    this.themeListeners.add(listener);
    return () => { this.themeListeners.delete(listener); };
  }
  async setTheme(value: unknown): Promise<void> {
    this.config.theme = normalizeTheme(value);
    for (const listener of this.themeListeners) listener(this.config.theme);
    await this.save();
  }
  async setExecutable(key: 'node' | 'python' | 'shell', value: string): Promise<void> {
    this.config[key] = value.trim() || defaults[key];
    await this.save();
  }
}
