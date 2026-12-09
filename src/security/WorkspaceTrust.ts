import { FileSystemAdapter, type App } from 'obsidian';

/**
 * Current execution boundary: only a local desktop vault is supported.
 * This is NOT a sandbox or a persisted trusted-vault decision. Run and Shell
 * still require an explicit user action and inherit OS user permissions.
 */
export class WorkspaceTrust {
  constructor(private readonly app: App) {}
  localPath(path: string): string {
    const adapter = this.app.vault.adapter;
    if (!(adapter instanceof FileSystemAdapter)) throw Error('Desktop local vault required');
    return adapter.getFullPath(path);
  }
}
