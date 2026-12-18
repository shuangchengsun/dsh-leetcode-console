/**
 * A small controlled wrapper around CodeMirror 6.
 *
 * The editor view is recreated when the language changes (a different
 * problem/language pair is a different document). For ordinary external value
 * changes, such as a freshly loaded draft, the existing document is replaced.
 */
import * as React from 'react'
import { useEffect, useRef } from 'react'
import { basicSetup } from 'codemirror'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { Prec } from '@codemirror/state'
import { EditorView, keymap } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import { cpp } from '@codemirror/lang-cpp'
import { go } from '@codemirror/lang-go'
import { java } from '@codemirror/lang-java'
import { javascript } from '@codemirror/lang-javascript'
import { php } from '@codemirror/lang-php'
import { python } from '@codemirror/lang-python'
import { rust } from '@codemirror/lang-rust'
import { sql } from '@codemirror/lang-sql'

function languageExtension(language: string) {
  switch (language) {
    case 'cpp':
    case 'c':
      return cpp()
    case 'java':
      return java()
    case 'python':
    case 'python3':
      return python()
    case 'javascript':
      return javascript()
    case 'typescript':
      return javascript({ typescript: true })
    case 'golang':
      return go()
    case 'rust':
      return rust()
    case 'sql':
    case 'mysql':
    case 'pgsql':
      return sql()
    case 'php':
      return php()
    default:
      return []
  }
}

const editorTheme = EditorView.theme({
  '&': {
    height: '100%',
    backgroundColor: 'transparent',
    color: 'var(--dsw-alias-label-primary)',
    fontSize: '12.5px',
  },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': {
    fontFamily: 'var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace)',
    lineHeight: '1.55',
  },
  '.cm-content': {
    caretColor: 'var(--dsw-alias-label-primary)',
    padding: '8px 0',
  },
  '.cm-gutters': {
    backgroundColor: 'transparent',
    border: 'none',
    color: 'var(--dsw-alias-label-tertiary)',
  },
  '.cm-activeLine': { backgroundColor: 'var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08))' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--dsw-alias-label-primary)' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, .cm-content ::selection': {
    backgroundColor: 'var(--dsw-alias-appearance-selected-fill, rgba(117, 117, 255, 0.22))',
  },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--dsw-alias-label-primary)' },
  '.cm-tooltip': {
    backgroundColor: 'var(--dsw-alias-bg-l1)',
    border: '1px solid var(--dsw-alias-border-l1)',
  },
  '.cm-panels': { backgroundColor: 'var(--dsw-alias-bg-l1)', color: 'var(--dsw-alias-label-primary)' },
  '.cm-searchMatch': { backgroundColor: 'var(--dsw-alias-state-warn-primary, rgba(255, 190, 70, 0.45))' },
})

const highlightStyle = HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword, t.modifier], color: 'var(--dsw-alias-brand-primary)', fontWeight: '600' },
  { tag: [t.string, t.special(t.string), t.regexp], color: 'var(--dsw-alias-state-success-primary, #4caf7a)' },
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--dsw-alias-label-tertiary)', fontStyle: 'italic' },
  { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--dsw-alias-state-warn-primary, #c98b3c)' },
  { tag: [t.function(t.variableName), t.definition(t.variableName)], color: 'var(--dsw-alias-brand-primary)' },
  { tag: [t.typeName, t.className, t.namespace], color: 'var(--dsw-alias-state-warn-primary, #c98b3c)' },
  { tag: [t.propertyName], color: 'var(--dsw-alias-label-primary)' },
  { tag: [t.heading, t.strong], fontWeight: '600' },
])

export interface CodeEditorProps {
  value: string
  language: string
  onChange: (value: string) => void
  onSave?: () => void
}

export function CodeEditor({ value, language, onChange, onSave }: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const onChangeRef = useRef(onChange)
  const onSaveRef = useRef(onSave)
  onChangeRef.current = onChange
  onSaveRef.current = onSave

  useEffect(() => {
    const host = hostRef.current
    if (host === null) return
    const view = new EditorView({
      doc: value,
      extensions: [
        basicSetup,
        languageExtension(language),
        editorTheme,
        Prec.highest(syntaxHighlighting(highlightStyle)),
        keymap.of([
          {
            key: 'Mod-s',
            run: () => {
              onSaveRef.current?.()
              return true
            },
          },
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChangeRef.current(update.state.doc.toString())
        }),
      ],
      parent: host,
    })
    viewRef.current = view
    return () => {
      viewRef.current = null
      view.destroy()
    }
    // value is deliberately omitted: rebuilding the view on every keystroke
    // would destroy the user's undo history. External value updates go through
    // the separate effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language])

  useEffect(() => {
    const view = viewRef.current
    if (view === null) return
    const current = view.state.doc.toString()
    if (current === value) return
    view.dispatch({ changes: { from: 0, to: current.length, insert: value } })
  }, [value])

  return <div ref={hostRef} className="lc-editor" />
}
