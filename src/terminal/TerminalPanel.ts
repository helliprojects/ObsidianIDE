import { Notice, type App } from 'obsidian';
import type { SettingsManager } from '../core/SettingsManager';
import type { RuntimeResolver } from '../execution/RuntimeResolver';
import type { WorkspaceTrust } from '../security/WorkspaceTrust';
import type { Spec } from './TerminalProtocol';
import { TerminalSession } from './TerminalSession';

export class TerminalPanel {
  el:HTMLElement; body:HTMLElement; tabs:HTMLElement; root?:HTMLElement; sessions=new Map<string,TerminalSession>(); active?:TerminalSession; visible=false; height=240; observer:ResizeObserver; drag?:AbortController; disposed=false;
  constructor(private readonly app:App, private readonly settings:SettingsManager, private readonly runtime:RuntimeResolver, private readonly workspace:WorkspaceTrust){
    this.height=Number.isFinite(settings.config.terminalHeight)?Math.max(110,settings.config.terminalHeight):240;
    this.el=document.createElement('section');this.el.className='helli-ide-panel';this.el.hidden=true;
    const grip=this.el.createDiv({cls:'helli-ide-grip'});grip.tabIndex=0;grip.setAttribute('role','separator');grip.setAttribute('aria-label','Resize terminal');grip.setAttribute('aria-orientation','horizontal');const bar=this.el.createDiv({cls:'helli-ide-bar'});
    bar.createSpan({text:'TERMINAL',cls:'helli-ide-title'});this.tabs=bar.createDiv({cls:'helli-ide-tabs'});
    const button=(label:string,fn:()=>void)=>{const b=bar.createEl('button',{text:label});b.dataset.action=label==='×'?'hide':label.toLowerCase().replaceAll(' ','-').replace('+','new');b.onclick=fn;};
    button('+ Shell',()=>{try{this.shell();}catch(e){new Notice(String(e));}});button('Stop',()=>this.active?.stop());button('Close tab',()=>this.closeActive());button('Clear',()=>this.active?.term.clear());button('×',()=>this.hide());
    this.body=this.el.createDiv({cls:'helli-ide-body'});this.observer=new ResizeObserver(()=>this.active?.resize());this.observer.observe(this.body);
    const persist=()=>{this.settings.config.terminalHeight=this.height;void this.settings.save().catch(e=>new Notice(String(e)));};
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
  attach(){if(!this.visible||this.disposed)return;const workspace=this.app.workspace;
    // Root DOM is an internal layout integration. Prefer the root split if exposed.
    const candidate=(workspace.rootSplit as unknown as {containerEl?:HTMLElement}).containerEl;
    const root=candidate??workspace.containerEl.querySelector<HTMLElement>('.workspace-split.mod-root');if(!root){throw Error('Cannot locate main Obsidian workspace');}if(this.root!==root){this.root?.classList.remove('helli-ide-root');this.root?.style.removeProperty('--helli-ide-height');this.root=root;}if(this.el.parentElement!==root)root.appendChild(this.el);this.updateHeight();}
  updateHeight(){this.height=Math.max(110,Math.min(this.height,Math.max(110,(this.root?.clientHeight||600)-100)));this.root?.classList.toggle('helli-ide-root',this.visible);this.root?.style.setProperty('--helli-ide-height',this.height+'px');this.el.style.height=this.height+'px';this.el.hidden=!this.visible;}
  show(){if(this.disposed)return;this.visible=true;try{this.attach();}catch(e){this.hide();new Notice(String(e));return;}requestAnimationFrame(()=>{this.active?.resize();requestAnimationFrame(()=>this.active?.resize());});}
  hide(){this.visible=false;this.drag?.abort();this.drag=undefined;this.updateHeight();this.root?.style.removeProperty('--helli-ide-height');}
  toggle(){if(this.visible)this.hide();else if(!this.sessions.size){try{this.shell();}catch(e){this.show();new Notice(String(e));}}else this.show();}
  select(id:string){this.active=this.sessions.get(id);for(const [key,s] of this.sessions)s.host.hidden=key!==id;this.tabs.empty();for(const key of this.sessions.keys()){const b=this.tabs.createEl('button',{text:key});b.classList.toggle('is-active',key===id);b.onclick=()=>this.select(key);}this.show();this.active?.resize();const selected=this.active;selected?.term.focus();requestAnimationFrame(()=>{if(this.active===selected&&this.visible){selected?.resize();selected?.term.focus();}});}
  launch(id:string,spec:Spec){const bridge=this.runtime.bridgePath();const old=this.sessions.get(id);if(old?.alive){this.select(id);new Notice('Stop the existing session first.');return;}old?.dispose();const s=new TerminalSession(this.body);this.sessions.set(id,s);this.select(id);// Do not write synthetic text before a real PTY: ConPTY controls the cursor.
    try{s.start(this.runtime.nodeExecutable(),bridge,spec);}catch(e){s.alive=false;s.term.writeln('\r\n[Launch error] '+String(e));}}
  closeActive(){const id=[...this.sessions].find(([,s])=>s===this.active)?.[0];if(!id)return;this.active?.dispose();this.sessions.delete(id);this.active=undefined;const next=this.sessions.keys().next().value;if(next)this.select(next);else {this.tabs.empty();this.hide();}}
  shell(){let i=1;while(this.sessions.has('Shell '+i))i++;this.launch('Shell '+i,{command:this.settings.config.shell,args:[],cwd:this.workspace.localPath('')});}
  dispose(){if(this.disposed)return;this.disposed=true;this.observer.disconnect();this.hide();for(const s of this.sessions.values())s.dispose();this.sessions.clear();this.active=undefined;this.el.remove();this.root=undefined;}
}
