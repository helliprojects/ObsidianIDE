export type CodeExtension = 'py' | 'js' | 'html' | 'css' | 'yaml' | 'json';

const EXTENSION_ALIASES: Record<CodeExtension, readonly string[]> = {
  py: ['py'],
  js: ['js'],
  html: ['html', 'htm'],
  css: ['css'],
  yaml: ['yaml', 'yml'],
  json: ['json'],
};

/** Validate a single portable filename, never a relative or absolute path. */
export function codeFileName(value: string, extension: CodeExtension): string {
  const name = value.trim();
  if (!name || name === '.' || name === '..' || /[<>:"/\\|?*\x00-\x1f]/.test(name) || /[. ]$/.test(name)) {
    throw Error('Enter a valid file name without path separators or reserved characters.');
  }
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) throw Error('This file name is reserved.');
  const suffix = /\.(py|js|html|htm|css|yaml|yml|json)$/i.exec(name);
  if (suffix && !EXTENSION_ALIASES[extension].includes(suffix[1].toLowerCase())) {
    throw Error('File extension must match the selected language.');
  }
  const base = suffix ? name.slice(0, -suffix[0].length) : name;
  if (!base || base.startsWith('.') || /[. ]$/.test(base)) throw Error('Enter a visible, valid file name.');
  return base + '.' + extension;
}
