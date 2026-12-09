import { EditorState, type Compartment } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { indentWithTab } from '@codemirror/commands';
import { languageFor } from './LanguageRegistry';

export function createEditorState(
  doc: string,
  language: Compartment,
  extension: string | undefined,
  onRun: () => void,
  onChange: (doc: string) => void,
): EditorState {
  return EditorState.create({
    doc,
    extensions: [
      basicSetup,
      language.of(languageFor(extension)),
      EditorView.theme({
        '&': { height: '100%', fontSize: '14px' },
        '.cm-scroller': { overflow: 'auto' },
        '.cm-content': { fontFamily: 'var(--font-monospace)' },
      }),
      keymap.of([{ key: 'Mod-Enter', run: () => { onRun(); return true; } }, indentWithTab]),
      EditorView.updateListener.of(update => {
        if (update.docChanged) onChange(update.state.doc.toString());
      }),
    ],
  });
}
