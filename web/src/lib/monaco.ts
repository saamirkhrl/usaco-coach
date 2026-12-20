import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'
import { loader } from '@monaco-editor/react'

self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
loader.config({ monaco })

monaco.editor.defineTheme('uc-light', {
  base: 'vs',
  inherit: true,
  rules: [
    { token: '', foreground: '172033' },
    { token: 'keyword', foreground: '2F4B8A' },
    { token: 'type', foreground: '2F4B8A' },
    { token: 'string', foreground: '1E7A4E' },
    { token: 'number', foreground: 'A0682F' },
    { token: 'comment', foreground: '8A94A3', fontStyle: 'italic' },
    { token: 'delimiter', foreground: '5B6678' },
    { token: 'operator', foreground: '5B6678' },
  ],
  colors: {
    'editor.foreground': '#172033',
    'editor.background': '#FFFFFF',
    'editorLineNumber.foreground': '#9AA4B2',
    'editor.lineHighlightBackground': '#F4F6F8',
    'editor.selectionBackground': '#DCE4F2',
  },
})
