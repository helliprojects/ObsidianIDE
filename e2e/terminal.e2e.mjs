import {browser,$,expect} from '@wdio/globals';

async function openFile(path){
 await browser.executeObsidian(async ({app},p)=>{
  const file=app.vault.getAbstractFileByPath(p);
  if(!file)throw Error('Missing fixture: '+p);
  await app.workspace.getLeaf(false).openFile(file);
 },path);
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
 await browser.waitUntil(async()=> (await terminalText()).includes(s),{timeout:20000,timeoutMsg:'Missing terminal output: '+s});
}
describe('Obsidian IDE desktop',()=>{
 it('opens a code editor, runs Python, accepts terminal input and displays output',async()=>{
  await openFile('hello.py');
  await expect($('.helli-ide-editor .cm-content')).toBeDisplayed();
  await $('.helli-ide-editor-bar button').click();
  await expect($('.helli-ide-panel')).toBeDisplayed();
  await outputIncludes('YOUR_NAME:');
  await $('.helli-ide-body .hide-ide-session:not([hidden]) .xterm').click();
  await browser.keys(['S','T','U','D','E','N','T','Enter']);
  await outputIncludes('HELLO_STUDENT');
  await outputIncludes('[Process exited: 0]');
 });
 it('places the panel below the editor and retains the session when switching notes',async()=>{
  await openFile('hello.py');
  const geometry=await browser.execute(()=>{
   const panel=document.querySelector('.helli-ide-panel').getBoundingClientRect();
   const editor=document.querySelector('.helli-ide-editor-host').getBoundingClientRect();
   const root=document.querySelector('.helli-ide-root').getBoundingClientRect();
   return {height:panel.height,overlap:editor.bottom-panel.top,bottomGap:Math.abs(root.bottom-panel.bottom)};
  });
  expect(geometry.height).toBeGreaterThan(100);
  expect(geometry.overlap).toBeLessThanOrEqual(3);
  expect(geometry.bottomGap).toBeLessThanOrEqual(3);
  await openFile('Welcome.md');
  await expect($('.helli-ide-panel')).toBeDisplayed();
  await outputIncludes('HELLO_STUDENT');
  await browser.executeObsidianCommand('obsidian-ide:toggle-terminal');
  await expect($('.helli-ide-panel')).not.toBeDisplayed();
  await browser.executeObsidianCommand('obsidian-ide:toggle-terminal');
  await expect($('.helli-ide-panel')).toBeDisplayed();
  await outputIncludes('HELLO_STUDENT');
 });
 it('runs JavaScript using the bundled Node runtime',async()=>{
  await openFile('hello.js');
  await $('.helli-ide-editor-bar button').click();
  await outputIncludes('JS_DEVLAB_OK');
  await outputIncludes('[Process exited: 0]');
 });
});
