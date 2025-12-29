import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor } from '@tiptap/react'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import type { Comment } from '@/types/note'
import {
  X,
  MessageSquare,
  Check,
  Trash2,
  Edit3,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { motion, AnimatePresence } from 'framer-motion'

interface CommentsPanelProps {
  pageId: string
  editor: Editor | null
}

export function CommentsPanel({ pageId, editor }: CommentsPanelProps) {
  const { t } = useTranslation()
  const { notes, updateNote } = useNotesStore()
  const { commentsPanelOpen, setCommentsPanelOpen } = useAppStore()
  const [showResolved, setShowResolved] = useState(false)
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')

  const page = notes.find((n) => n.id === pageId)
  const comments = page?.comments || []
  const activeComments = comments.filter((c) => !c.resolved)
  const resolvedComments = comments.filter((c) => c.resolved)

  if (!commentsPanelOpen) return null

  const handleResolveComment = (commentId: string) => {
    if (!page) return

    const updatedComments = comments.map((c) =>
      c.id === commentId ? { ...c, resolved: !c.resolved } : c
    )

    updateNote(pageId, { comments: updatedComments })
  }

  const handleDeleteComment = (commentId: string) => {
    if (!page) return

    const updatedComments = comments.filter((c) => c.id !== commentId)
    updateNote(pageId, { comments: updatedComments })

    // Remove the comment mark from the editor
    if (editor) {
      const { state } = editor
      const { doc } = state

      // Find all positions with this comment mark and remove it
      const tr = state.tr
      doc.descendants((node, pos) => {
        if (node.isText && node.marks) {
          node.marks.forEach((mark) => {
            if (mark.type.name === 'commentMark' && mark.attrs.commentId === commentId) {
              tr.removeMark(pos, pos + node.nodeSize, mark.type)
            }
          })
        }
      })

      if (tr.docChanged) {
        editor.view.dispatch(tr)
      }
    }
  }

  const handleEditComment = (comment: Comment) => {
    setEditingCommentId(comment.id)
    setEditContent(comment.content)
  }

  const handleSaveEdit = (commentId: string) => {
    if (!page) return

    const updatedComments = comments.map((c) =>
      c.id === commentId
        ? { ...c, content: editContent, updatedAt: Date.now() }
        : c
    )

    updateNote(pageId, { comments: updatedComments })
    setEditingCommentId(null)
    setEditContent('')
  }

  const handleCancelEdit = () => {
    setEditingCommentId(null)
    setEditContent('')
  }

  const handleNavigateToComment = (comment: Comment) => {
    if (!editor) return

    // Scroll to the comment mark in the editor
    const { state } = editor
    const { doc } = state

    // Find the position of the comment mark
    let markPos: number | null = null
    doc.descendants((node, pos) => {
      if (node.isText && node.marks && markPos === null) {
        node.marks.forEach((mark) => {
          if (mark.type.name === 'commentMark' && mark.attrs.commentId === comment.id) {
            markPos = pos
          }
        })
      }
    })

    if (markPos !== null) {
      // Set selection to the comment mark
      editor.commands.setTextSelection({
        from: markPos,
        to: markPos + comment.quotedText.length,
      })

      // Scroll into view
      editor.commands.scrollIntoView()
    }
  }

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60)

    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } else if (diffInHours < 168) {
      return date.toLocaleDateString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
    }
  }

  return (
    <motion.div
      initial={{ x: 400 }}
      animate={{ x: 0 }}
      exit={{ x: 400 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed right-0 top-0 h-full w-96 bg-surface border-l border-border shadow-xl z-40 flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-accent" />
          <h2 className="text-lg font-semibold text-text-primary">
            {t('editor.comments')}
          </h2>
          {activeComments.length > 0 && (
            <span className="px-2 py-0.5 text-xs font-medium bg-accent text-white rounded-full">
              {activeComments.length}
            </span>
          )}
        </div>
        <button
          onClick={() => setCommentsPanelOpen(false)}
          className="p-1 rounded hover:bg-border transition-colors"
        >
          <X className="w-5 h-5 text-text-secondary" />
        </button>
      </div>

      {/* Comments List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeComments.length === 0 && resolvedComments.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <MessageSquare className="w-12 h-12 text-text-secondary/30 mb-3" />
            <p className="text-text-secondary">{t('editor.noComments')}</p>
            <p className="text-sm text-text-secondary/70 mt-1">
              {t('editor.selectTextToComment')}
            </p>
          </div>
        )}

        {/* Active Comments */}
        {activeComments.map((comment) => (
          <CommentCard
            key={comment.id}
            comment={comment}
            isEditing={editingCommentId === comment.id}
            editContent={editContent}
            onEditContentChange={setEditContent}
            onEdit={() => handleEditComment(comment)}
            onSaveEdit={() => handleSaveEdit(comment.id)}
            onCancelEdit={handleCancelEdit}
            onResolve={() => handleResolveComment(comment.id)}
            onDelete={() => handleDeleteComment(comment.id)}
            onNavigate={() => handleNavigateToComment(comment)}
            formatTimestamp={formatTimestamp}
          />
        ))}

        {/* Resolved Comments Toggle */}
        {resolvedComments.length > 0 && (
          <>
            <button
              onClick={() => setShowResolved(!showResolved)}
              className="flex items-center gap-2 w-full p-2 rounded hover:bg-border/50 transition-colors text-text-secondary"
            >
              {showResolved ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
              <span className="text-sm font-medium">
                {t('editor.resolvedComments')} ({resolvedComments.length})
              </span>
            </button>

            <AnimatePresence>
              {showResolved &&
                resolvedComments.map((comment) => (
                  <motion.div
                    key={comment.id}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <CommentCard
                      comment={comment}
                      isEditing={editingCommentId === comment.id}
                      editContent={editContent}
                      onEditContentChange={setEditContent}
                      onEdit={() => handleEditComment(comment)}
                      onSaveEdit={() => handleSaveEdit(comment.id)}
                      onCancelEdit={handleCancelEdit}
                      onResolve={() => handleResolveComment(comment.id)}
                      onDelete={() => handleDeleteComment(comment.id)}
                      onNavigate={() => handleNavigateToComment(comment)}
                      formatTimestamp={formatTimestamp}
                      resolved
                    />
                  </motion.div>
                ))}
            </AnimatePresence>
          </>
        )}
      </div>
    </motion.div>
  )
}

interface CommentCardProps {
  comment: Comment
  isEditing: boolean
  editContent: string
  onEditContentChange: (content: string) => void
  onEdit: () => void
  onSaveEdit: () => void
  onCancelEdit: () => void
  onResolve: () => void
  onDelete: () => void
  onNavigate: () => void
  formatTimestamp: (timestamp: number) => string
  resolved?: boolean
}

function CommentCard({
  comment,
  isEditing,
  editContent,
  onEditContentChange,
  onEdit,
  onSaveEdit,
  onCancelEdit,
  onResolve,
  onDelete,
  onNavigate,
  formatTimestamp,
  resolved = false,
}: CommentCardProps) {
  const { t } = useTranslation()

  return (
    <div
      className={cn(
        'p-3 rounded-lg border transition-colors cursor-pointer',
        resolved
          ? 'bg-surface/50 border-border/50 opacity-70'
          : 'bg-background border-border hover:border-accent/50'
      )}
      onClick={onNavigate}
    >
      {/* Quoted Text */}
      <div className="mb-2 p-2 bg-yellow-50 dark:bg-yellow-900/20 border-l-2 border-yellow-400 rounded text-sm">
        <p className="text-text-secondary italic line-clamp-2">
          "{comment.quotedText}"
        </p>
      </div>

      {/* Comment Content */}
      {isEditing ? (
        <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
          <textarea
            value={editContent}
            onChange={(e) => onEditContentChange(e.target.value)}
            className="w-full p-2 text-sm bg-surface border border-border rounded resize-none focus:outline-none focus:ring-2 focus:ring-accent"
            rows={3}
            autoFocus
          />
          <div className="flex gap-2">
            <button
              onClick={onSaveEdit}
              className="px-3 py-1 text-sm bg-accent text-white rounded hover:bg-accent-hover transition-colors"
            >
              {t('common.save')}
            </button>
            <button
              onClick={onCancelEdit}
              className="px-3 py-1 text-sm bg-border text-text-secondary rounded hover:bg-border-hover transition-colors"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      ) : (
        <div className="text-sm text-text-primary whitespace-pre-wrap">
          {comment.content}
        </div>
      )}

      {/* Timestamp and Actions */}
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-border/50">
        <span className="text-xs text-text-secondary">
          {formatTimestamp(comment.createdAt)}
          {comment.updatedAt && comment.updatedAt !== comment.createdAt && (
            <span className="ml-1">({t('editor.edited')})</span>
          )}
        </span>

        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {!isEditing && (
            <>
              <button
                onClick={onEdit}
                className="p-1 rounded hover:bg-border transition-colors"
                title={t('common.edit')}
              >
                <Edit3 className="w-3.5 h-3.5 text-text-secondary" />
              </button>
              <button
                onClick={onResolve}
                className={cn(
                  'p-1 rounded transition-colors',
                  resolved
                    ? 'text-text-secondary hover:bg-border'
                    : 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'
                )}
                title={resolved ? t('editor.unresolve') : t('editor.resolve')}
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onDelete}
                className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                title={t('common.delete')}
              >
                <Trash2 className="w-3.5 h-3.5 text-red-600" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
