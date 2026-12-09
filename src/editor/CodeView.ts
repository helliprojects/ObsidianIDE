import { Notice, TextFileView, type WorkspaceLeaf } from 'obsidian';
import { Compartment } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import type { ExecutionManager } from '../execution/ExecutionManager';
import { CODE_VIEW, languageFor } from './LanguageRegistry';
import { createEditorState } from './EditorFactory';

export class CodeView extends TextFileView {
  editor?:EditorView; loading=false; lang=new Compartment(); running=false;
  constructor(leaf:WorkspaceLeaf,private readonly execution:ExecutionManager){super(leaf);}
  getViewType(){return CODE_VIEW;}
  getDisplayText(){return this.file?.name||'Code';}
  getIcon(){return 'file-code';}
  language(){return languageFor(this.file?.extension);}
  state(doc:string){return createEditorState(doc,this.lang,this.file?.extension,()=>void this.run(),data=>{if(!this.loading){this.data=data;this.requestSave();}});}
  async onOpen(){this.contentEl.empty();this.contentEl.addClass('helli-ide-editor');const toolbar=this.contentEl.createDiv({cls:'helli-ide-editor-bar'});const b=toolbar.createEl('button',{text:'▶ Run'});b.onclick=()=>void this.run();const host=this.contentEl.createDiv({cls:'helli-ide-editor-host'});this.editor=new EditorView({state:this.state(this.data||''),parent:host});}
  getViewData(){return this.editor?.state.doc.toString()??this.data??'';}
  setViewData(data:string,clear:boolean){this.data=data;if(!this.editor)return;this.loading=true;try{if(clear)this.editor.setState(this.state(data));else {const effects=this.lang.reconfigure(this.language());if(this.editor.state.doc.toString()!==data)this.editor.dispatch({changes:{from:0,to:this.editor.state.doc.length,insert:data},effects});else this.editor.dispatch({effects});}}finally{this.loading=false;}}
  clear(){this.setViewData('',true);}
  async onClose(){this.editor?.destroy();this.editor=undefined;this.contentEl.empty();}
  async run(){if(!this.file||this.running)return;this.running=true;const file=this.file;try{await this.save();if(this.file!==file)throw Error('Active file changed during save');this.execution.runFile(file.path,file.extension);}catch(e){new Notice(String(e));}finally{this.running=false;}}
}
