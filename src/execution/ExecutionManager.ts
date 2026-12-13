import type { SettingsManager } from '../core/SettingsManager';
import type { WorkspaceTrust } from '../security/WorkspaceTrust';
import type { TerminalManager } from '../terminal/TerminalManager';
import type { RuntimeResolver } from './RuntimeResolver';
import { pythonSpec } from './PythonRunner';
import { javascriptSpec } from './JavaScriptRunner';

export class ExecutionManager {
  constructor(
    private readonly settings: SettingsManager,
    private readonly workspace: WorkspaceTrust,
    private readonly runtime: RuntimeResolver,
    private readonly terminal: TerminalManager,
  ) {}

  runFile(path: string, extension: string): void {
    const normalizedExtension = extension.toLowerCase();
    if (normalizedExtension !== 'py' && normalizedExtension !== 'js') {
      throw Error('Run is available only for Python (.py) and JavaScript (.js) files.');
    }
    const file = this.workspace.localPath(path);
    const spec = normalizedExtension === 'py'
      ? pythonSpec(this.settings.config.python, file)
      : javascriptSpec(this.runtime.nodeExecutable(), file);
    this.terminal.getPanel().launch('Run', spec);
  }
}
