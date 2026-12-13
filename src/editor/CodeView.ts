import { Notice, TextFileView, type WorkspaceLeaf } from 'obsidian';
import { Compartment } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import type { ExecutionManager } from '../execution/ExecutionManager';
import { CODE_VIEW, languageFor } from './LanguageRegistry';
import { createEditorState } from './EditorFactory';
import type { SettingsManager } from '../core/SettingsManager';
import { editorTheme } from '../themes/EditorTheme';
import { applyPalette, type ThemeId } from '../themes/ThemeRegistry';

export class CodeView extends TextFileView {
  editor?:EditorView; loading=false; lang=new Compartment(); appearance=new Compartment(); running=false;
  private runAction?: HTMLElement;
  private unsubscribeTheme?: () => void;
  constructor(leaf:WorkspaceLeaf,private readonly execution:ExecutionManager,private readonly settings:SettingsManager){super(leaf);}
  getViewType(){return CODE_VIEW;}
  getDisplayText(){return this.file?.name||'Code';}
  getIcon(){return 'file-code';}
  language(){return languageFor(this.file?.extension);}
  canRun(): boolean {
    const extension = this.file?.extension.toLowerCase();
    return extension === 'py' || extension === 'js';
  }
  private updateRunAction(): void {
    if (!this.canRun()) {
      this.runAction?.remove();
      this.runAction = undefined;
      return;
    }
    if (this.runAction) return;
    this.runAction = this.addAction('play', 'Run code (Ctrl+Enter)', () => void this.run());
    this.runAction.addClass('helli-ide-run-action');
    this.runAction.setAttribute('aria-label','Run code (Ctrl+Enter)');
    const more = this.runAction.parentElement?.querySelector('.view-action.mod-more, .view-action[aria-label="More options"]');
    if (more && more !== this.runAction) more.before(this.runAction);
  }
  state(doc:string){return createEditorState(doc,this.lang,this.file?.extension,this.appearance,this.settings.config.theme,()=>void this.run(),data=>{if(!this.loading){this.data=data;this.requestSave();}});}
  async onOpen(){
    this.contentEl.empty();
    this.contentEl.addClass('helli-ide-editor');
    const host=this.contentEl.createDiv({cls:'helli-ide-editor-host'});
    this.editor=new EditorView({state:this.state(this.data||''),parent:host});
    this.updateRunAction();
    applyPalette(this.contentEl, this.settings.config.theme);
    this.unsubscribeTheme = this.settings.onThemeChange(theme => this.setTheme(theme));
  }
  setTheme(theme: ThemeId): void {
    applyPalette(this.contentEl, theme);
    this.editor?.dispatch({effects:this.appearance.reconfigure(editorTheme(theme))});
  }
  getViewData(){return this.editor?.state.doc.toString()??this.data??'';}
  setViewData(data:string,clear:boolean){
    this.data=data;
    if(!this.editor){this.updateRunAction();return;}
    this.loading=true;
    try {
      if(clear)this.editor.setState(this.state(data));
      else {
        const effects=this.lang.reconfigure(this.language());
        if(this.editor.state.doc.toString()!==data)this.editor.dispatch({changes:{from:0,to:this.editor.state.doc.length,insert:data},effects});
        else this.editor.dispatch({effects});
      }
    } finally {
      this.loading=false;
      this.updateRunAction();
    }
  }
  clear(){this.setViewData('',true);}
  async onClose(){this.unsubscribeTheme?.();this.unsubscribeTheme=undefined;this.runAction?.remove();this.runAction=undefined;this.editor?.destroy();this.editor=undefined;this.contentEl.empty();}
  async run(){if(!this.file||this.running||!this.canRun())return;this.running=true;const file=this.file;try{await this.save();if(this.file!==file)throw Error('Active file changed during save');this.execution.runFile(file.path,file.extension);}catch(e){new Notice(String(e));}finally{this.running=false;}}
}
