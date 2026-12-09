import { dirname } from 'node:path';
import type { Spec } from '../terminal/TerminalProtocol';

export function pythonSpec(executable: string, file: string): Spec {
  return { command: executable, args: ['-u', file], cwd: dirname(file) };
}
