import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';

export const CODE_VIEW = 'helli-code-editor';
export const CODE_EXTENSIONS = ['py', 'js'] as const;

export function languageFor(extension?: string) {
  return extension === 'py' ? python() : javascript();
}
