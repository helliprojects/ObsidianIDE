import { App, Modal, Notice, Setting, TFolder } from 'obsidian';
import { codeFileName, type CodeExtension } from '../editor/CodeFileName';

export class NewCodeModal extends Modal {
  private name = 'Untitled';
  private extension: CodeExtension = 'py';
  private busy = false;

  constructor(app: App, private readonly folder: TFolder) { super(app); }

  onOpen(): void {
    this.titleEl.setText('New code');
    const error = this.contentEl.createDiv({ cls: 'helli-new-code-error' });
    error.setAttribute('role', 'alert');
    let input: HTMLInputElement;
    new Setting(this.contentEl).setName('Language').addDropdown(dropdown => dropdown
      .addOption('py', 'Python (.py)')
      .addOption('js', 'JavaScript (.js)')
      .addOption('html', 'HTML (.html)')
      .addOption('css', 'CSS (.css)')
      .addOption('yaml', 'YAML (.yaml)')
      .addOption('json', 'JSON (.json)')
      .setValue(this.extension).onChange(value => {
        if (['py', 'js', 'html', 'css', 'yaml', 'json'].includes(value)) {
          this.extension = value as CodeExtension;
        }
      }));
    new Setting(this.contentEl).setName('File name').addText(text => {
      input = text.inputEl;
      input.classList.add('helli-new-code-name');
      text.setValue(this.name).onChange(value => { this.name = value; });
      input.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); void create(); }
      });
    });
    const create = async () => {
      if (this.busy) return;
      this.busy = true;
      error.setText('');
      try {
        const name = codeFileName(this.name, this.extension);
        const path = this.folder.isRoot() ? name : this.folder.path + '/' + name;
        if (this.app.vault.getAbstractFileByPath(path)) throw Error('A file or folder with that name already exists.');
        const file = await this.app.vault.create(path, '');
        this.close();
        try { await this.app.workspace.getLeaf(false).openFile(file); }
        catch (e) { new Notice('Code file created, but could not open it: ' + String(e)); }
      } catch (e) { error.setText(e instanceof Error ? e.message : String(e)); }
      finally { this.busy = false; }
    };
    new Setting(this.contentEl)
      .addButton(button => button.setButtonText('Cancel').onClick(() => this.close()))
      .addButton(button => {
        button.setButtonText('Create').setCta().onClick(() => void create());
        button.buttonEl.classList.add('helli-new-code-create');
      });
    requestAnimationFrame(() => { input?.focus(); input?.select(); });
  }

  onClose(): void { this.contentEl.empty(); }
}
