import { App, FileSystemAdapter, Notice, Plugin, PluginSettingTab, Setting, TextFileView, WorkspaceLeaf } from 'obsidian';
import { EditorState, Compartment } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { indentWithTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { spawn, ChildProcessWithoutNullStreams } from 'node:child_process';
import { createInterface } from 'node:readline';
import { dirname, join } from 'node:path';
import { existsSync } from 'node:fs';

const VIEW='helli-code-editor';
type Config={node:string;python:string;shell:string;terminalHeight:number};
type Spec={command:string;args:string[];cwd:string};
const defaults:Config={node:'',terminalHeight:240,python:process.platform==='win32'?'python':'python3',shell:process.platform==='win32'?'powershell.exe':(process.env.SHELL||'/bin/bash')};

class Session {
  host:HTMLElement; term:Terminal; fit=new FitAddon(); child?:ChildProcessWithoutNullStreams; alive=false; disposed=false;
  constructor(parent:HTMLElement){
    this.host=parent.createDiv({cls:'helli-ide-session'});
    this.term=new Terminal({cursorBlink:true,scrollback:5000,fontSize:13,allowProposedApi:false,theme:{background:'#17191f',foreground:'#e5e7eb'}});
    this.term.loadAddon(this.fit);this.term.open(this.host);
    this.host.addEventListener('pointerdown',()=>this.term.focus());
    this.term.onData(data=>this.send({type:'write',data}));
    this.term.onResize(({cols,rows})=>this.send({type:'resize',cols,rows}));
  }
  resize(){if(this.host.isConnected&&!this.host.hidden&&this.host.clientWidth>20&&this.host.clientHeight>20)try{this.fit.fit();this.term.refresh(0,this.term.rows-1);}catch{/* Layout may be hidden. */}}
  send(msg:object){if(this.child?.stdin.writable&&!this.child.stdin.destroyed)this.child.stdin.write(JSON.stringify(msg)+'\n');}
  start(node:string,bridge:string,spec:Spec){
    this.resize();
    const child=spawn(node,[bridge,JSON.stringify({...spec,cols:this.term.cols,rows:this.term.rows})],{cwd:dirname(bridge),windowsHide:true,stdio:'pipe'});
    this.child=child;this.alive=true;
    child.stdin.on('error',()=>{});
    child.stderr.on('data',data=>{if(!this.disposed)this.term.write(String(data));});
    createInterface({input:child.stdout,crlfDelay:Infinity}).on('line',line=>{
      if(this.disposed)return;
      try{const m=JSON.parse(line);if(m.type==='data')this.term.write(m.data);else if(m.type==='error')this.term.writeln('\r\n[Error] '+m.data);else if(m.type==='exit'){this.alive=false;this.term.writeln('\r\n[Process exited: '+m.code+']');}}catch{this.term.writeln('\r\n[Invalid bridge message]');}
    });
    child.on('error',e=>{this.alive=false;if(!this.disposed)this.term.writeln('\r\n[Could not start Node.js bridge] '+e.message);});
    child.on('close',(code,signal)=>{if(this.alive&&!this.disposed)this.term.writeln('\r\n[Bridge closed: '+(signal??code)+']');this.alive=false;});
  }
  stop(){if(this.alive)this.send({type:'kill'});}
  dispose(){if(this.disposed)return;this.disposed=true;this.stop();const child=this.child;child?.stdin.end();if(child&&child.exitCode===null&&child.signalCode===null){const timer=setTimeout(()=>{if(child.exitCode===null&&child.signalCode===null)child.kill();},7000);timer.unref?.();child.once('close',()=>clearTimeout(timer));}this.term.dispose();this.host.remove();}
}

class Panel {
  el:HTMLElement; body:HTMLElement; tabs:HTMLElement; root?:HTMLElement; sessions=new Map<string,Session>(); active?:Session; visible=false; height=240; observer:ResizeObserver; drag?:AbortController; disposed=false;
  constructor(private plugin:IDE){
    this.height=Number.isFinite(plugin.config.terminalHeight)?Math.max(110,plugin.config.terminalHeight):240;
    this.el=document.createElement('section');this.el.className='helli-ide-panel';this.el.hidden=true;
    const grip=this.el.createDiv({cls:'helli-ide-grip'});grip.tabIndex=0;grip.setAttribute('role','separator');grip.setAttribute('aria-label','Resize terminal');grip.setAttribute('aria-orientation','horizontal');const bar=this.el.createDiv({cls:'helli-ide-bar'});
    bar.createSpan({text:'TERMINAL',cls:'helli-ide-title'});this.tabs=bar.createDiv({cls:'helli-ide-tabs'});
    const button=(label:string,fn:()=>void)=>{const b=bar.createEl('button',{text:label});b.dataset.action=label==='×'?'hide':label.toLowerCase().replaceAll(' ','-').replace('+','new');b.onclick=fn;};
    button('+ Shell',()=>{try{this.shell();}catch(e){new Notice(String(e));}});button('Stop',()=>this.active?.stop());button('Close tab',()=>this.closeActive());button('Clear',()=>this.active?.term.clear());button('×',()=>this.hide());
    this.body=this.el.createDiv({cls:'helli-ide-body'});this.observer=new ResizeObserver(()=>this.active?.resize());this.observer.observe(this.body);
    const persist=()=>{this.plugin.config.terminalHeight=this.height;void this.plugin.saveData(this.plugin.config).catch(e=>new Notice(String(e)));};
    grip.onpointerdown=e=>{
      if(e.button!==0)return;e.preventDefault();e.stopPropagation();
      this.drag?.abort();const controller=new AbortController();this.drag=controller;
      const y=e.clientY,h=this.height,id=e.pointerId;
      try{grip.setPointerCapture(id);}catch{/* Window listeners still handle the drag. */}
      const move=(m:PointerEvent)=>{if(m.pointerId!==id)return;m.preventDefault();this.height=h+y-m.clientY;this.updateHeight();this.active?.resize();};
      const finish=(m:PointerEvent)=>{if(m.pointerId!==id)return;controller.abort();this.drag=undefined;persist();};
      const win=grip.ownerDocument.defaultView??window;
      win.addEventListener('pointermove',move,{signal:controller.signal,capture:true});
      win.addEventListener('pointerup',finish,{signal:controller.signal,capture:true});
      win.addEventListener('pointercancel',finish,{signal:controller.signal,capture:true});
      win.addEventListener('blur',()=>{controller.abort();this.drag=undefined;persist();},{signal:controller.signal,once:true});
    };
    grip.onkeydown=e=>{if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();this.height+=e.key==='ArrowUp'?20:-20;this.updateHeight();this.active?.resize();persist();};
  }
  attach(){if(!this.visible||this.disposed)return;const workspace=this.plugin.app.workspace;
    // Root DOM is an internal layout integration. Prefer the root split if exposed.
    const candidate=(workspace.rootSplit as unknown as {containerEl?:HTMLElement}).containerEl;
    const root=candidate??workspace.containerEl.querySelector<HTMLElement>('.workspace-split.mod-root');if(!root){throw Error('Cannot locate main Obsidian workspace');}if(this.root!==root){this.root?.classList.remove('helli-ide-root');this.root?.style.removeProperty('--helli-ide-height');this.root=root;}if(this.el.parentElement!==root)root.appendChild(this.el);this.updateHeight();}
  updateHeight(){this.height=Math.max(110,Math.min(this.height,Math.max(110,(this.root?.clientHeight||600)-100)));this.root?.classList.toggle('helli-ide-root',this.visible);this.root?.style.setProperty('--helli-ide-height',this.height+'px');this.el.style.height=this.height+'px';this.el.hidden=!this.visible;}
  show(){if(this.disposed)return;this.visible=true;try{this.attach();}catch(e){this.hide();new Notice(String(e));return;}requestAnimationFrame(()=>{this.active?.resize();requestAnimationFrame(()=>this.active?.resize());});}
  hide(){this.visible=false;this.drag?.abort();this.drag=undefined;this.updateHeight();this.root?.style.removeProperty('--helli-ide-height');}
  toggle(){if(this.visible)this.hide();else if(!this.sessions.size){try{this.shell();}catch(e){this.show();new Notice(String(e));}}else this.show();}
  select(id:string){this.active=this.sessions.get(id);for(const [key,s] of this.sessions)s.host.hidden=key!==id;this.tabs.empty();for(const key of this.sessions.keys()){const b=this.tabs.createEl('button',{text:key});b.classList.toggle('is-active',key===id);b.onclick=()=>this.select(key);}this.show();this.active?.resize();const selected=this.active;selected?.term.focus();requestAnimationFrame(()=>{if(this.active===selected&&this.visible){selected?.resize();selected?.term.focus();}});}
  launch(id:string,spec:Spec){const bridge=this.plugin.bridgePath();const old=this.sessions.get(id);if(old?.alive){this.select(id);new Notice('Stop the existing session first.');return;}old?.dispose();const s=new Session(this.body);this.sessions.set(id,s);this.select(id);s.term.writeln(('['+spec.command+' '+spec.args.join(' ')+']').replace(/[\x00-\x1f\x7f-\x9f]/g,'?')+'\r\n');try{s.start(this.plugin.nodeExecutable(),bridge,spec);}catch(e){s.alive=false;s.term.writeln('\r\n[Launch error] '+String(e));}}
  closeActive(){const id=[...this.sessions].find(([,s])=>s===this.active)?.[0];if(!id)return;this.active?.dispose();this.sessions.delete(id);this.active=undefined;const next=this.sessions.keys().next().value;if(next)this.select(next);else {this.tabs.empty();this.hide();}}
  shell(){let i=1;while(this.sessions.has('Shell '+i))i++;this.launch('Shell '+i,{command:this.plugin.config.shell,args:[],cwd:this.plugin.localPath('')});}
  dispose(){if(this.disposed)return;this.disposed=true;this.observer.disconnect();this.hide();for(const s of this.sessions.values())s.dispose();this.sessions.clear();this.active=undefined;this.el.remove();this.root=undefined;}
}

class CodeView extends TextFileView {
  editor?:EditorView; loading=false; lang=new Compartment(); running=false;
  constructor(leaf:WorkspaceLeaf,private plugin:IDE){super(leaf);}
  getViewType(){return VIEW;}
  getDisplayText(){return this.file?.name||'Code';}
  getIcon(){return 'file-code';}
  language(){return this.file?.extension==='py'?python():javascript();}
  state(doc:string){return EditorState.create({doc,extensions:[basicSetup,this.lang.of(this.language()),EditorView.theme({'&':{height:'100%',fontSize:'14px'},'.cm-scroller':{overflow:'auto'},'.cm-content':{fontFamily:'var(--font-monospace)'}}),keymap.of([{key:'Mod-Enter',run:()=>{void this.run();return true;}},indentWithTab]),EditorView.updateListener.of(u=>{if(u.docChanged&&!this.loading){this.data=u.state.doc.toString();this.requestSave();}})]});}
  async onOpen(){this.contentEl.empty();this.contentEl.addClass('helli-ide-editor');const toolbar=this.contentEl.createDiv({cls:'helli-ide-editor-bar'});const b=toolbar.createEl('button',{text:'▶ Run'});b.onclick=()=>void this.run();const host=this.contentEl.createDiv({cls:'helli-ide-editor-host'});this.editor=new EditorView({state:this.state(this.data||''),parent:host});}
  getViewData(){return this.editor?.state.doc.toString()??this.data??'';}
  setViewData(data:string,clear:boolean){this.data=data;if(!this.editor)return;this.loading=true;try{if(clear)this.editor.setState(this.state(data));else {const effects=this.lang.reconfigure(this.language());if(this.editor.state.doc.toString()!==data)this.editor.dispatch({changes:{from:0,to:this.editor.state.doc.length,insert:data},effects});else this.editor.dispatch({effects});}}finally{this.loading=false;}}
  clear(){this.setViewData('',true);}
  async onClose(){this.editor?.destroy();this.editor=undefined;this.contentEl.empty();}
  async run(){if(!this.file||this.running)return;this.running=true;const file=this.file;try{await this.save();if(this.file!==file)throw Error('Active file changed during save');this.plugin.runFile(file.path,file.extension);}catch(e){new Notice(String(e));}finally{this.running=false;}}
}

export default class IDE extends Plugin {
  config:Config=defaults;panel?:Panel;
  async onload(){this.config={...defaults,...await this.loadData()};this.registerView(VIEW,l=>new CodeView(l,this));for(const ext of ['py','js']){try{this.registerExtensions([ext],VIEW);}catch(e){console.warn('[Obsidian IDE] Could not register .'+ext,e);new Notice('Obsidian IDE: .'+ext+' is already handled by another plugin. Disable that plugin to use this editor.');}}this.addSettingTab(new IDESettings(this.app,this));this.registerEvent(this.app.workspace.on('layout-change',()=>{if(this.panel?.visible)try{this.panel.attach();}catch(e){this.panel.hide();new Notice(String(e));}}));this.addCommand({id:'toggle-terminal',name:'Toggle bottom terminal',hotkeys:[{modifiers:['Mod'],key:'j'}],callback:()=>this.getPanel().toggle()});this.addCommand({id:'new-shell',name:'New terminal shell',callback:()=>{try{this.getPanel().shell();}catch(e){new Notice(String(e));}}});this.addCommand({id:'run-file',name:'Run active code file',checkCallback:checking=>{const view=this.app.workspace.getActiveViewOfType(CodeView);if(!view)return false;if(!checking)void view.run();return true;}});}
  getPanel(){if(!this.panel)this.panel=new Panel(this);return this.panel;}
  localPath(path:string){const a=this.app.vault.adapter;if(!(a instanceof FileSystemAdapter))throw Error('Desktop local vault required');return a.getFullPath(path);}
  pluginPath(){if(!this.manifest.dir)throw Error('Cannot locate plugin directory');return this.localPath(this.manifest.dir);}
  nodeExecutable(){if(this.config.node.trim())return this.config.node;const bundled=join(this.pluginPath(),'runtime',process.platform==='win32'?'node.exe':'node');return existsSync(bundled)?bundled:'node';}
  bridgePath(){return join(this.pluginPath(),'bridge','pty.cjs');}
  runFile(path:string,ext:string){const file=this.localPath(path);const spec=ext==='py'?{command:this.config.python,args:['-u',file],cwd:dirname(file)}:{command:this.nodeExecutable(),args:[file],cwd:dirname(file)};this.getPanel().launch('Run',spec);}
  onunload(){this.panel?.dispose();this.panel=undefined;this.app.workspace.detachLeavesOfType(VIEW);}
}
class IDESettings extends PluginSettingTab {
  constructor(app:App,private plugin:IDE){super(app,plugin);}
  display(){this.containerEl.empty();for(const [key,label] of [['node','Node.js executable'],['python','Python executable'],['shell','Shell executable']] as const)new Setting(this.containerEl).setName(label).setDesc(key==='node'?'Leave empty to use bundled Node.js when available; otherwise PATH.':'Executable name or absolute path; no command arguments.').addText(t=>t.setValue(this.plugin.config[key]).onChange(async v=>{this.plugin.config[key]=v.trim()||defaults[key];await this.plugin.saveData(this.plugin.config);}));}
}
