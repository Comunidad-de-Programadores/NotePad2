import { Mark, mergeAttributes } from '@tiptap/core'

export interface CommentMarkOptions {
  HTMLAttributes: Record<string, any>
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    commentMark: {
      /**
       * Set a comment mark with the given comment ID
       */
      setCommentMark: (commentId: string) => ReturnType
      /**
       * Toggle a comment mark
       */
      toggleCommentMark: (commentId: string) => ReturnType
      /**
       * Unset a comment mark
       */
      unsetCommentMark: (commentId?: string) => ReturnType
    }
  }
}

/**
 * CommentMark Extension
 * Adds support for highlighting text with comments
 * HU-047: Comentarios y Anotaciones
 */
export const CommentMark = Mark.create<CommentMarkOptions>({
  name: 'commentMark',

  addOptions() {
    return {
      HTMLAttributes: {},
    }
  },

  addAttributes() {
    return {
      commentId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-comment-id'),
        renderHTML: (attributes) => {
          if (!attributes.commentId) {
            return {}
          }

          return {
            'data-comment-id': attributes.commentId,
          }
        },
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-comment-id]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: 'comment-mark',
      }),
      0,
    ]
  },

  addCommands() {
    return {
      setCommentMark:
        (commentId: string) =>
        ({ commands }) => {
          return commands.setMark(this.name, { commentId })
        },
      toggleCommentMark:
        (commentId: string) =>
        ({ commands }) => {
          return commands.toggleMark(this.name, { commentId })
        },
      unsetCommentMark:
        (commentId?: string) =>
        ({ commands, state }) => {
          // If a specific comment ID is provided, only remove that mark
          if (commentId) {
            const { selection } = state
            const { from, to } = selection

            // Find and remove the specific comment mark
            return commands.command(({ tr }) => {
              tr.doc.nodesBetween(from, to, (node, pos) => {
                if (node.isText && node.marks) {
                  node.marks.forEach((mark) => {
                    if (mark.type.name === this.name && mark.attrs.commentId === commentId) {
                      const markFrom = pos
                      const markTo = pos + node.nodeSize
                      tr.removeMark(markFrom, markTo, mark.type)
                    }
                  })
                }
              })
              return true
            })
          }

          // Otherwise, remove all comment marks
          return commands.unsetMark(this.name)
        },
    }
  },
})
