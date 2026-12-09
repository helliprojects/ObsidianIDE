export type Spec = { command: string; args: string[]; cwd: string };
export type ClientMessage =
  | { type: 'write'; data: string }
  | { type: 'resize'; cols: number; rows: number }
  | { type: 'kill' };
export type BridgeMessage =
  | { type: 'ready' }
  | { type: 'data' | 'error'; data: string }
  | { type: 'exit'; code: number; signal?: number };

export function parseBridgeMessage(line: string): BridgeMessage {
  const value: unknown = JSON.parse(line);
  if (typeof value !== 'object' || value === null || !('type' in value)) throw Error('Invalid bridge message');
  if (value.type === 'ready') return { type: 'ready' };
  if ((value.type === 'data' || value.type === 'error') && 'data' in value && typeof value.data === 'string') {
    return { type: value.type, data: value.data };
  }
  if (value.type === 'exit' && 'code' in value && typeof value.code === 'number') {
    return { type: 'exit', code: value.code, ...('signal' in value && typeof value.signal === 'number' ? { signal: value.signal } : {}) };
  }
  throw Error('Invalid bridge message');
}
