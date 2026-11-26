import { chmod, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// node-pty 1.1.0 macOS prebuilds can ship spawn-helper with mode 0644:
// https://github.com/microsoft/node-pty/issues/850
export async function fixPtyPermissions(packageRoot) {
  if (process.platform !== 'darwin') return;
  const candidates = [
    join(packageRoot, 'prebuilds', 'darwin-' + process.arch, 'spawn-helper'),
    join(packageRoot, 'build', 'Release', 'spawn-helper'),
    join(packageRoot, 'build', 'Debug', 'spawn-helper')
  ];
  let found = false;
  for (const helper of candidates) {
    try { if (!(await stat(helper)).isFile()) continue; }
    catch(e) { if(e.code==='ENOENT') continue; throw e; }
    await chmod(helper, 0o755);
    found = true;
    console.log('PTY helper executable: ' + helper);
  }
  if (!found) throw Error('No macOS node-pty spawn-helper found');
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  await fixPtyPermissions(resolve('node_modules','node-pty'));
}
