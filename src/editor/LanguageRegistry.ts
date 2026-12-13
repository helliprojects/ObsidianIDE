import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { json } from '@codemirror/lang-json';
import { yaml } from '@codemirror/lang-yaml';

export const CODE_VIEW = 'helli-code-editor';

// Obsidian registers each extension to open it in the CodeMirror-based IDE view.
export const CODE_EXTENSIONS = ['py', 'js', 'html', 'htm', 'css', 'yaml', 'yml', 'json'] as const;

export function languageFor(extension?: string) {
  switch (extension?.toLowerCase()) {
    case 'py': return python();
    case 'js': return javascript();
    case 'html':
    case 'htm': return html();
    case 'css': return css();
    case 'yaml':
    case 'yml': return yaml();
    case 'json': return json();
    default: return javascript();
  }
}
