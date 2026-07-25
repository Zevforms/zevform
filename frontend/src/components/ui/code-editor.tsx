'use client'

import { useRef, useEffect, useCallback, useState } from 'react'
import Prism from 'prismjs'
import 'prismjs/components/prism-javascript'
import 'prismjs/components/prism-typescript'
import 'prismjs/components/prism-python'
import 'prismjs/components/prism-java'
import 'prismjs/components/prism-c'
import 'prismjs/components/prism-cpp'
import 'prismjs/components/prism-csharp'
import 'prismjs/components/prism-go'
import 'prismjs/components/prism-rust'
import 'prismjs/components/prism-markup'
import 'prismjs/components/prism-css'
import 'prismjs/components/prism-sql'
import 'prismjs/components/prism-ruby'
import 'prismjs/components/prism-php'
import 'prismjs/components/prism-swift'
import 'prismjs/components/prism-kotlin'

const langMap: Record<string, string> = {
  javascript: 'javascript',
  typescript: 'typescript',
  python: 'python',
  java: 'java',
  c: 'c',
  cpp: 'cpp',
  csharp: 'csharp',
  go: 'go',
  rust: 'rust',
  html: 'markup',
  css: 'css',
  sql: 'sql',
  ruby: 'ruby',
  php: 'php',
  swift: 'swift',
  kotlin: 'kotlin',
}

interface CodeEditorProps {
  value: string
  onChange?: (value: string) => void
  language?: string
  theme?: 'dark' | 'light'
  placeholder?: string
  readOnly?: boolean
  rows?: number
}

export function CodeEditor({
  value,
  onChange,
  language = 'javascript',
  theme = 'dark',
  placeholder = '// Type your code here...',
  readOnly = false,
  rows = 8,
}: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const highlightRef = useRef<HTMLPreElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [isFocused, setIsFocused] = useState(false)

  const isDark = theme === 'dark'

  const highlight = useCallback(
    (code: string) => {
      const grammar = Prism.languages[langMap[language] || 'javascript']
      if (!grammar) return escapeHtml(code)
      return Prism.highlight(code, grammar, langMap[language] || 'javascript')
    },
    [language]
  )

  // Sync scroll between textarea and highlighted overlay
  const syncScroll = useCallback(() => {
    if (textareaRef.current && highlightRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft
    }
  }, [])

  // Handle tab key for indentation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Tab') {
        e.preventDefault()
        const textarea = textareaRef.current
        if (!textarea || readOnly) return
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const newValue = value.substring(0, start) + '  ' + value.substring(end)
        onChange?.(newValue)
        requestAnimationFrame(() => {
          textarea.selectionStart = textarea.selectionEnd = start + 2
        })
      }
    },
    [value, onChange, readOnly]
  )

  useEffect(() => {
    syncScroll()
  }, [value, syncScroll])

  const lineCount = (value || '').split('\n').length
  const displayLineCount = Math.max(lineCount, rows)

  // Token colors
  const colors = isDark
    ? {
        bg: '#1e1e2e',
        text: '#cdd6f4',
        lineNum: '#585b70',
        border: '#313244',
        keyword: '#cba6f7',
        string: '#a6e3a1',
        comment: '#6c7086',
        function: '#89b4fa',
        number: '#fab387',
        operator: '#89dceb',
        punctuation: '#9399b2',
        className: '#f9e2af',
        builtin: '#f38ba8',
        focusBorder: '#585b70',
      }
    : {
        bg: '#fafafa',
        text: '#383a42',
        lineNum: '#9ca0a9',
        border: '#e5e7eb',
        keyword: '#a626a4',
        string: '#50a14f',
        comment: '#a0a1a7',
        function: '#4078f2',
        number: '#986801',
        operator: '#0184bc',
        punctuation: '#383a42',
        className: '#c18401',
        builtin: '#e45649',
        focusBorder: '#a0a1a7',
      }

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .code-editor-${theme} .token.keyword { color: ${colors.keyword}; }
            .code-editor-${theme} .token.string,
            .code-editor-${theme} .token.template-string { color: ${colors.string}; }
            .code-editor-${theme} .token.comment { color: ${colors.comment}; font-style: italic; }
            .code-editor-${theme} .token.function { color: ${colors.function}; }
            .code-editor-${theme} .token.number { color: ${colors.number}; }
            .code-editor-${theme} .token.operator { color: ${colors.operator}; }
            .code-editor-${theme} .token.punctuation { color: ${colors.punctuation}; }
            .code-editor-${theme} .token.class-name { color: ${colors.className}; }
            .code-editor-${theme} .token.builtin { color: ${colors.builtin}; }
            .code-editor-${theme} .token.boolean { color: ${colors.number}; }
            .code-editor-${theme} .token.property { color: ${colors.function}; }
            .code-editor-${theme} .token.tag { color: ${colors.builtin}; }
            .code-editor-${theme} .token.attr-name { color: ${colors.className}; }
            .code-editor-${theme} .token.attr-value { color: ${colors.string}; }
            .code-editor-${theme} .token.selector { color: ${colors.builtin}; }
          `,
        }}
      />
      <div
        ref={containerRef}
        className={`code-editor-${theme} relative rounded-xl overflow-hidden`}
        style={{
          border: `1px solid ${isFocused ? colors.focusBorder : colors.border}`,
          transition: 'border-color 0.15s',
        }}
      >
        {/* Line numbers */}
        <div
          className="absolute left-0 top-0 bottom-0 select-none pointer-events-none z-10"
          style={{
            width: 44,
            backgroundColor: isDark ? '#181825' : '#f0f0f0',
            borderRight: `1px solid ${colors.border}`,
          }}
        >
          <div className="py-3 pr-2 text-right" style={{ paddingTop: 12 }}>
            {Array.from({ length: displayLineCount }).map((_, i) => (
              <div
                key={i}
                className="text-[11px] font-mono leading-5"
                style={{ color: colors.lineNum }}
              >
                {i + 1}
              </div>
            ))}
          </div>
        </div>

        {/* Highlighted code overlay */}
        <pre
          ref={highlightRef}
          className="absolute inset-0 m-0 overflow-hidden pointer-events-none"
          style={{
            backgroundColor: colors.bg,
            color: colors.text,
            paddingLeft: 56,
            paddingTop: 12,
            paddingRight: 12,
            paddingBottom: 12,
            fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
            fontSize: 13,
            lineHeight: '20px',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all',
          }}
          aria-hidden="true"
        >
          <code
            dangerouslySetInnerHTML={{
              __html: value
                ? highlight(value) + '\n'
                : `<span style="color: ${isDark ? '#585b70' : '#9ca0a9'}">${escapeHtml(placeholder)}</span>`,
            }}
          />
        </pre>

        {/* Editable textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          onScroll={syncScroll}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          readOnly={readOnly}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="relative w-full resize-none outline-none"
          style={{
            backgroundColor: 'transparent',
            color: 'transparent',
            caretColor: isDark ? '#cdd6f4' : '#383a42',
            paddingLeft: 56,
            paddingTop: 12,
            paddingRight: 12,
            paddingBottom: 12,
            fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
            fontSize: 13,
            lineHeight: '20px',
            minHeight: rows * 20 + 24,
            WebkitTextFillColor: 'transparent',
          }}
        />

        {/* Language badge */}
        <div
          className="absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wide select-none"
          style={{
            backgroundColor: isDark ? '#313244' : '#e5e7eb',
            color: isDark ? '#a6adc8' : '#6b7280',
          }}
        >
          {language}
        </div>
      </div>
    </>
  )
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}
