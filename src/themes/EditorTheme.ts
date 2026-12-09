import { EditorView } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { palette, type ThemeId } from './ThemeRegistry';

export function editorTheme(id: ThemeId) {
  const p = palette(id);
  return [
    EditorView.theme({
      '&': {height:'100%',backgroundColor:p.bg,color:p.fg,fontSize:'14px'},
      '.cm-scroller': {overflow:'auto',fontFamily:'Consolas, "Cascadia Code", "Courier New", monospace',lineHeight:'1.5'},
      '.cm-content': {fontFamily:'inherit',caretColor:p.cursor,padding:'8px 0',color:p.fg},
      '.cm-line': {padding:'0 8px'},
      '.cm-gutters': {backgroundColor:p.bg,color:p.muted,border:'none',minWidth:'44px'},
      '.cm-lineNumbers .cm-gutterElement': {padding:'0 12px 0 8px'},
      '.cm-activeLine': {backgroundColor:p.active},
      '.cm-activeLineGutter': {backgroundColor:p.bg,color:p.fg},
      '.cm-cursor, .cm-dropCursor': {borderLeftColor:p.cursor},
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {background:p.selection},
      '.cm-selectionMatch': {backgroundColor:p.selection},
      '.cm-matchingBracket': {backgroundColor:p.active,outline:'1px solid '+p.muted},
      '.cm-nonmatchingBracket': {color:p.red},
      '.cm-foldPlaceholder': {backgroundColor:p.panel,color:p.muted,border:'1px solid '+p.border},
      '.cm-panels, .cm-tooltip': {backgroundColor:p.panel,color:p.fg,borderColor:p.border},
      '.cm-tooltip-autocomplete > ul > li[aria-selected]': {backgroundColor:p.selection,color:p.fg},
      '.cm-searchMatch': {backgroundColor:p.selection,outline:'1px solid '+p.accent},
      '.cm-searchMatch.cm-searchMatch-selected': {backgroundColor:p.active},
      '.cm-textfield, .cm-button': {backgroundImage:'none',backgroundColor:p.bg,color:p.fg,borderColor:p.border},
      '.cm-focused': {outline:'none'},
    }, {dark:p.dark}),
    syntaxHighlighting(HighlightStyle.define([
      {tag:[t.keyword,t.modifier,t.definitionKeyword,t.operatorKeyword],color:p.keyword},
      {tag:[t.controlKeyword,t.moduleKeyword],color:p.control},
      {tag:[t.string,t.special(t.string),t.regexp],color:p.string},
      {tag:[t.number,t.integer,t.float,t.bool,t.null,t.atom],color:p.number},
      {tag:[t.comment,t.lineComment,t.blockComment,t.docComment],color:p.comment},
      {tag:[t.variableName,t.propertyName,t.attributeName],color:p.variable},
      {tag:[t.function(t.variableName),t.function(t.propertyName)],color:p.fn},
      {tag:[t.typeName,t.className,t.namespace,t.standard(t.typeName)],color:p.type},
      {tag:[t.operator,t.punctuation,t.bracket],color:p.operator},
      {tag:t.invalid,color:p.red,textDecoration:'underline'},
    ])),
  ];
}
