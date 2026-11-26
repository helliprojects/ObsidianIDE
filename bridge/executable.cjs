const {statSync}=require('node:fs');
const path=require('node:path').win32;

function isFile(file) {
  try { return statSync(file).isFile(); }
  catch (e) { if (e.code==='ENOENT'||e.code==='ENOTDIR') return false; throw e; }
}

// node-pty's Windows native search neither appends .exe nor reliably
// handles all PATH entries. Resolve the executable before passing it to PTY.
// Bare names search absolute PATH entries only, never the student project cwd.
function resolveWindowsExecutable(command, cwd, env=process.env, fileExists=isFile) {
  const name=command.trim();
  if (!name||name.includes('\0')) throw Error('Invalid executable name');
  const explicit=path.isAbsolute(name)||/[\\/]/.test(name)||/^[a-z]:/i.test(name);
  const ext=path.extname(name);
  if (ext&&!/^\.(exe|com)$/i.test(ext)) throw Error('Select a Windows .exe or .com executable: '+name);
  const names=ext?[name]:[name+'.exe',name+'.com'];
  const pathKey=Object.keys(env).find(k=>k.toLowerCase()==='path');
  const dirs=(pathKey?env[pathKey]||'':'').split(';').map(s=>s.trim().replace(/^"(.*)"$/,'$1')).filter(s=>/^(?:[A-Za-z]:[\\/]|\\\\)/.test(s));
  const candidates=explicit?names.map(n=>path.resolve(cwd,n)):dirs.flatMap(d=>names.map(n=>path.join(d,n)));
  for (const candidate of candidates) if(fileExists(candidate)) return candidate;
  throw Error('Executable not found: '+name+'. Install it or set its absolute executable path in Obsidian IDE settings.');
}

function resolveExecutable(command,cwd) {
  return process.platform==='win32'?resolveWindowsExecutable(command,cwd):command;
}
module.exports={resolveExecutable,resolveWindowsExecutable};
