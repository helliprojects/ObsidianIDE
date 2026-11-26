import { chmod, stat, cp, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// node-pty 1.1.0 macOS prebuilds can ship spawn-helper with mode 0644:
// https://github.com/microsoft/node-pty/issues/850
export async function fixPtyPermissions(packageRoot) {
  if (process.platform==='win32'&&['x64','arm64'].includes(process.arch)) {
    // node-pty puts its DLL next to build/Release, even when it loads a
    // prebuilt conpty.node from prebuilds/win32-<arch>. Match the loader.
    const release=join(packageRoot,'build','Release','conpty');
    const candidates=[join(packageRoot,'build','Release'),join(packageRoot,'build','Debug'),join(packageRoot,'prebuilds','win32-'+process.arch)];
    let found=false;
    for(const dir of candidates) {
      try { if(!(await stat(join(dir,'conpty.node'))).isFile())continue; }
      catch(e){if(e.code==='ENOENT')continue;throw e;}
      found=true;
      const dest=join(dir,'conpty');
      await mkdir(dest,{recursive:true});
      for(const name of ['conpty.dll','OpenConsole.exe']) {
        const target=join(dest,name);
        try {if((await stat(target)).isFile())continue;}
        catch(e){if(e.code!=='ENOENT')throw e;}
        await cp(join(release,name),target);
      }
      console.log('Bundled ConPTY ready: '+dest);
    }
    if(!found)throw Error('Windows conpty.node not found');
    return;
  }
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
