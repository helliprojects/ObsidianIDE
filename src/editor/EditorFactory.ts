import { EditorState, type Compartment } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { indentWithTab } from '@codemirror/commands';
import { editorTheme } from '../themes/EditorTheme';
import type { ThemeId } from '../themes/ThemeRegistry';
import { languageFor } from './LanguageRegistry';

export function createEditorState(
  doc: string,
  language: Compartment,
  extension: string | undefined,
  appearance: Compartment,
  theme: ThemeId,
  onRun: () => void,
  onChange: (doc: string) => void,
): EditorState {
  return EditorState.create({
    doc,
    extensions: [
      basicSetup,
      language.of(languageFor(extension)),
      appearance.of(editorTheme(theme)),
      keymap.of([{ key: 'Mod-Enter', run: () => { onRun(); return true; } }, indentWithTab]),
      EditorView.updateListener.of(update => {
        if (update.docChanged) onChange(update.state.doc.toString());
      }),
    ],
  });
}
