import { App, FileSystemAdapter, Notice, Plugin, PluginSettingTab, Setting, TextFileView, WorkspaceLeaf } from 'obsidian';
import { EditorState, Compartment } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { spawn, ChildProcessWithoutNullStreams } from 'node:child_process';
import { createInterface } from 'node:readline';
import { dirname, join } from 'node:path';

const VIEW='helli-code-editor';
type Config={node:string;python:string;shell:string};
type Spec={command:string;args:string[];cwd:string};
const defaults:Config={node:'node',python:process.platform==='win32'?'python':'python3',shell:process.platform==='win32'?'powershell.exe':(process.env.SHELL||'/bin/bash')};

class Session {
  host:HTMLElement; term:Terminal; fit=new FitAddon(); child?:ChildProcessWithoutNullStreams; alive=false; disposed=false;
  constructor(parent:HTMLElement){
    this.host=parent.createDiv({cls:'hide-ide-session'});
    this.term=new Terminal({cursorBlink:true,scrollback:5000,fontSize:13,theme:{background:'#17191f',foreground:'#e5e7eb'}});
    this.term.loadAddon(this.fit);this.term.open(this.host);
    this.term.onData(data=>this.send({type:'write',data}));
    this.term.onResize(({cols,rows})=>this.send({type:'resize',cols,rows}));
  }
  resize(){if(this.host.clientWidth&&this.host.clientHeight)this.fit.fit();}
  send(msg:object){if(this.child?.stdin.writable&&!this.child.stdin.destroyed)this.child.stdin.write(JSON.stringify(msg)+'\n');}
  start(node:string,bridge:string,spec:Spec){
    this.alive=true;this.resize();
    const child=spawn(node,[bridge,JSON.stringify({...spec,cols:this.term.cols,rows:this.term.rows})],{cwd:dirname(bridge),windowsHide:true,stdio:'pipe'});
    this.child=child;
    child.stdin.on('error',()=>{});
    child.stderr.on('data',data=>{if(!this.disposed)this.term.write(String(data));});
    createInterface({input:child.stdout,crlfDelay:Infinity}).on('line',line=>{
      if(this.disposed)return;
      try{const m=JSON.parse(line);if(m.type==='data')this.term.write(m.data);else if(m.type==='error')this.term.writeln('\r\n[Error] '+m.data);else if(m.type==='exit'){this.alive=false;this.term.writeln('\r\n[Process exited: '+m.code+']');}}catch{this.term.writeln('\r\n[Invalid bridge message]');}
    });
    child.on('error',e=>{this.alive=false;if(!this.disposed)this.term.writeln('\r\n[Could not start Node.js bridge] '+e.message);});
    child.on('close',()=>{this.alive=false;});
  }
  stop(){if(this.alive)this.send({type:'kill'});}
  dispose(){this.disposed=true;this.stop();this.child?.stdin.end();this.term.dispose();this.host.remove();}
}

class Panel {
  el:HTMLElement; body:HTMLElement; tabs:HTMLElement; root?:HTMLElement; sessions=new Map<string,Session>(); active?:Session; visible=false; height=240; observer:ResizeObserver;
  constructor(private plugin:IDE){
    this.el=document.createElement('section');this.el.className='helli-ide-panel';this.el.hidden=true;
    const grip=this.el.createDiv({cls:'helli-ide-grip'});const bar=this.el.createDiv({cls:'helli-ide-bar'});
    bar.createSpan({text:'TERMINAL',cls:'helli-ide-title'});this.tabs=bar.createDiv({cls:'helli-ide-tabs'});
    const button=(label:string,fn:()=>void)=>{const b=bar.createEl('button',{text:label});b.onclick=fn;};
    button('+ Shell',()=>{try{this.shell();}catch(e){new Notice(String(e));}});button('Stop',()=>this.active?.stop());button('Clear',()=>this.active?.term.clear());button('×',()=>this.hide());
    this.body=this.el.createDiv({cls:'helli-ide-body'});this.observer=new ResizeObserver(()=>this.active?.resize());this.observer.observe(this.body);
    grip.onpointerdown=e=>{e.preventDefault();grip.setPointerCapture(e.pointerId);const y=e.clientY,h=this.height;grip.onpointermove=m=>{this.height=Math.max(110,Math.min(h+y-m.clientY,Math.max(110,(this.root?.clientHeight||500)-100)));this.updateHeight();};grip.onpointerup=grip.onpointercancel=()=>{grip.onpointermove=null;};};
  }
  attach(){const root=this.plugin.app.workspace.rootSplit.containerEl;if(this.root!==root){this.root?.classList.remove('helli-ide-root');this.root?.style.removeProperty('--helli-ide-height');this.root=root;}if(this.el.parentElement!==root)root.appendChild(this.el);this.updateHeight();}
  updateHeight(){this.root?.classList.toggle('helli-ide-root',this.visible);this.root?.style.setProperty('--helli-ide-height',this.height+'px');this.el.style.height=this.height+'px';this.el.hidden=!this.visible;}
  show(){this.visible=true;this.attach();requestAnimationFrame(()=>this.active?.resize());}
  hide(){this.visible=false;this.updateHeight();}
  toggle(){if(this.visible)this.hide();else if(!this.sessions.size){try{this.shell();}catch(e){this.show();new Notice(String(e));}}else this.show();}
  select(id:string){this.active=this.sessions.get(id);for(const [key,s] of this.sessions)s.host.hidden=key!==id;this.tabs.empty();for(const key of this.sessions.keys()){const b=this.tabs.createEl('button',{text:key});b.classList.toggle('is-active',key===id);b.onclick=()=>this.select(key);}this.show();this.active?.resize();this.active?.term.focus();}
  launch(id:string,spec:Spec){const bridge=this.plugin.bridgePath();const old=this.sessions.get(id);if(old?.alive){this.select(id);new Notice('Stop the existing session first.');return;}old?.dispose();const s=new Session(this.body);this.sessions.set(id,s);this.select(id);s.term.writeln(('['+spec.command+' '+spec.args.join(' ')+']').replace(/[\x00-\x1f\x7f-\x9f]/g,'?')+'\r\n');s.start(this.plugin.config.node,bridge,spec);}
  shell(){let i=1;while(this.sessions.has('Shell '+i))i++;this.launch('Shell '+i,{command:this.plugin.config.shell,args:[],cwd:this.plugin.localPath('')});}
  dispose(){this.observer.disconnect();for(const s of this.sessions.values())s.dispose();this.hide();this.root?.style.removeProperty('--helli-ide-height');this.el.remove();}
}

