import { dirname } from 'node:path';
import type { Spec } from '../terminal/TerminalProtocol';

export function javascriptSpec(executable: string, file: string): Spec {
  return { command: executable, args: [file], cwd: dirname(file) };
}
