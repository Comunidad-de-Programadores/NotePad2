import { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor } from '@tiptap/react'
import { ColorPicker } from './ColorPicker'
import { LinkModal } from './LinkModal'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  Link2,
  MessageSquare,
  RemoveFormatting,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface FloatingFormatMenuProps {
  editor: Editor
  pageId?: string
}

export function FloatingFormatMenu({ editor, pageId }: FloatingFormatMenuProps) {
  const { t } = useTranslation()
  const { setCommentsPanelOpen } = useAppStore()
  const { notes, updateNote } = useNotesStore()
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false)
  const [linkMode, setLinkMode] = useState<'create' | 'edit'>('create')
  const [currentLink, setCurrentLink] = useState({ url: '', text: '' })
  const [isVisible, setIsVisible] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const updateMenu = () => {
      const { state } = editor
      const { selection } = state
      const { empty, from, to } = selection

      // Don't show if selection is empty
      if (empty) {
        setIsVisible(false)
        return
      }

      // Don't show if selection is too short (< 3 characters)
      const text = state.doc.textBetween(from, to, '')
      if (text.length < 3) {
        setIsVisible(false)
        return
      }

      // Don't show if we're in a code block
      if (editor.isActive('codeBlock')) {
        setIsVisible(false)
        return
      }

      // Calculate position
      const editorView = editor.view
      const start = editorView.coordsAtPos(from)
      const end = editorView.coordsAtPos(to)

      const centerX = (start.left + end.left) / 2
      const menuWidth = menuRef.current?.offsetWidth || 400
      const left = Math.max(10, centerX - menuWidth / 2)
      const top = start.top - 60 // Position above selection

      setPosition({ top, left })
      setIsVisible(true)
    }

    // Update menu on selection change
    editor.on('selectionUpdate', updateMenu)
    editor.on('transaction', updateMenu)

    return () => {
      editor.off('selectionUpdate', updateMenu)
      editor.off('transaction', updateMenu)
    }
  }, [editor])

  // Hide menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        const selection = window.getSelection()
        if (!selection || selection.toString().length < 3) {
          setIsVisible(false)
        }
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleOpenLinkModal = () => {
    const previousUrl = editor.getAttributes('link').href || ''
    const { from, to } = editor.state.selection
    const text = editor.state.doc.textBetween(from, to, '')

    setCurrentLink({ url: previousUrl, text })
    setLinkMode(previousUrl ? 'edit' : 'create')
    setIsLinkModalOpen(true)
  }

  const handleSaveLink = (url: string, text: string, openInNewTab: boolean) => {
    // Set the link
    editor
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({
        href: url,
        target: openInNewTab ? '_blank' : undefined,
      })
      .run()

    // Update text if changed
    if (text && text !== currentLink.text) {
      editor.chain().focus().insertContent(text).run()
    }
  }

  const handleRemoveLink = () => {
    editor.chain().focus().unsetLink().run()
  }

  const handleClearFormatting = () => {
    editor.chain().focus().clearNodes().unsetAllMarks().run()
  }

  const handleAddComment = () => {
    if (!pageId) return

    const { from, to } = editor.state.selection
    const text = editor.state.doc.textBetween(from, to, '')

    if (text.length < 3) return

    // Create a new comment
    const commentId = `comment-${Date.now()}`
    const page = notes.find((n) => n.id === pageId)
    const existingComments = page?.comments || []

    const newComment = {
      id: commentId,
      content: '',
      quotedText: text,
      from,
      to,
      createdAt: Date.now(),
      resolved: false,
    }

    // Add comment mark to the selected text
    ;(editor.chain().focus() as any).setCommentMark(commentId).run()

    // Save comment to the page
    updateNote(pageId, {
      comments: [...existingComments, newComment],
    })

    // Open comments panel
    setCommentsPanelOpen(true)
  }

  const handleTextColor = (colorId: string) => {
    if (colorId === 'default') {
      editor.chain().focus().unsetColor().run()
    } else {
      editor.chain().focus().setColor(colorId).run()
    }
  }

  const handleBackgroundColor = (colorId: string) => {
    if (colorId === 'default') {
      editor.chain().focus().unsetHighlight().run()
    } else {
      editor.chain().focus().setHighlight({ color: colorId }).run()
    }
  }

  if (!isVisible) return null

  return (
    <>
      <div
        ref={menuRef}
        style={{
          position: 'fixed',
          top: `${position.top}px`,
          left: `${position.left}px`,
          zIndex: 50,
        }}
        className="flex items-center gap-0.5 px-1.5 py-1.5 rounded-xl border border-border/60 shadow-2xl shadow-black/20 backdrop-blur-lg bg-background/95"
      >
        {/* Group 1: Basic format */}
        <FormatButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          isActive={editor.isActive('bold')}
          icon={<Bold className="w-3.5 h-3.5" />}
          title={t('editor.bold')}
          shortcut="⌘B"
        />
        <FormatButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          isActive={editor.isActive('italic')}
          icon={<Italic className="w-3.5 h-3.5" />}
          title={t('editor.italic')}
          shortcut="⌘I"
        />
        <FormatButton
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          isActive={editor.isActive('underline')}
          icon={<Underline className="w-3.5 h-3.5" />}
          title={t('editor.underline')}
          shortcut="⌘U"
        />
        <FormatButton
          onClick={() => editor.chain().focus().toggleStrike().run()}
          isActive={editor.isActive('strike')}
          icon={<Strikethrough className="w-3.5 h-3.5" />}
          title={t('editor.strikethrough')}
          shortcut="⌘⇧S"
        />
        <FormatButton
          onClick={() => editor.chain().focus().toggleCode().run()}
          isActive={editor.isActive('code')}
          icon={<Code className="w-3.5 h-3.5" />}
          title={t('editor.code')}
          shortcut="⌘E"
        />

        {/* Separator */}
        <div className="w-px h-5 bg-border/60 mx-1 rounded-full" />

        {/* Group 2: Colors + links */}
        <ColorPicker
          onSelectTextColor={handleTextColor}
          onSelectBackgroundColor={handleBackgroundColor}
          currentTextColor={editor.getAttributes('textStyle').color}
          currentBackgroundColor={editor.getAttributes('highlight').color}
        />
        <FormatButton
          onClick={handleOpenLinkModal}
          isActive={editor.isActive('link')}
          icon={<Link2 className="w-3.5 h-3.5" />}
          title={t('editor.link')}
          shortcut="⌘K"
        />
        <FormatButton
          onClick={handleAddComment}
          isActive={editor.isActive('commentMark')}
          icon={<MessageSquare className="w-3.5 h-3.5" />}
          title={t('editor.comment')}
          disabled={!pageId}
        />

        {/* Separator */}
        <div className="w-px h-5 bg-border/60 mx-1 rounded-full" />

        {/* Group 3: Clear */}
        <FormatButton
          onClick={handleClearFormatting}
          isActive={false}
          icon={<RemoveFormatting className="w-3.5 h-3.5" />}
          title={t('editor.clearFormatting')}
          shortcut="⌘\\"
        />
      </div>

      {/* Link Modal */}
      <LinkModal
        isOpen={isLinkModalOpen}
        onClose={() => setIsLinkModalOpen(false)}
        onSave={handleSaveLink}
        onRemove={linkMode === 'edit' ? handleRemoveLink : undefined}
        initialUrl={currentLink.url}
        initialText={currentLink.text}
        mode={linkMode}
      />
    </>
  )
}

// Format Button Component
interface FormatButtonProps {
  onClick: () => void
  isActive: boolean
  icon: React.ReactNode
  title: string
  shortcut?: string
  disabled?: boolean
}

function FormatButton({
  onClick,
  isActive,
  icon,
  title,
  shortcut,
  disabled = false,
}: FormatButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'p-1.5 rounded-lg transition-all duration-100',
        isActive && 'bg-accent text-text-on-accent shadow-sm shadow-accent/30',
        !isActive && !disabled && 'text-text-secondary hover:bg-accent/10 hover:text-text-primary',
        disabled && 'opacity-25 cursor-not-allowed'
      )}
      title={shortcut ? `${title} (${shortcut})` : title}
    >
      {icon}
    </button>
  )
}
