const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve, dirname } = require('node:path');
const dir = mkdtempSync(join(tmpdir(), 'obsidian-ide-architecture-'));
const paths = [
  'execution/PythonRunner', 'execution/JavaScriptRunner', 'execution/ExecutionManager',
  'terminal/TerminalProtocol', 'core/EventBus', 'editor/CodeFileName',
  'editor/LanguageRegistry', 'themes/ThemeRegistry', 'themes/EditorTheme',
];
try {
  buildSync({
    entryPoints: paths.map(p => resolve(__dirname, '../src', p + '.ts')),
    outbase: resolve(__dirname, '../src'), outdir: dir,
    bundle: true, platform: 'node', format: 'cjs',
  });
  const { pythonSpec } = require(join(dir, paths[0] + '.js'));
  const { javascriptSpec } = require(join(dir, paths[1] + '.js'));
  const { ExecutionManager } = require(join(dir, paths[2] + '.js'));
  const { parseBridgeMessage } = require(join(dir, paths[3] + '.js'));
  const { EventBus } = require(join(dir, paths[4] + '.js'));
  const { codeFileName } = require(join(dir, paths[5] + '.js'));
  const { CODE_EXTENSIONS, languageFor } = require(join(dir, paths[6] + '.js'));
  const { THEMES, normalizeTheme, terminalTheme } = require(join(dir, paths[7] + '.js'));
  const { editorTheme } = require(join(dir, paths[8] + '.js'));
  test('theme IDs are safe, complete, and shared by editor and terminal', () => {
    assert.equal(normalizeTheme(undefined), 'dark-plus');
    assert.equal(normalizeTheme('__proto__'), 'dark-plus');
    for (const [id,p] of Object.entries(THEMES)) {
      assert.equal(normalizeTheme(id), id);
      assert.equal(terminalTheme(id).background,p.bg);
      assert.equal(terminalTheme(id).foreground,p.fg);
      for (const [key,value] of Object.entries(p)) {
        if (key !== 'label' && key !== 'dark') assert.match(value, /^#[0-9a-f]{6}$/i);
      }
      assert.equal(editorTheme(id).length,2);
    }
  });
  test('new code filenames are portable and match the selected language', () => {
    assert.equal(codeFileName('تمرین', 'py'), 'تمرین.py');
    assert.equal(codeFileName('hello.JS', 'js'), 'hello.js');
    assert.equal(codeFileName('my lesson', 'js'), 'my lesson.js');
    assert.equal(codeFileName('page', 'html'), 'page.html');
    assert.equal(codeFileName('page.HTM', 'html'), 'page.html');
    assert.equal(codeFileName('site', 'css'), 'site.css');
    assert.equal(codeFileName('config.yml', 'yaml'), 'config.yaml');
    assert.equal(codeFileName('data.JSON', 'json'), 'data.json');
    for (const bad of ['', '../test', 'a/b', 'CON', '.py', 'test.js', 'test.css', 'test.']) {
      assert.throws(() => codeFileName(bad, 'py'));
    }
    assert.throws(() => codeFileName('page.css', 'html'));
  });
  test('registered files receive their matching CodeMirror language support', () => {
    assert.deepEqual([...CODE_EXTENSIONS], ['py', 'js', 'html', 'htm', 'css', 'yaml', 'yml', 'json']);
    for (const extension of CODE_EXTENSIONS) assert.ok(languageFor(extension), extension);
    assert.ok(languageFor('HTML'));
    assert.ok(languageFor('YML'));
  });
  test('only Python and JavaScript files can be run', () => {
    const launches = [];
    const manager = new ExecutionManager(
      { config: { python: 'python3' } },
      { localPath: path => path },
      { nodeExecutable: () => 'node' },
      { getPanel: () => ({ launch: (...args) => launches.push(args) }) },
    );
    manager.runFile('/vault/main.py', 'py');
    manager.runFile('/vault/main.js', 'js');
    assert.equal(launches.length, 2);
    assert.deepEqual(launches[0][1], pythonSpec('python3', '/vault/main.py'));
    assert.deepEqual(launches[1][1], javascriptSpec('node', '/vault/main.js'));
    for (const extension of ['html', 'css', 'yaml', 'json']) {
      assert.throws(() => manager.runFile('/vault/file.' + extension, extension), /only for Python/);
    }
    assert.equal(launches.length, 2);
  });
  test('runners preserve Unicode paths and pass separate arguments', () => {
    const file = join(tmpdir(), 'تمرین & hello.py');
    assert.deepEqual(pythonSpec('python3', file), { command: 'python3', args: ['-u', file], cwd: dirname(file) });
    assert.deepEqual(javascriptSpec('node', file), { command: 'node', args: [file], cwd: dirname(file) });
  });
  test('terminal protocol accepts valid messages and rejects malformed payloads', () => {
    assert.deepEqual(parseBridgeMessage('{"type":"ready"}'), { type: 'ready' });
    assert.deepEqual(parseBridgeMessage('{"type":"data","data":"hello"}'), { type: 'data', data: 'hello' });
    assert.deepEqual(parseBridgeMessage('{"type":"error","data":"error"}'), { type: 'error', data: 'error' });
    assert.deepEqual(parseBridgeMessage('{"type":"exit","code":7}'), { type: 'exit', code: 7 });
    for (const bad of ['null', '{}', '{"type":"data","data":7}', '{"type":"exit","code":"7"}', 'not json']) {
      assert.throws(() => parseBridgeMessage(bad));
    }
  });
  test('event subscriptions can be removed and disposed', () => {
    const bus = new EventBus();
    const values = [];
    const off = bus.on('layoutChange', value => values.push(value));
    bus.emit('layoutChange', 1);
    off();
    bus.emit('layoutChange', 2);
    bus.on('layoutChange', value => values.push(value));
    bus.clear();
    bus.emit('layoutChange', 3);
    assert.deepEqual(values, [1]);
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
