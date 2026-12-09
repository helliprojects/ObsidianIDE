export type CodeExtension = 'py' | 'js';

/** Validate a single portable filename, never a relative or absolute path. */
export function codeFileName(value: string, extension: CodeExtension): string {
  const name = value.trim();
  if (!name || name === '.' || name === '..' || /[<>:"/\\|?*\x00-\x1f]/.test(name) || /[. ]$/.test(name)) {
    throw Error('Enter a valid file name without path separators or reserved characters.');
  }
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) throw Error('This file name is reserved.');
  const suffix = /\.(py|js)$/i.exec(name);
  if (suffix && suffix[1].toLowerCase() !== extension) throw Error('File extension must match the selected language.');
  const base = suffix ? name.slice(0, -suffix[0].length) : name;
  if (!base || base.startsWith('.') || /[. ]$/.test(base)) throw Error('Enter a visible, valid file name.');
  return base + '.' + extension;
}
