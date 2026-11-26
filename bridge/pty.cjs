// Runs in external Node.js, not Obsidian's Electron ABI. One PTY per bridge.
const readline = require('node:readline');
const { decodeLaunch } = require('./protocol.cjs');
let terminal, closing = false;
const send = msg => { if (!closing) process.stdout.write(JSON.stringify(msg)+'\n'); };
function shutdown(){ if(closing)return; closing=true; try{terminal?.kill();}catch{} process.exit(0); }
process.stdin.on('end',shutdown);
process.on('SIGTERM',shutdown);
process.stdout.on('error',shutdown);
try {
  const spec = decodeLaunch(process.argv[2]);
  const pty = require('node-pty');
  terminal = pty.spawn(spec.command,spec.args,{name:'xterm-256color',cols:spec.cols,rows:spec.rows,cwd:spec.cwd,env:{...process.env,TERM:'xterm-256color',PYTHONIOENCODING:'utf-8'}});
  terminal.onData(data=>send({type:'data',data}));
  terminal.onExit(({exitCode,signal})=>{send({type:'exit',code:exitCode,signal});closing=true;process.stdout.end(()=>process.exit(0));});
  const rl=readline.createInterface({input:process.stdin,crlfDelay:Infinity});
  rl.on('line',line=>{try{const m=JSON.parse(line);if(m.type==='write'&&typeof m.data==='string')terminal.write(m.data);else if(m.type==='resize'&&Number.isInteger(m.cols)&&Number.isInteger(m.rows)&&m.cols>0&&m.rows>0)terminal.resize(m.cols,m.rows);else if(m.type==='kill')terminal.kill();}catch(e){send({type:'error',data:String(e)});}});
  send({type:'ready'});
} catch(e){send({type:'error',data:String(e)});process.stdout.end(()=>process.exit(1));}
