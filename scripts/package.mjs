import { cp, mkdir, readFile, writeFile, chmod, access, rm } from 'node:fs/promises';
import { constants } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fixPtyPermissions } from './fix-pty.mjs';
const root=process.cwd();
const pkg=JSON.parse(await readFile('package.json','utf8'));
const manifest=JSON.parse(await readFile('manifest.json','utf8'));
if(pkg.version!==manifest.version)throw Error('Version mismatch');
const target=process.platform+'-'+process.arch;
const out=resolve('dist','obsidian-ide');
await rm(out,{recursive:true,force:true});
await mkdir(join(out,'bridge'),{recursive:true});
await mkdir(join(out,'runtime'),{recursive:true});
for(const file of ['manifest.json','main.js','styles.css','README.md'])await cp(join(root,file),join(out,file));
await cp('docs',join(out,'docs'),{recursive:true});
await cp('examples',join(out,'examples'),{recursive:true});
for(const file of ['pty.cjs','protocol.cjs','executable.cjs'])await cp(join('bridge',file),join(out,'bridge',file));
const nativePackage=JSON.parse(await readFile('node_modules/node-pty/package.json','utf8'));
await writeFile(join(out,'bridge','package.json'),JSON.stringify({name:'obsidian-ide-bridge',private:true,version:pkg.version,dependencies:{'node-pty':nativePackage.version}},null,2));
const npmCli=process.env.npm_execpath;if(!npmCli)throw Error('Use npm run package');
const child=spawnSync(process.execPath,[npmCli,'install','--omit=dev','--no-audit','--no-fund'],{cwd:join(out,'bridge'),stdio:'inherit',shell:false});
if(child.error||child.status!==0)throw child.error||Error('Bridge npm install failed');
await fixPtyPermissions(join(out,'bridge','node_modules','node-pty'));
const runtime=join(out,'runtime',process.platform==='win32'?'node.exe':'node');
await cp(process.execPath,runtime);if(process.platform!=='win32')await chmod(runtime,0o755);
const dirs=[dirname(process.execPath),dirname(dirname(process.execPath))];
let copied=false;
for(const d of dirs)for(const name of ['LICENSE','LICENSE.txt']){
 const source=join(d,name);try{await access(source,constants.R_OK);await cp(source,join(out,'runtime','NODE-LICENSE.txt'));copied=true;break;}catch{}
 if(copied)break;
}
if(!copied)throw Error('Node distribution LICENSE not found; use official setup-node distribution');
await writeFile(join(out,'BUILD-INFO.json'),JSON.stringify({version:pkg.version,platform:process.platform,arch:process.arch,node:process.version,nodePty:nativePackage.version,commit:process.env.GITHUB_SHA||null},null,2));
console.log('Packaged directory: '+out+' ('+target+')');