class CodeView extends TextFileView {
  editor?:EditorView; loading=false; lang=new Compartment(); running=false;
  constructor(leaf:WorkspaceLeaf,private plugin:IDE){super(leaf);}
  getViewType(){return VIEW;}
  getDisplayText(){return this.file?.name||'Code';}
  getIcon(){return 'file-code';}
  language(){return this.file?.extension==='py'?python():javascript();}
  state(doc:string){return EditorState.create({doc,extensions:[basicSetup,this.lang.of(this.language()),EditorView.theme({'&':{height:'100%',fontSize:'14px'},'.cm-scroller':{overflow:'auto'},'.cm-content':{fontFamily:'var(--font-monospace)'}}),keymap.of([{key:'Mod-Enter',run:()=>{void this.run();return true;}},{key:'Tab',run:v=>{v.dispatch(v.state.replaceSelection('    '));return true;}}]),EditorView.updateListener.of(u=>{if(u.docChanged&&!this.loading){this.data=u.state.doc.toString();this.requestSave();}})]});}
  async onOpen(){this.contentEl.empty();this.contentEl.addClass('helli-ide-editor');const toolbar=this.contentEl.createDiv({cls:'helli-ide-editor-bar'});const b=toolbar.createEl('button',{text:'▶ Run'});b.onclick=()=>void this.run();const host=this.contentEl.createDiv({cls:'helli-ide-editor-host'});this.editor=new EditorView({state:this.state(this.data||''),parent:host});}
  getViewData(){return this.editor?.state.doc.toString()??this.data??'';}
  setViewData(data:string,clear:boolean){this.data=data;if(!this.editor)return;this.loading=true;try{if(clear)this.editor.setState(this.state(data));else if(this.editor.state.doc.toString()!==data)this.editor.dispatch({changes:{from:0,to:this.editor.state.doc.length,insert:data}});}finally{this.loading=false;}}
  clear(){this.setViewData('',true);}
  async onClose(){this.editor?.destroy();this.editor=undefined;this.contentEl.empty();}
  async run(){if(!this.file||this.running)return;this.running=true;const file=this.file;try{await this.save();if(this.file!==file)throw Error('Active file changed during save');this.plugin.runFile(file.path,file.extension);}catch(e){new Notice(String(e));}finally{this.running=false;}}
}

export default class IDE extends Plugin {
  config:Config=defaults;panel?:Panel;
  async onload(){this.config={...defaults,...await this.loadData()};this.registerView(VIEW,l=>new CodeView(l,this));this.registerExtensions(['py','js'],VIEW);this.addSettingTab(new IDESettings(this.app,this));this.app.workspace.onLayoutReady(()=>{if(this.panel)return;this.panel=new Panel(this);this.panel.attach();});this.registerEvent(this.app.workspace.on('layout-change',()=>this.panel?.attach()));this.addCommand({id:'toggle-terminal',name:'Toggle bottom terminal',hotkeys:[{modifiers:['Mod'],key:'j'}],callback:()=>this.getPanel().toggle()});this.addCommand({id:'new-shell',name:'New terminal shell',callback:()=>{try{this.getPanel().shell();}catch(e){new Notice(String(e));}}});this.addCommand({id:'run-file',name:'Run active code file',checkCallback:checking=>{const view=this.app.workspace.getActiveViewOfType(CodeView);if(!view)return false;if(!checking)void view.run();return true;}});}
  getPanel(){if(!this.panel)this.panel=new Panel(this);return this.panel;}
  localPath(path:string){const a=this.app.vault.adapter;if(!(a instanceof FileSystemAdapter))throw Error('Desktop local vault required');return a.getFullPath(path);}
  bridgePath(){if(!this.manifest.dir)throw Error('Cannot locate plugin directory');return join(this.localPath(this.manifest.dir),'bridge','pty.cjs');}
  runFile(path:string,ext:string){const file=this.localPath(path);const spec=ext==='py'?{command:this.config.python,args:['-u',file],cwd:dirname(file)}:{command:this.config.node,args:[file],cwd:dirname(file)};this.getPanel().launch('Run',spec);}
  onunload(){this.panel?.dispose();this.panel=undefined;this.app.workspace.detachLeavesOfType(VIEW);}
}
class IDESettings extends PluginSettingTab {
  constructor(app:App,private plugin:IDE){super(app,plugin);}
  display(){this.containerEl.empty();for(const [key,label] of [['node','Node.js executable'],['python','Python executable'],['shell','Shell executable']] as const)new Setting(this.containerEl).setName(label).setDesc('Executable name or absolute path; no command arguments.').addText(t=>t.setValue(this.plugin.config[key]).onChange(async v=>{this.plugin.config[key]=v.trim()||defaults[key];await this.plugin.saveData(this.plugin.config);}));}
}
