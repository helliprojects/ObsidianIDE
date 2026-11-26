const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {createInterface}=require('node:readline');
const {mkdtempSync,rmSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join,resolve}=require('node:path');
const packaged=process.env.IDE_TEST_PACKAGED==='1';
const bridge=process.env.IDE_TEST_BRIDGE||resolve(__dirname,packaged?'../dist/obsidian-ide/bridge/pty.cjs':'../bridge/pty.cjs');
const node=process.env.IDE_TEST_NODE||(packaged?resolve(__dirname,'../dist/obsidian-ide/runtime',process.platform==='win32'?'node.exe':'node'):process.execPath);
function session(t, spec, onMessage) {
 return new Promise((resolveResult,reject)=>{
  const child=spawn(node,[bridge,JSON.stringify({...spec,cols:80,rows:24})],{stdio:'pipe',windowsHide:true});
  let output='',errors=[],exit,settled=false;
  const timeout=setTimeout(()=>{child.stdin.end();child.kill();reject(Error('PTY timeout: '+output+' '+errors.join(' ')));},15000);
  const send=m=>{if(child.stdin.writable)child.stdin.write(JSON.stringify(m)+'\n');};
  child.stdin.on('error',()=>{});
  child.stderr.on('data',d=>errors.push(String(d)));
  t.after(()=>{clearTimeout(timeout);if(child.exitCode===null&&child.signalCode===null){child.stdin.end();child.kill();}});
  child.on('error',e=>{clearTimeout(timeout);reject(e);});
  createInterface({input:child.stdout,crlfDelay:Infinity}).on('line',line=>{
   try {const m=JSON.parse(line);if(m.type==='data')output+=m.data;if(m.type==='error')errors.push(m.data);if(m.type==='exit')exit=m;onMessage?.({m,output,send});}
   catch(e){reject(e);child.stdin.end();}
  });
  child.on('close',code=>{clearTimeout(timeout);if(settled)return;settled=true;resolveResult({output,errors,exit,code});});
 });
}
test('interactive Python input and output, unicode path and arguments',{timeout:20000},async t=>{
 const cwd=mkdtempSync(join(tmpdir(),'obsidian-ide '));t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 const file=join(cwd,'تمرین hello.py');writeFileSync(file,"name = input('YOUR_NAME: ')\nprint('HELLO_' + name)\n");
 let sent=false;
 const r=await session(t,{command:process.env.IDE_TEST_PYTHON||(process.platform==='win32'?'python':'python3'),args:['-u',file],cwd},({output,send})=>{if(!sent&&output.includes('YOUR_NAME:')){sent=true;send({type:'resize',cols:100,rows:30});send({type:'write',data:'STUDENT\r'});}});
 assert.deepEqual(r.errors,[]);assert.equal(r.code,0);assert.equal(r.exit?.code,0);assert.match(r.output,/HELLO_STUDENT/);
});
test('Node process reports nonzero exit status',{timeout:20000},async t=>{
 const r=await session(t,{command:node,args:['-e','console.log("EXIT_TEST"); process.exit(7)'],cwd:process.cwd()});
 assert.deepEqual(r.errors,[]);assert.match(r.output,/EXIT_TEST/);assert.equal(r.exit?.code,7);assert.equal(r.code,0);
});
test('Stop terminates a running process',{timeout:20000},async t=>{
 let sent=false;
 const r=await session(t,{command:node,args:['-e','console.log("WAITING");setInterval(()=>{},1000)'],cwd:process.cwd()},({output,send})=>{if(!sent&&output.includes('WAITING')){sent=true;send({type:'kill'});}});
 assert.equal(sent,true);assert.deepEqual(r.errors,[]);assert.ok(r.exit,'PTY did not confirm exit');assert.equal(r.code,0);
});

test('missing executable returns an actionable error on Windows',{skip:process.platform!=='win32',timeout:20000},async t=>{
 const r=await session(t,{command:'obsidian-ide-nonexistent-executable',args:[],cwd:process.cwd()});
 assert.equal(r.code,1);assert.match(r.errors.join(' '),/Executable not found: obsidian-ide-nonexistent-executable/);
});
