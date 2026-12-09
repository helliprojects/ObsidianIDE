import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createInterface } from 'node:readline';
import { dirname } from 'node:path';
import { parseBridgeMessage, type ClientMessage, type Spec } from './TerminalProtocol';

import { terminalTheme, type ThemeId } from '../themes/ThemeRegistry';

export class TerminalSession {
  host:HTMLElement; term:Terminal; fit=new FitAddon(); child?:ChildProcessWithoutNullStreams; alive=false; disposed=false;
  constructor(parent:HTMLElement,theme:ThemeId){
    this.host=parent.createDiv({cls:'helli-ide-session'});
    this.term=new Terminal({cursorBlink:true,scrollback:5000,fontSize:13,allowProposedApi:false,theme:terminalTheme(theme)});
    this.term.loadAddon(this.fit);this.term.open(this.host);
    this.host.addEventListener('pointerdown',()=>this.term.focus());
    this.term.onData(data=>this.send({type:'write',data}));
    this.term.onResize(({cols,rows})=>this.send({type:'resize',cols,rows}));
  }
  setTheme(theme:ThemeId){if(!this.disposed)this.term.options.theme=terminalTheme(theme);}
  resize(){if(this.host.isConnected&&!this.host.hidden&&this.host.clientWidth>20&&this.host.clientHeight>20)try{this.fit.fit();this.term.refresh(0,this.term.rows-1);}catch{/* Layout may be hidden. */}}
  send(msg:ClientMessage){if(this.child?.stdin.writable&&!this.child.stdin.destroyed)this.child.stdin.write(JSON.stringify(msg)+'\n');}
  start(node:string,bridge:string,spec:Spec){
    this.resize();
    const child=spawn(node,[bridge,JSON.stringify({...spec,cols:this.term.cols,rows:this.term.rows})],{cwd:dirname(bridge),windowsHide:true,stdio:'pipe'});
    this.child=child;this.alive=true;
    child.stdin.on('error',()=>{});
    child.stderr.on('data',data=>{if(!this.disposed)this.term.write(String(data));});
    createInterface({input:child.stdout,crlfDelay:Infinity}).on('line',line=>{
      if(this.disposed)return;
      try{const m=parseBridgeMessage(line);if(m.type==='data')this.term.write(m.data);else if(m.type==='error')this.term.writeln('\r\n[Error] '+m.data);else if(m.type==='exit'){this.alive=false;this.term.writeln('\r\n[Process exited: '+m.code+']');}}catch{this.term.writeln('\r\n[Invalid bridge message]');}
    });
    child.on('error',e=>{this.alive=false;if(!this.disposed)this.term.writeln('\r\n[Could not start Node.js bridge] '+e.message);});
    child.on('close',(code,signal)=>{if(this.alive&&!this.disposed)this.term.writeln('\r\n[Bridge closed: '+(signal??code)+']');this.alive=false;});
  }
  stop(){if(this.alive)this.send({type:'kill'});}
  dispose(){if(this.disposed)return;this.disposed=true;this.stop();const child=this.child;child?.stdin.end();if(child&&child.exitCode===null&&child.signalCode===null){const timer=setTimeout(()=>{if(child.exitCode===null&&child.signalCode===null)child.kill();},7000);timer.unref?.();child.once('close',()=>clearTimeout(timer));}this.term.dispose();this.host.remove();}
}
