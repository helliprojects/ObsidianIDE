// External Node.js process. One PTY per bridge.
const readline = require('node:readline');
const { decodeLaunch } = require('./protocol.cjs');
const { resolveExecutable } = require('./executable.cjs');
let terminal, closing = false, stopping = false, exitTimer;
const send = msg => { if (!closing) process.stdout.write(JSON.stringify(msg)+'\n'); };
function terminate() {
 if(closing||stopping)return;
 if(!terminal) return finish(0);
 stopping=true;
 try {terminal.kill();} catch(e) {send({type:'error',data:String(e)});}
 if(!exitTimer&&!closing) {exitTimer=setTimeout(()=>{send({type:'error',data:'PTY did not confirm termination'});finish(1);},5000);exitTimer.unref();}
}
function finish(code) {
 if(closing)return;closing=true;clearTimeout(exitTimer);
 process.stdout.end(()=>process.exit(code));
}
process.stdin.on('end',terminate);
process.on('SIGTERM',terminate);
process.on('SIGINT',terminate);
process.stdout.on('error',()=>{try{terminal?.kill();}catch{}process.exit(1);});
try {
 const spec=decodeLaunch(process.argv[2]);
 const pty=require('node-pty');
 const command=resolveExecutable(spec.command,spec.cwd);
 // Bundled ConPTY avoids the legacy AttachConsole process-list race.
 const windowsOptions=process.platform==='win32'&&['x64','arm64'].includes(process.arch)?{useConpty:true,useConptyDll:true}:{};
 terminal=pty.spawn(command,spec.args,{...windowsOptions,name:'xterm-256color',cols:spec.cols,rows:spec.rows,cwd:spec.cwd,env:{...process.env,TERM:'xterm-256color',PYTHONIOENCODING:'utf-8'}});
 terminal.onData(data=>send({type:'data',data}));
 terminal.onExit(({exitCode,signal})=>{send({type:'exit',code:exitCode,signal});finish(0);});
 const rl=readline.createInterface({input:process.stdin,crlfDelay:Infinity});
 rl.on('line',line=>{if(closing)return;try{const m=JSON.parse(line);if(m.type==='write'&&typeof m.data==='string')terminal.write(m.data);else if(m.type==='resize'&&Number.isInteger(m.cols)&&Number.isInteger(m.rows)&&m.cols>0&&m.rows>0&&m.cols<=1000&&m.rows<=1000)terminal.resize(m.cols,m.rows);else if(m.type==='kill')terminate();}catch(e){send({type:'error',data:String(e)});}});
 send({type:'ready'});
} catch(e){send({type:'error',data:String(e)});finish(1);}
