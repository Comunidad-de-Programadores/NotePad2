import { useEffect, useRef, useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import TaskItem from '@tiptap/extension-task-item'
import { mergeAttributes } from '@tiptap/core'
import Typography from '@tiptap/extension-typography'
import HorizontalRule from '@tiptap/extension-horizontal-rule'
import { TextStyle } from '@tiptap/extension-text-style'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import { SlashCommand } from '@/extensions/SlashCommand'
import { HeadingWithAnchor } from '@/extensions/HeadingWithAnchor'
import { TaskListWithProgress } from '@/extensions/TaskListWithProgress'
import { ImageBlock } from '@/extensions/ImageBlock'
import { VideoBlock } from '@/extensions/VideoBlock'
import { AudioBlock } from '@/extensions/AudioBlock'
import { FileAttachmentBlock } from '@/extensions/FileAttachmentBlock'
import { MathBlock } from '@/extensions/MathBlock'
import { TocBlock } from '@/extensions/TocBlock'
import { EmbedBlock } from '@/extensions/EmbedBlock'
import { QuoteBlock } from '@/extensions/QuoteBlock'
import { CalloutBlock } from '@/extensions/CalloutBlock'
import { EnhancedCodeBlock } from '@/extensions/CodeBlock'
import {
  EnhancedTable,
  EnhancedTableRow,
  EnhancedTableCell,
  EnhancedTableHeader,
} from '@/extensions/TableBlock'
import { ToggleBlock } from '@/extensions/ToggleBlock'
import { TextColor } from '@/extensions/TextColor'
import { TextHighlight } from '@/extensions/TextHighlight'
import { SearchExtension } from '@/extensions/SearchExtension'
import { VariableExtension } from '@/extensions/VariableExtension'
import { VariableSuggestion } from '@/extensions/VariableSuggestion'
import { CommentMark } from '@/extensions/CommentMark'
import { MultiCursorExtension } from '@/extensions/MultiCursorExtension'
import { FloatingFormatMenu } from '@/components/editor/FloatingFormatMenu'
import { BlockControls } from '@/components/editor/BlockControls'
import { DndContext, DragOverlay, closestCenter } from '@dnd-kit/core'
import { useBlockDragDrop } from '@/hooks/useBlockDragDrop'
import { SearchPanel } from '@/components/editor/SearchPanel'
import { VariablesPanel } from '@/components/editor/VariablesPanel'
import { VariableModal } from '@/components/editor/VariableModal'
import { CommentsPanel } from '@/components/editor/CommentsPanel'
import { Breadcrumb } from '@/components/editor/Breadcrumb'
import { PageAnalytics } from '@/components/pages/PageAnalytics'
import type { Note } from '@/types/note'
import {
  Bold,
  Italic,
  Strikethrough,
  Code,
  Underline as UnderlineIcon,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  CodeSquare,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface PageEditorProps {
  page: Note
}

export function PageEditor({ page }: PageEditorProps) {
  const { t } = useTranslation()
  const { updateNote, saveVersion, notes, selectNote, getProjectPages } = useNotesStore()
  const projects = useNotesStore((state) => state.projects)
  const { recentBlocks, addRecentBlock, setSearchPanelOpen, setSearchPanelMode, focusModeEnabled } = useAppStore()
  const [isSaving, setIsSaving] = useState(false)
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const versionSaveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastContentRef = useRef<string>(page.content)
  const lastVersionSaveRef = useRef<number>(Date.now())

  // HU-101: Get all variables (local + global) for the variable suggestion extension
  // ✅ FIX: Subscribe to notes and projects directly so variables update in real-time
  const pageVariables = useMemo(() => {
    const currentNote = notes.find((n) => n.id === page.id)
    if (!currentNote) return []

    const localVariables = currentNote.variables || []
    const project = projects.find((p) => p.id === currentNote.projectId)
    const globalVariables = project?.variables || []

    // Return local variables first, then global variables
    return [...localVariables, ...globalVariables]
  }, [page.id, notes, projects])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false, // Disable default code block to use lowlight
        heading: false, // Disable default heading to use custom HeadingWithAnchor
        blockquote: false, // Disable default blockquote to use custom QuoteBlock
        horizontalRule: false, // Disable to use custom HorizontalRule
      }),
      HeadingWithAnchor.configure({
        levels: [1, 2, 3],
      }),
      Placeholder.configure({
        placeholder: ({ node }) => {
          // Con showOnlyCurrent: true, este placeholder solo se muestra
          // cuando el nodo tiene el cursor, así que ya sabemos que tiene focus

          if (node.type.name === 'heading') {
            const level = node.attrs.level
            return `Título ${level} - Presiona '/' para comandos`
          }

          if (node.type.name === 'paragraph') {
            return "Escribe algo o presiona '/' para ver comandos..."
          }

          if (node.type.name === 'codeBlock') {
            return 'Escribe tu código...'
          }

          if (node.type.name === 'taskItem') {
            return 'Tarea pendiente'
          }

          return t('pages.contentPlaceholder')
        },
        showOnlyWhenEditable: true,
        showOnlyCurrent: true,
      }),
      TaskListWithProgress,
      // TaskItem con inline styles garantizados en renderHTML.
      // Los inline styles NO pueden ser sobrescritos por CSS externo,
      // lo que garantiza la alineación checkbox↔texto en cualquier contexto.
      TaskItem.extend({
        renderHTML({ node, HTMLAttributes }) {
          return [
            'li',
            mergeAttributes(HTMLAttributes, {
              'data-type': 'taskItem',
              'data-checked': String(node.attrs.checked),
              style: [
                'display: flex',
                'align-items: center',
                'gap: 0.6rem',
                'list-style: none',
                'padding: 0.15rem 0',
                'margin: 0',
              ].join('; '),
            }),
            [
              'label',
              {
                contenteditable: 'false',
                style: [
                  'display: flex',
                  'align-items: center',
                  'flex-shrink: 0',
                  'cursor: pointer',
                  'user-select: none',
                  'line-height: 0',
                ].join('; '),
              },
              [
                'input',
                {
                  type: 'checkbox',
                  ...(node.attrs.checked ? { checked: 'checked' } : {}),
                },
              ],
            ],
            [
              'div',
              {
                style: 'flex: 1; min-width: 0; margin: 0;',
              },
              0,
            ],
          ]
        },
      }).configure({ nested: true }),
      Typography,
      EnhancedCodeBlock,
      HorizontalRule,
      EnhancedTable,
      EnhancedTableRow,
      EnhancedTableCell,
      EnhancedTableHeader,
      ImageBlock,
      VideoBlock,
      AudioBlock,
      FileAttachmentBlock,
      MathBlock,
      TocBlock,
      EmbedBlock,
      QuoteBlock,
      CalloutBlock,
      ToggleBlock,
      // Text formatting extensions (HU-022, HU-023, HU-024)
      // Underline, // Removed to fix duplicate extension warning
      TextStyle,
      TextColor,
      TextHighlight,
      // Link.configure({ // Removed to fix duplicate extension warning
      //   openOnClick: false,
      //   HTMLAttributes: {
      //     class: 'text-accent hover:underline cursor-pointer',
      //   },
      // }),
      SlashCommand.configure({
        recentBlocks,
        onRecentBlockUsed: (blockId) => {
          addRecentBlock(blockId)
        },
      }),
      // Search extension (HU-025, HU-026)
      SearchExtension,
      // Variables extensions (HU-028 to HU-031)
      VariableExtension,
      VariableSuggestion.configure({
        variables: pageVariables,
      }),
      // Comments extension (HU-047)
      CommentMark,
      // Multi-cursor extension (Alt+Click like VS Code)
      MultiCursorExtension,
      // Drag handles extension (HU-046) - DISABLED: Causes freezing
      // DragHandle,
    ],
    content: page.content,
    editorProps: {
      attributes: {
        class: `prose prose-sm sm:prose lg:prose-lg max-w-none focus:outline-none min-h-[400px] text-text-primary ${focusModeEnabled ? 'focus-mode-editor' : ''
          }`,
      },
      handleKeyDown: (_view, event) => {
        // Keyboard shortcuts for headings (Ctrl/Cmd + Alt + 1/2/3)
        if ((event.ctrlKey || event.metaKey) && event.altKey) {
          if (event.key === '1') {
            event.preventDefault()
            editor?.chain().focus().toggleHeading({ level: 1 }).run()
            return true
          }
          if (event.key === '2') {
            event.preventDefault()
            editor?.chain().focus().toggleHeading({ level: 2 }).run()
            return true
          }
          if (event.key === '3') {
            event.preventDefault()
            editor?.chain().focus().toggleHeading({ level: 3 }).run()
            return true
          }
          // Keyboard shortcut for toggle block (Ctrl/Cmd + Alt + T) - HU-020
          if (event.key === 't' || event.key === 'T') {
            event.preventDefault()
              ; (editor?.chain().focus() as any).toggleToggleBlock().run()
            return true
          }
        }

        // Keyboard shortcuts for lists (Ctrl/Cmd + Shift + 7/8/9)
        if ((event.ctrlKey || event.metaKey) && event.shiftKey) {
          if (event.key === '7') {
            event.preventDefault()
            editor?.chain().focus().toggleOrderedList().run()
            return true
          }
          if (event.key === '8') {
            event.preventDefault()
            editor?.chain().focus().toggleBulletList().run()
            return true
          }
          if (event.key === '9') {
            event.preventDefault()
            editor?.chain().focus().toggleTaskList().run()
            return true
          }
          // Keyboard shortcut for code block (Ctrl/Cmd + Shift + C) - HU-018
          if (event.key === 'C' || event.key === 'c') {
            event.preventDefault()
            editor?.chain().focus().toggleCodeBlock().run()
            return true
          }
          // Keyboard shortcut for strikethrough (Ctrl/Cmd + Shift + S) - HU-022
          if (event.key === 'S' || event.key === 's') {
            event.preventDefault()
            editor?.chain().focus().toggleStrike().run()
            return true
          }
          // Keyboard shortcut for removing link (Ctrl/Cmd + Shift + K) - HU-024
          if (event.key === 'K' || event.key === 'k') {
            event.preventDefault()
            editor?.chain().focus().unsetLink().run()
            return true
          }
        }

        // Text formatting shortcuts (HU-022, HU-024)
        if (event.ctrlKey || event.metaKey) {
          // Search (Ctrl/Cmd + F) - HU-025
          if (event.key === 'f' || event.key === 'F') {
            event.preventDefault()
            setSearchPanelMode('find')
            setSearchPanelOpen(true)
            return true
          }
          // Replace (Ctrl/Cmd + H) - HU-026
          if (event.key === 'h' || event.key === 'H') {
            event.preventDefault()
            setSearchPanelMode('replace')
            setSearchPanelOpen(true)
            return true
          }
          // Inline code (Ctrl/Cmd + E)
          if (event.key === 'e' || event.key === 'E') {
            event.preventDefault()
            editor?.chain().focus().toggleCode().run()
            return true
          }
          // Link (Ctrl/Cmd + K)
          if (event.key === 'k' || event.key === 'K') {
            event.preventDefault()
            // This will be handled by the FloatingFormatMenu
            return false
          }
          // Clear formatting (Ctrl/Cmd + \)
          if (event.key === '\\') {
            event.preventDefault()
            editor?.chain().focus().clearNodes().unsetAllMarks().run()
            return true
          }
          // Duplicate block (Ctrl/Cmd + D) - HU-049
          if (event.key === 'd' || event.key === 'D') {
            event.preventDefault()
            const { state } = editor
            const { selection } = state
            const { $from, $to } = selection

            // Get the current node
            const node = $from.node($from.depth)

            // Insert a copy of the current node after it
            const tr = state.tr.insert($to.after($from.depth), node)
            editor.view.dispatch(tr)
            return true
          }
          // Previous page (Ctrl/Cmd + [) - HU-049
          if (event.key === '[') {
            event.preventDefault()
            const projectPages = getProjectPages(page.projectId).sort((a, b) => a.order - b.order)
            const currentIndex = projectPages.findIndex(p => p.id === page.id)
            if (currentIndex > 0) {
              selectNote(projectPages[currentIndex - 1].id)
            }
            return true
          }
          // Next page (Ctrl/Cmd + ]) - HU-049
          if (event.key === ']') {
            event.preventDefault()
            const projectPages = getProjectPages(page.projectId).sort((a, b) => a.order - b.order)
            const currentIndex = projectPages.findIndex(p => p.id === page.id)
            if (currentIndex < projectPages.length - 1) {
              selectNote(projectPages[currentIndex + 1].id)
            }
            return true
          }
          // Go to next bookmark (Ctrl/Cmd + M) - HU-049
          if (event.key === 'm' || event.key === 'M') {
            event.preventDefault()
            const bookmarkedPages = notes.filter(n => n.projectId === page.projectId && n.isBookmarked)
            if (bookmarkedPages.length > 0) {
              const currentIndex = bookmarkedPages.findIndex(p => p.id === page.id)
              const nextIndex = (currentIndex + 1) % bookmarkedPages.length
              selectNote(bookmarkedPages[nextIndex].id)
            }
            return true
          }
        }

        // Keyboard shortcuts with Ctrl/Cmd + Shift
        if ((event.ctrlKey || event.metaKey) && event.shiftKey) {
          // Delete block (Ctrl/Cmd + Shift + Backspace) - HU-049
          if (event.key === 'Backspace') {
            event.preventDefault()
            const { state } = editor
            const { selection } = state
            const { $from } = selection

            // Delete the entire block
            const tr = state.tr.delete($from.before($from.depth), $from.after($from.depth))
            editor.view.dispatch(tr)
            return true
          }
          // Select all page (Ctrl/Cmd + Shift + A) - HU-049
          if (event.key === 'A' || event.key === 'a') {
            event.preventDefault()
            editor?.commands.selectAll()
            return true
          }
          // First page (Ctrl/Cmd + Shift + [) - HU-049
          if (event.key === '{') { // Shift + [ = {
            event.preventDefault()
            const projectPages = getProjectPages(page.projectId).sort((a, b) => a.order - b.order)
            if (projectPages.length > 0) {
              selectNote(projectPages[0].id)
            }
            return true
          }
          // Last page (Ctrl/Cmd + Shift + ]) - HU-049
          if (event.key === '}') { // Shift + ] = }
            event.preventDefault()
            const projectPages = getProjectPages(page.projectId).sort((a, b) => a.order - b.order)
            if (projectPages.length > 0) {
              selectNote(projectPages[projectPages.length - 1].id)
            }
            return true
          }
          // Toggle bookmark (Ctrl/Cmd + Shift + M) - HU-049
          if (event.key === 'M' || event.key === 'm') {
            event.preventDefault()
            updateNote(page.id, { isBookmarked: !page.isBookmarked })
            return true
          }
        }

        // Alt key shortcuts
        if (event.altKey) {
          // Scroll up without changing selection (Alt + ↑) - HU-049
          if (event.key === 'ArrowUp') {
            event.preventDefault()
            window.scrollBy({ top: -100, behavior: 'smooth' })
            return true
          }
          // Scroll down without changing selection (Alt + ↓) - HU-049
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            window.scrollBy({ top: 100, behavior: 'smooth' })
            return true
          }
        }

        return false
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML()
      lastContentRef.current = html

      // Clear previous timeout
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }

      // Auto-save after 3 seconds of inactivity (HU-011)
      setIsSaving(true)
      saveTimeoutRef.current = setTimeout(() => {
        updateNote(page.id, { content: html })
        setIsSaving(false)
      }, 3000)
    },
    onBlur: ({ editor }) => {
      // Save immediately when changing blocks (HU-011)
      const html = editor.getHTML()
      if (html !== lastContentRef.current) {
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current)
        }
        updateNote(page.id, { content: html })
        setIsSaving(false)
        lastContentRef.current = html
      }
    },
  })

  // Drag and drop hook
  const {
    activeId,
    activeIndex,
    activeElement,
    overIndex,
    dragDirection,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDragCancel,
  } = useBlockDragDrop(editor)

  // Update editor content when page changes
  useEffect(() => {
    if (editor && page.content !== editor.getHTML()) {
      // Use queueMicrotask to avoid flushSync error during render
      queueMicrotask(() => {
        editor.commands.setContent(page.content)
      })
    }
  }, [page.id, page.content, editor])

  // Auto-save version every 10 minutes (HU-042)
  useEffect(() => {
    // Clear existing interval
    if (versionSaveIntervalRef.current) {
      clearInterval(versionSaveIntervalRef.current)
    }

    // Set up interval to save version every 10 minutes
    versionSaveIntervalRef.current = setInterval(() => {
      if (editor) {
        const currentContent = editor.getHTML()
        const timeSinceLastSave = Date.now() - lastVersionSaveRef.current

        // Only save if content changed and at least 10 minutes passed
        if (currentContent !== lastContentRef.current && timeSinceLastSave >= 600000) {
          saveVersion(page.id, 'auto', 'Auto-guardado periódico')
          lastVersionSaveRef.current = Date.now()
        }
      }
    }, 600000) // 10 minutes in milliseconds

    return () => {
      if (versionSaveIntervalRef.current) {
        clearInterval(versionSaveIntervalRef.current)
      }
    }
  }, [editor, page.id, saveVersion])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
      if (versionSaveIntervalRef.current) {
        clearInterval(versionSaveIntervalRef.current)
      }
    }
  }, [])

  if (!editor) {
    return null
  }

  return (
    <div className="space-y-4">
      {/* Breadcrumb Navigation - HU-089 - hidden in focus mode */}
      {!focusModeEnabled && (
        <Breadcrumb
          currentPage={page}
          onNavigate={(pageId) => {
            const pageToNavigate = notes.find(n => n.id === pageId)
            if (pageToNavigate) {
              selectNote(pageId)
            }
          }}
        />
      )}

      {/* Floating Format Menu - HU-021 - hidden in focus mode */}
      {!focusModeEnabled && <FloatingFormatMenu editor={editor} pageId={page.id} />}

      {/* Search Panel - HU-025, HU-026 */}
      <SearchPanel editor={editor} />

      {/* Variables Panel - HU-028 to HU-031 - hidden in focus mode */}
      {!focusModeEnabled && <VariablesPanel pageId={page.id} />}

      {/* Variable Modal - HU-028, HU-030 */}
      <VariableModal pageId={page.id} />

      {/* Comments Panel - HU-047 - hidden in focus mode */}
      {!focusModeEnabled && (
        <AnimatePresence>
          <CommentsPanel pageId={page.id} editor={editor} />
        </AnimatePresence>
      )}

      {/* Toolbar - hidden in focus mode */}
      {!focusModeEnabled && (
        <div className="flex flex-wrap items-center gap-1 p-2 bg-surface border border-border rounded-lg sticky top-0 z-10">
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBold().run()}
            isActive={editor.isActive('bold')}
            icon={<Bold className="w-4 h-4" />}
            title={t('editor.bold')}
          />
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleItalic().run()}
            isActive={editor.isActive('italic')}
            icon={<Italic className="w-4 h-4" />}
            title={t('editor.italic')}
          />
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            isActive={editor.isActive('underline')}
            icon={<UnderlineIcon className="w-4 h-4" />}
            title={t('editor.underline')}
          />
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleStrike().run()}
            isActive={editor.isActive('strike')}
            icon={<Strikethrough className="w-4 h-4" />}
            title={t('editor.strike')}
          />
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleCode().run()}
            isActive={editor.isActive('code')}
            icon={<Code className="w-4 h-4" />}
            title={t('editor.code')}
          />

          <div className="w-px h-6 bg-border mx-1" />

          <ToolbarButton
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            isActive={editor.isActive('heading', { level: 1 })}
            icon={<Heading1 className="w-4 h-4" />}
            title={t('editor.heading1')}
          />
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            isActive={editor.isActive('heading', { level: 2 })}
            icon={<Heading2 className="w-4 h-4" />}
            title={t('editor.heading2')}
          />
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            isActive={editor.isActive('heading', { level: 3 })}
            icon={<Heading3 className="w-4 h-4" />}
            title={t('editor.heading3')}
          />

          <div className="w-px h-6 bg-border mx-1" />

          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            isActive={editor.isActive('bulletList')}
            icon={<List className="w-4 h-4" />}
            title={t('editor.bulletList')}
          />
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            isActive={editor.isActive('orderedList')}
            icon={<ListOrdered className="w-4 h-4" />}
            title={t('editor.orderedList')}
          />
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleTaskList().run()}
            isActive={editor.isActive('taskList')}
            icon={<CheckSquare className="w-4 h-4" />}
            title={t('editor.taskList')}
          />

          <div className="w-px h-6 bg-border mx-1" />

          <ToolbarButton
            onClick={() => (editor.chain().focus() as any).toggleQuoteBlock().run()}
            isActive={editor.isActive('quoteBlock')}
            icon={<Quote className="w-4 h-4" />}
            title={t('editor.blockquote')}
          />
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            isActive={editor.isActive('codeBlock')}
            icon={<CodeSquare className="w-4 h-4" />}
            title={t('editor.codeBlock')}
          />

          {/* Save indicator */}
          <div className="ml-auto">
            <AnimatePresence mode="wait">
              {isSaving && (
                <motion.span
                  key="saving"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-xs text-text-secondary"
                >
                  {t('pages.saving')}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Editor Content con Drag & Drop */}
      <DndContext
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
        collisionDetection={closestCenter}
      >
        <EditorContent editor={editor} className="min-h-[400px]" />

        {/* Block Controls (+ y grip) */}
        <BlockControls editor={editor} activeIndex={activeIndex} overIndex={overIndex} dragDirection={dragDirection} />

        {/* Drag Overlay (preview durante drag) */}
        <DragOverlay>
          {activeId && activeElement ? (
            <div className="drag-overlay">
              <div
                className="bg-surface border-2 border-accent rounded-lg shadow-2xl"
                style={{
                  padding: '1rem',
                  maxWidth: '600px',
                  pointerEvents: 'none'
                }}
                dangerouslySetInnerHTML={{
                  __html: activeElement.innerHTML
                }}
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Page Analytics - HU-103 */}
      <PageAnalytics
        editor={editor}
        projectId={page.projectId}
        noteId={page.id}
        lastEdited={page.updatedAt}
      />
    </div>
  )
}

// Toolbar Button Component
function ToolbarButton({
  onClick,
  isActive,
  icon,
  title,
}: {
  onClick: () => void
  isActive: boolean
  icon: React.ReactNode
  title: string
}) {
  return (
    <button
      onClick={onClick}
      className={`p-2 rounded transition-colors ${isActive
        ? 'bg-accent text-white'
        : 'text-text-secondary hover:bg-border hover:text-text-primary'
        }`}
      title={title}
      aria-label={title}
      aria-pressed={isActive}
      role="button"
    >
      {icon}
    </button>
  )
}
