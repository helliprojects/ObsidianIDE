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
// Require actual screenshot pixels as well as terminal buffer contents.
async function visibleTerminal(marker){
 await outputIncludes(marker);
 const stats=await browser.execute(()=>{
  const body=document.querySelector('.helli-ide-body');
  const tabs=document.querySelector('.helli-ide-tabs .is-active');
  const rows=document.querySelector('.helli-ide-session:not([hidden]) .xterm-rows');
  const r=body.getBoundingClientRect(), t=tabs?.getBoundingClientRect();
  return {x:r.left,y:r.top,w:r.width,h:r.height,vw:innerWidth,vh:innerHeight,bg:getComputedStyle(body).backgroundColor,tabWidth:t?.width??0,rows:rows?.textContent??''};
 });
 expect(stats.w).toBeGreaterThan(100);expect(stats.h).toBeGreaterThan(50);expect(stats.tabWidth).toBeGreaterThan(10);
 expect(stats.bg).toBe('rgb(30, 30, 30)');
 // xterm updates its buffer before its asynchronous DOM renderer paints.
 await browser.waitUntil(async()=>browser.execute(m=>{
  const rows=document.querySelector('.helli-ide-session:not([hidden]) .xterm-rows');
  return (rows?.textContent??'').replace(/\s/g,'').includes(m.replace(/\s/g,''));
 },marker),{timeout:8000,timeoutMsg:'Output reached the PTY buffer but did not render: '+marker});
 // PNG from the real WebDriver screenshot, not DOM or buffer. Sample central area:
 // dark terminal background and enough light glyph pixels to rule out a blank panel.
 await browser.waitUntil(async()=>{
  const png=await browser.takeScreenshot();
  const pixels=await browser.execute(async (encoded,r)=>{
   const img=new Image();img.src='data:image/png;base64,'+encoded;await img.decode();
   const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
   const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
   const sx=img.width/r.vw,sy=img.height/r.vh;
   const x=Math.max(0,Math.ceil((r.x+10)*sx)),y=Math.max(0,Math.ceil((r.y+5)*sy));
   const w=Math.min(img.width-x,Math.floor((r.w-20)*sx)),h=Math.min(img.height-y,Math.floor((r.h-10)*sy));
   if(w<=0||h<=0)return {dark:0,light:0};
   const data=ctx.getImageData(x,y,w,h).data;let dark=0,light=0;
   for(let i=0;i<data.length;i+=4){const [a,b,c]=[data[i],data[i+1],data[i+2]];if(a<55&&b<60&&c<70)dark++;if(a>150&&b>150&&c>150)light++;}
   return {dark:dark/(w*h),light};
  },png,stats);
  return pixels.dark>.45&&pixels.light>30;
 },{timeout:8000,timeoutMsg:'Screenshot has no visible dark terminal and light output pixels'});
}
async function clickRun(){
 const btn=$('.workspace-leaf.mod-active .helli-ide-run-action');
 await btn.waitForDisplayed();
 await btn.click();
 await expect($('.helli-ide-panel')).toBeDisplayed();
}
async function clickBar(label){
 const btn=$('.helli-ide-bar button[data-action="'+label.toLowerCase().replaceAll(' ','-').replace('+','new')+'"]');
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
  await visibleTerminal('HELLO_STUDENT');
  await outputIncludes('[Process exited: 0]');
 });
 it('places the panel below the editor and retains output when switching notes',async()=>{
  await openFile('hello.js');await clickRun();
  await visibleTerminal('JS_DEVLAB_OK');
  await outputIncludes('[Process exited: 0]');
  const g=await geometry();
  expect(g.height).toBeGreaterThan(100);
  expect(g.bodyHeight).toBeGreaterThan(50);
  expect(g.overlap).toBeLessThanOrEqual(3);
  expect(g.bottomGap).toBeLessThanOrEqual(3);
  await openFile('Welcome.md');
  await expect($('.helli-ide-panel')).toBeDisplayed();
  await visibleTerminal('JS_DEVLAB_OK');
  await browser.executeObsidianCommand('obsidian-ide:toggle-terminal');
  await expect($('.helli-ide-panel')).not.toBeDisplayed();
  await browser.executeObsidianCommand('obsidian-ide:toggle-terminal');
  await expect($('.helli-ide-panel')).toBeDisplayed();
  await visibleTerminal('JS_DEVLAB_OK');
 });
 it('runs JavaScript independently using the bundled Node runtime',async()=>{
  await openFile('hello.js');await clickRun();
  await visibleTerminal('JS_DEVLAB_OK');
  await outputIncludes('[Process exited: 0]');
 });
 it('resizes the panel with an actual pointer drag',async()=>{
  await openFile('hello.js');await clickRun();await visibleTerminal('JS_DEVLAB_OK');
  const initial=await geometry();
  const grip=await browser.execute(()=>{
   const r=document.querySelector('.helli-ide-grip').getBoundingClientRect();
   const x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2);return {x,y,hit:document.elementFromPoint(x,y)?.className};
  });
  expect(grip.hit).toContain('helli-ide-grip');
  await browser.action('pointer',{parameters:{pointerType:'mouse'}}).move({x:grip.x,y:grip.y,origin:'viewport'}).down({button:0}).move({x:grip.x,y:grip.y-75,duration:300,origin:'viewport'}).up({button:0}).perform();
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
  await visibleTerminal('HELLI_SHELL_OK');
  await $('.helli-ide-tab.is-active .helli-ide-tab-close').click();
  await expect($('.helli-ide-panel')).not.toBeDisplayed();
 });
 it('closes inactive and active terminal tabs independently',async()=>{
  await openFile('hello.js');await clickRun();await visibleTerminal('JS_DEVLAB_OK');
  await clickBar('+ Shell');
  await expect($('.helli-ide-tab.is-active .helli-ide-tab-select')).toHaveText('Shell 1');
  await $('button[aria-label="Close Run"]').click();
  await expect($('button[aria-label="Close Run"]')).not.toExist();
  await expect($('.helli-ide-tab.is-active .helli-ide-tab-select')).toHaveText('Shell 1');
  await clickBar('+ Shell');
  await expect($('.helli-ide-tab.is-active .helli-ide-tab-select')).toHaveText('Shell 2');
  await $('button[aria-label="Close Shell 2"]').click();
  await expect($('.helli-ide-tab.is-active .helli-ide-tab-select')).toHaveText('Shell 1');
  await $('button[aria-label="Close Shell 1"]').click();
  await expect($('.helli-ide-panel')).not.toBeDisplayed();
 });
 it('creates code from the file explorer context menu',async()=>{
  await browser.executeObsidian(async ({app})=>{
   const folder=app.vault.getAbstractFileByPath('Code menu test');
   if(!folder)await app.vault.createFolder('Code menu test');
   const leaf=app.workspace.getLeavesOfType('file-explorer')[0];
   if(leaf)await app.workspace.revealLeaf(leaf);
  });
  const folder=$('.nav-folder-title[data-path="Code menu test"]');
  await folder.waitForDisplayed();
  await folder.click({button:'right'});
  const item=$('//div[contains(@class,"menu-item-title") and normalize-space(.)="New code"]');
  await item.waitForDisplayed();await item.click();
  const input=$('.helli-new-code-name');
  await input.waitForDisplayed();await input.setValue('created test');
  await $('.helli-new-code-create').click();
  await browser.waitUntil(async()=>browser.executeObsidian(({app})=>app.workspace.getActiveFile()?.path==='Code menu test/created test.py'),{timeout:10000});
  await expect($('.workspace-leaf.mod-active .helli-ide-editor .cm-content')).toBeDisplayed();
  await browser.executeObsidian(async ({app})=>{
   const file=app.vault.getAbstractFileByPath('Code menu test/created test.py');
   if(file)await app.vault.delete(file);
   const folder=app.vault.getAbstractFileByPath('Code menu test');
   if(folder)await app.vault.delete(folder, true);
  });
 });
 it('disables and re-enables the installed plugin without leaving workspace layout changes',async()=>{
  await openFile('hello.js');await clickRun();await visibleTerminal('JS_DEVLAB_OK');
  await openFile('Welcome.md');
  await browser.executeObsidian(async ({app})=>{await app.plugins.disablePlugin('obsidian-ide');});
  await browser.waitUntil(async()=>browser.execute(()=>!document.querySelector('.helli-ide-panel')&&!document.querySelector('.helli-ide-root')&&!document.querySelector('[style*="--helli-ide-height"]')),{timeout:10000,timeoutMsg:'Plugin left layout changes after disable'});
  await browser.executeObsidian(async ({app})=>{await app.plugins.enablePlugin('obsidian-ide');});
  await browser.waitUntil(async()=>browser.executeObsidian(({app})=>!!app.plugins.plugins['obsidian-ide']),{timeout:10000});
  await openFile('hello.js');await clickRun();await visibleTerminal('JS_DEVLAB_OK');
 });
 it('places Run in the view header and applies saved IDE themes to open editors and terminals',async()=>{
  await openFile('hello.js');
  const header=await browser.execute(()=>{
   const run=document.querySelector('.workspace-leaf.mod-active .helli-ide-run-action');
   const more=run?.parentElement?.querySelector('.view-action.mod-more, .view-action[aria-label="More options"]');
   return {inHeader:!!run?.closest('.view-header'),adjacent:!!more&&run.nextElementSibling===more};
  });
  expect(header.inHeader).toBe(true);expect(header.adjacent).toBe(true);
  await clickRun();await visibleTerminal('JS_DEVLAB_OK');
  const original=await terminalText();
  async function settingsTheme(id){
   await browser.executeObsidian(async ({app})=>{await app.setting.open();});
   // Wait until Obsidian has built the Settings dialog before selecting the
   // plugin tab. This keeps openTabById from racing the dialog construction.
   await browser.waitUntil(async()=>browser.execute(()=>!!document.querySelector('.modal.mod-settings .vertical-tab-nav-item')),{timeout:15000,timeoutMsg:'Settings dialog did not finish opening'});
   await browser.executeObsidian(({app})=>{app.setting.openTabById(app.plugins.plugins['obsidian-ide'].manifest.id);});
   const select=$('.helli-ide-theme-select');
   await select.waitForDisplayed({timeout:15000});
   await select.selectByAttribute('value',id);
   await browser.waitUntil(async()=>browser.executeObsidian(({app},theme)=>app.plugins.plugins['obsidian-ide']?.panel?.el.dataset.ideTheme===theme,id),{timeout:5000});
   await browser.executeObsidian(({app})=>app.setting.close());
  }
  try{
   for(const [id,bg] of [['light-plus','rgb(255, 255, 255)'],['monokai','rgb(39, 40, 34)']]){
    await settingsTheme(id);
    const result=await browser.execute(()=>{
     const editor=document.querySelector('.workspace-leaf.mod-active .helli-ide-editor .cm-editor');
     const term=document.querySelector('.helli-ide-body');
     return {editor:getComputedStyle(editor).backgroundColor,terminal:getComputedStyle(term).backgroundColor};
    });
    expect(result.editor).toBe(bg);expect(result.terminal).toBe(bg);
    expect(await terminalText()).toBe(original);
   }
   await browser.executeObsidian(async ({app})=>{
    const data=await app.plugins.plugins['obsidian-ide'].loadData();
    if(data.theme!=='monokai')throw Error('Theme not persisted');
   });
  }finally{
   await browser.executeObsidian(async ({app})=>{
    const plugin=app.plugins.plugins['obsidian-ide'];
    await plugin.lifecycle.settings.setTheme('dark-plus');
    app.setting.close();
   });
  }
 });
 it('shows readable terminal output in both themes',async()=>{
  const getTheme=()=>browser.execute(()=>document.body.classList.contains('theme-dark')?'dark':'light');
  const original=await getTheme();
  async function setTheme(theme){
   if(await getTheme()===theme)return;
   // Official Obsidian command since 1.10.3; avoid undocumented app.getConfig.
   await browser.executeObsidianCommand('theme:toggle-light-dark');
   await browser.waitUntil(async()=>await getTheme()===theme,{timeout:8000,timeoutMsg:'Theme did not switch to '+theme});
  }
  try{
   for(const theme of ['light','dark']){
    await setTheme(theme);
    await closeSessions();await openFile('hello.js');await clickRun();await visibleTerminal('JS_DEVLAB_OK');
    await browser.saveScreenshot(process.env.DEVLAB_ROOT+'/.devlab-reports/theme-'+theme+'.png');
   }
  }finally{await setTheme(original);}
 });

});
