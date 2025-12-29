import { ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'
import { common, createLowlight } from 'lowlight'
import { NodeViewContent, NodeViewWrapper } from '@tiptap/react'
import { useState, useRef } from 'react'
import { SimpleSelect, SelectItem } from '@/components/ui/SimpleSelect'
import { Button } from '@/components/ui/Button'
import { Copy, Check, WrapText, Hash } from 'lucide-react'

// Create lowlight instance with common languages (built-in)
const lowlight = createLowlight(common)

// Language options (using common languages from lowlight)
export const LANGUAGES = [
  { value: 'plaintext', label: 'Plain Text' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'jsx', label: 'JSX' },
  { value: 'tsx', label: 'TSX' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'c', label: 'C' },
  { value: 'cpp', label: 'C++' },
  { value: 'csharp', label: 'C#' },
  { value: 'php', label: 'PHP' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'swift', label: 'Swift' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'scala', label: 'Scala' },
  { value: 'r', label: 'R' },
  { value: 'perl', label: 'Perl' },
  { value: 'lua', label: 'Lua' },
  { value: 'html', label: 'HTML' },
  { value: 'xml', label: 'XML' },
  { value: 'css', label: 'CSS' },
  { value: 'scss', label: 'SCSS' },
  { value: 'less', label: 'LESS' },
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'sql', label: 'SQL' },
  { value: 'bash', label: 'Bash' },
  { value: 'shell', label: 'Shell' },
  { value: 'powershell', label: 'PowerShell' },
  { value: 'dockerfile', label: 'Dockerfile' },
  { value: 'makefile', label: 'Makefile' },
  { value: 'diff', label: 'Diff' },
  { value: 'ini', label: 'INI' },
]

function CodeBlockComponent({
  node,
  updateAttributes,
}: NodeViewProps) {
  const [copied, setCopied] = useState(false)
  const codeRef = useRef<HTMLPreElement>(null)

  const handleCopy = () => {
    if (codeRef.current) {
      const code = codeRef.current.innerText
      navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const toggleLineNumbers = () => {
    updateAttributes({ showLineNumbers: !node.attrs.showLineNumbers })
  }

  const toggleWrapLines = () => {
    updateAttributes({ wrapLines: !node.attrs.wrapLines })
  }

  const handleLanguageChange = (value: string) => {
    updateAttributes({ language: value })
  }

  const language = node.attrs.language as string
  const showLineNumbers = node.attrs.showLineNumbers as boolean
  const wrapLines = node.attrs.wrapLines as boolean

  return (
    <NodeViewWrapper className="code-block-wrapper my-4">
      <div className="relative rounded-lg border border-border bg-surface-secondary overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-surface border-b border-border">
          <div className="flex items-center gap-2">
            {/* Language Selector */}
            <SimpleSelect
              value={language || 'plaintext'}
              onValueChange={handleLanguageChange}
              className="w-[140px] h-8 text-xs"
            >
              {LANGUAGES.map((lang) => (
                <SelectItem key={lang.value} value={lang.value}>
                  {lang.label}
                </SelectItem>
              ))}
            </SimpleSelect>

            {/* Line Numbers Toggle */}
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleLineNumbers}
              className={`h-8 px-2 ${
                showLineNumbers ? 'bg-accent text-white' : 'text-text-secondary'
              }`}
              title="Toggle line numbers"
            >
              <Hash className="w-4 h-4" />
            </Button>

            {/* Wrap Lines Toggle */}
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleWrapLines}
              className={`h-8 px-2 ${
                wrapLines ? 'bg-accent text-white' : 'text-text-secondary'
              }`}
              title="Wrap lines"
            >
              <WrapText className="w-4 h-4" />
            </Button>
          </div>

          {/* Copy Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="h-8 px-2 text-text-secondary hover:text-text-primary"
            title="Copy code"
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-500" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </Button>
        </div>

        {/* Code Content */}
        <div className="relative">
          <pre
            ref={codeRef}
            className={`
              ${showLineNumbers ? 'code-with-line-numbers' : ''}
              ${wrapLines ? 'whitespace-pre-wrap' : 'whitespace-pre'}
              p-4 overflow-x-auto font-mono text-sm
            `}
          >
            <NodeViewContent />
          </pre>
        </div>
      </div>
    </NodeViewWrapper>
  )
}

export const EnhancedCodeBlock = CodeBlockLowlight.extend({
  name: 'codeBlock',

  addAttributes() {
    return {
      language: {
        default: 'plaintext',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-language'),
        renderHTML: (attributes: Record<string, any>) => {
          return {
            'data-language': attributes.language,
            class: `language-${attributes.language}`,
          }
        },
      },
      showLineNumbers: {
        default: true,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-line-numbers') === 'true',
        renderHTML: (attributes: Record<string, any>) => {
          return {
            'data-line-numbers': attributes.showLineNumbers,
          }
        },
      },
      wrapLines: {
        default: false,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-wrap-lines') === 'true',
        renderHTML: (attributes: Record<string, any>) => {
          return {
            'data-wrap-lines': attributes.wrapLines,
          }
        },
      },
    }
  },

  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockComponent)
  },

  addKeyboardShortcuts() {
    return {
      // Ctrl/Cmd + Shift + C
      'Mod-Shift-c': () => {
        return this.editor.commands.toggleCodeBlock()
      },
    }
  },
}).configure({
  lowlight,
})
