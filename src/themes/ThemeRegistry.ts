export type Palette = {
  label: string; dark: boolean;
  bg: string; fg: string; panel: string; border: string; muted: string;
  active: string; selection: string; cursor: string; accent: string;
  keyword: string; control: string; string: string; number: string;
  comment: string; variable: string; fn: string; type: string; operator: string;
  red: string; green: string; yellow: string; blue: string; magenta: string; cyan: string;
};
export const THEMES = {
  'dark-plus': {label:'Dark+ (VS Code)',dark:true,bg:'#1e1e1e',fg:'#d4d4d4',panel:'#252526',border:'#3c3c3c',muted:'#858585',active:'#2a2d2e',selection:'#264f78',cursor:'#aeafad',accent:'#007acc',keyword:'#569cd6',control:'#c586c0',string:'#ce9178',number:'#b5cea8',comment:'#6a9955',variable:'#9cdcfe',fn:'#dcdcaa',type:'#4ec9b0',operator:'#d4d4d4',red:'#f44747',green:'#6a9955',yellow:'#d7ba7d',blue:'#569cd6',magenta:'#c586c0',cyan:'#4ec9b0'},
  'light-plus': {label:'Light+ (VS Code)',dark:false,bg:'#ffffff',fg:'#000000',panel:'#f3f3f3',border:'#d4d4d4',muted:'#6e7681',active:'#f0f0f0',selection:'#add6ff',cursor:'#000000',accent:'#005fb8',keyword:'#0000ff',control:'#af00db',string:'#a31515',number:'#098658',comment:'#008000',variable:'#001080',fn:'#795e26',type:'#267f99',operator:'#000000',red:'#cd3131',green:'#008000',yellow:'#795e26',blue:'#0451a5',magenta:'#af00db',cyan:'#267f99'},
  'dark-modern': {label:'Dark Modern',dark:true,bg:'#1f1f1f',fg:'#cccccc',panel:'#181818',border:'#2b2b2b',muted:'#8b949e',active:'#2b2b2b',selection:'#264f78',cursor:'#cccccc',accent:'#0078d4',keyword:'#569cd6',control:'#c586c0',string:'#ce9178',number:'#b5cea8',comment:'#6a9955',variable:'#9cdcfe',fn:'#dcdcaa',type:'#4ec9b0',operator:'#cccccc',red:'#f85149',green:'#3fb950',yellow:'#d29922',blue:'#58a6ff',magenta:'#bc8cff',cyan:'#39c5cf'},
  'monokai': {label:'Monokai',dark:true,bg:'#272822',fg:'#f8f8f2',panel:'#1e1f1c',border:'#414339',muted:'#909188',active:'#3e3d32',selection:'#49483e',cursor:'#f8f8f0',accent:'#a6e22e',keyword:'#f92672',control:'#f92672',string:'#e6db74',number:'#ae81ff',comment:'#a0a18b',variable:'#f8f8f2',fn:'#a6e22e',type:'#66d9ef',operator:'#f92672',red:'#f92672',green:'#a6e22e',yellow:'#e6db74',blue:'#66d9ef',magenta:'#ae81ff',cyan:'#66d9ef'},
  'solarized-dark': {label:'Solarized Dark',dark:true,bg:'#002b36',fg:'#93a1a1',panel:'#073642',border:'#586e75',muted:'#839496',active:'#073642',selection:'#174c5c',cursor:'#eee8d5',accent:'#268bd2',keyword:'#859900',control:'#cb4b16',string:'#2aa198',number:'#d33682',comment:'#839496',variable:'#93a1a1',fn:'#268bd2',type:'#b58900',operator:'#93a1a1',red:'#dc322f',green:'#859900',yellow:'#b58900',blue:'#268bd2',magenta:'#d33682',cyan:'#2aa198'},
  'high-contrast': {label:'High Contrast Dark',dark:true,bg:'#000000',fg:'#ffffff',panel:'#0c0c0c',border:'#ffffff',muted:'#cccccc',active:'#202020',selection:'#264f78',cursor:'#ffffff',accent:'#6fc3df',keyword:'#569cd6',control:'#ff9df5',string:'#f4b77d',number:'#b5cea8',comment:'#9acb85',variable:'#9cdcfe',fn:'#ffff80',type:'#4ec9b0',operator:'#ffffff',red:'#ff8080',green:'#a6e22e',yellow:'#ffff80',blue:'#80bfff',magenta:'#ff9df5',cyan:'#80ffff'},
} satisfies Record<string, Palette>;
export type ThemeId = keyof typeof THEMES;
export const DEFAULT_THEME: ThemeId = 'dark-plus';
export function normalizeTheme(value: unknown): ThemeId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(THEMES,value) ? value as ThemeId : DEFAULT_THEME;
}
export function palette(id: ThemeId): Palette { return THEMES[id]; }
export function applyPalette(el: HTMLElement, id: ThemeId): void {
  const p = palette(id);
  el.dataset.ideTheme = id;
  for (const key of ['bg','fg','panel','border','muted','active','selection','accent'] as const) {
    el.style.setProperty('--helli-ide-' + key, p[key]);
  }
}
export function terminalTheme(id: ThemeId) {
  const p = palette(id);
  return {background:p.bg,foreground:p.fg,cursor:p.cursor,cursorAccent:p.bg,selectionBackground:p.selection,
    black:p.dark?'#000000':'#000000',red:p.red,green:p.green,yellow:p.yellow,blue:p.blue,magenta:p.magenta,cyan:p.cyan,white:p.dark?'#d4d4d4':'#767676',
    brightBlack:p.muted,brightRed:p.red,brightGreen:p.green,brightYellow:p.yellow,brightBlue:p.blue,brightMagenta:p.magenta,brightCyan:p.cyan,brightWhite:p.dark?'#ffffff':'#595959'};
}
