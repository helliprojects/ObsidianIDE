import {browser,$,expect} from '@wdio/globals';

async function openFile(path){
 await browser.executeObsidian(async ({app},p)=>{
  const file=app.vault.getAbstractFileByPath(p);
  if(!file)throw Error('Missing fixture: '+p);
  await app.workspace.getLeaf(false).openFile(file);
 },path);
 await browser.waitUntil(async()=>browser.executeObsidian(({app},p)=>app.workspace.getActiveFile()?.path===p,path),{timeout:15000,timeoutMsg:'Active file did not change: '+path});
}
async function terminalText(){
 return browser.executeObsidian(({app})=>{
  const term=app.plugins.plugins['obsidian-ide']?.panel?.active?.term;
  if(!term)return '';
  const b=term.buffer.active;
  return Array.from({length:b.length},(_,i)=>b.getLine(i)?.translateToString(true)||'').join('\n');
 });
}
async function outputIncludes(s){
 try{await browser.waitUntil(async()=> (await terminalText()).includes(s),{timeout:20000,timeoutMsg:'Missing terminal output: '+s});}
 catch(e){throw Error(String(e)+'\nActual terminal:\n'+(await terminalText()).slice(-4000));}
}
async function clickRun(){
 const btn=$('.workspace-leaf.mod-active .helli-ide-editor-bar button');
 await btn.waitForDisplayed();
 await btn.click();
 await expect($('.helli-ide-panel')).toBeDisplayed();
}
async function clickBar(label){
 const btn=$('.helli-ide-bar button='+label);
 await btn.waitForDisplayed();await btn.click();
}
async function typeTerminal(value){
 // The Run/select action focuses xterm's textarea. Assert real keyboard focus;
 // use WebDriver keyboard events (not PTY injection or a mocked terminal).
 await browser.waitUntil(async()=>browser.execute(()=>document.activeElement?.matches('.helli-ide-panel .xterm-helper-textarea')===true),{timeout:5000,timeoutMsg:'Terminal does not own keyboard focus'});
 for(const char of value)await browser.keys(char);
 await browser.keys('\uE007');
}
async function closeSessions(){
 await browser.executeObsidian(({app})=>{
  const panel=app.plugins.plugins['obsidian-ide']?.panel;
  if(panel)while(panel.active)panel.closeActive();
 });
}
async function geometry(){
 return browser.execute(()=>{
  const panel=document.querySelector('.helli-ide-panel').getBoundingClientRect();
  const editor=document.querySelector('.workspace-leaf.mod-active .helli-ide-editor-host').getBoundingClientRect();
  const root=document.querySelector('.helli-ide-root').getBoundingClientRect();
  const body=document.querySelector('.helli-ide-body').getBoundingClientRect();
  return {height:panel.height,overlap:editor.bottom-panel.top,bottomGap:Math.abs(root.bottom-panel.bottom),bodyHeight:body.height};
 });
}
describe('Obsidian IDE desktop',()=>{
 beforeEach(async()=>{await closeSessions();});
 after(async()=>{await closeSessions();});
 it('opens Python and accepts real keyboard input',async()=>{
  await openFile('hello.py');
  await expect($('.workspace-leaf.mod-active .helli-ide-editor .cm-content')).toBeDisplayed();
  await clickRun();
  await outputIncludes('YOUR_NAME:');
  await typeTerminal('STUDENT');
  await outputIncludes('HELLO_STUDENT');
  await outputIncludes('[Process exited: 0]');
 });
 it('places the panel below the editor and retains output when switching notes',async()=>{
  await openFile('hello.js');await clickRun();
  await outputIncludes('JS_DEVLAB_OK');
  await outputIncludes('[Process exited: 0]');
  const g=await geometry();
  expect(g.height).toBeGreaterThan(100);
  expect(g.bodyHeight).toBeGreaterThan(50);
  expect(g.overlap).toBeLessThanOrEqual(3);
  expect(g.bottomGap).toBeLessThanOrEqual(3);
  await openFile('Welcome.md');
  await expect($('.helli-ide-panel')).toBeDisplayed();
  await outputIncludes('JS_DEVLAB_OK');
  await browser.executeObsidianCommand('obsidian-ide:toggle-terminal');
  await expect($('.helli-ide-panel')).not.toBeDisplayed();
  await browser.executeObsidianCommand('obsidian-ide:toggle-terminal');
  await expect($('.helli-ide-panel')).toBeDisplayed();
  await outputIncludes('JS_DEVLAB_OK');
 });
 it('runs JavaScript independently using the bundled Node runtime',async()=>{
  await openFile('hello.js');await clickRun();
  await outputIncludes('JS_DEVLAB_OK');
  await outputIncludes('[Process exited: 0]');
 });
 it('resizes the panel with an actual pointer drag',async()=>{
  await openFile('hello.js');await clickRun();await outputIncludes('JS_DEVLAB_OK');
  const initial=await geometry();
  const grip=await browser.execute(()=>{
   const r=document.querySelector('.helli-ide-grip').getBoundingClientRect();
   return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};
  });
  await browser.action('pointer').move({x:grip.x,y:grip.y}).down({button:0}).move({x:grip.x,y:grip.y-75,duration:300}).up({button:0}).perform();
  await browser.waitUntil(async()=>Math.abs((await geometry()).height-initial.height)>40,{timeout:5000,timeoutMsg:'Pointer drag did not resize panel'});
  const g=await geometry();expect(g.overlap).toBeLessThanOrEqual(3);expect(g.bottomGap).toBeLessThanOrEqual(3);
 });
 it('opens a real shell, accepts input and closes the session',async()=>{
  await openFile('Welcome.md');
  await browser.executeObsidianCommand('obsidian-ide:new-shell');
  await expect($('.helli-ide-panel')).toBeDisplayed();
  await browser.waitUntil(async()=>browser.executeObsidian(({app})=>app.plugins.plugins['obsidian-ide']?.panel?.active?.alive===true),{timeout:10000});
  // Distinct printed token: the echoed command cannot satisfy the assertion.
  if(process.platform==='win32')await typeTerminal("Write-Output ('HELLI_'+'SHELL_OK')");
  else await typeTerminal("printf 'HELLI_%s\\n' SHELL_OK");
  await outputIncludes('HELLI_SHELL_OK');
  await clickBar('Close tab');
  await expect($('.helli-ide-panel')).not.toBeDisplayed();
 });
});
