import { Table } from '@tiptap/extension-table'
import { TableRow } from '@tiptap/extension-table-row'
import { TableHeader } from '@tiptap/extension-table-header'
import { TableCell } from '@tiptap/extension-table-cell'
import { ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { NodeViewContent, NodeViewWrapper } from '@tiptap/react'
import { useState } from 'react'
import {
  MoreVertical,
  MoreHorizontal,
  Trash,
  Download,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/Button'

function TableBlockComponent({
  node,
  editor,
  getPos,
  updateAttributes,
}: NodeViewProps) {
  const [_selectedColumn, _setSelectedColumn] = useState<number | null>(null)
  const [_selectedRow, _setSelectedRow] = useState<number | null>(null)

  const hasHeader = node.attrs.hasHeader as boolean
  const zebraStriping = node.attrs.zebraStriping as boolean

  const toggleHeader = () => {
    updateAttributes({ hasHeader: !hasHeader })
  }

  const toggleZebraStriping = () => {
    updateAttributes({ zebraStriping: !zebraStriping })
  }

  const addColumnBefore = () => {
    editor.chain().focus().addColumnBefore().run()
  }

  const addColumnAfter = () => {
    editor.chain().focus().addColumnAfter().run()
  }

  const deleteColumn = () => {
    editor.chain().focus().deleteColumn().run()
  }

  const addRowBefore = () => {
    editor.chain().focus().addRowBefore().run()
  }

  const addRowAfter = () => {
    editor.chain().focus().addRowAfter().run()
  }

  const deleteRow = () => {
    editor.chain().focus().deleteRow().run()
  }

  const deleteTable = () => {
    editor.chain().focus().deleteTable().run()
  }

  const exportToCSV = () => {
    // Get the table DOM element
    const pos = getPos()
    if (typeof pos !== 'number') return

    const tableNode = editor.view.nodeDOM(pos) as HTMLElement | null
    if (!tableNode) return

    const rows = tableNode.querySelectorAll('tr')
    const csvContent: string[] = []

    rows.forEach((row: Element) => {
      const cells = row.querySelectorAll('th, td')
      const rowData: string[] = []
      cells.forEach((cell: Element) => {
        const text = cell.textContent || ''
        // Escape quotes and wrap in quotes if contains comma or quote
        const escaped = text.includes(',') || text.includes('"')
          ? `"${text.replace(/"/g, '""')}"`
          : text
        rowData.push(escaped)
      })
      csvContent.push(rowData.join(','))
    })

    const csv = csvContent.join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'table.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <NodeViewWrapper className="table-block-wrapper my-4">
      <div className="relative overflow-x-auto rounded-lg border border-border">
        {/* Table Controls */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-surface border-b border-border">
          <div className="flex items-center gap-2">
            {/* Row Operations */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 px-2">
                  <MoreVertical className="w-4 h-4" />
                  <span className="ml-1 text-xs">Row</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={addRowBefore}>
                  <ArrowUp className="w-4 h-4 mr-2" />
                  Add row above
                </DropdownMenuItem>
                <DropdownMenuItem onClick={addRowAfter}>
                  <ArrowDown className="w-4 h-4 mr-2" />
                  Add row below
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={deleteRow} className="text-red-500">
                  <Trash className="w-4 h-4 mr-2" />
                  Delete row
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Column Operations */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 px-2">
                  <MoreHorizontal className="w-4 h-4" />
                  <span className="ml-1 text-xs">Column</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={addColumnBefore}>
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Add column left
                </DropdownMenuItem>
                <DropdownMenuItem onClick={addColumnAfter}>
                  <ChevronRight className="w-4 h-4 mr-2" />
                  Add column right
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={deleteColumn} className="text-red-500">
                  <Trash className="w-4 h-4 mr-2" />
                  Delete column
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Table Options */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 px-2">
                  <MoreHorizontal className="w-4 h-4" />
                  <span className="ml-1 text-xs">Table</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={toggleHeader}>
                  {hasHeader ? '✓' : ' '} Header row
                </DropdownMenuItem>
                <DropdownMenuItem onClick={toggleZebraStriping}>
                  {zebraStriping ? '✓' : ' '} Zebra striping
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={exportToCSV}>
                  <Download className="w-4 h-4 mr-2" />
                  Export to CSV
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={deleteTable} className="text-red-500">
                  <Trash className="w-4 h-4 mr-2" />
                  Delete table
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Table Content */}
        <div
          className={`
            table-content
            ${zebraStriping ? 'zebra-striping' : ''}
          `}
        >
          <NodeViewContent />
        </div>
      </div>
    </NodeViewWrapper>
  )
}

// Enhanced Table extension with custom attributes
export const EnhancedTable = Table.extend({
  addAttributes() {
    return {
      hasHeader: {
        default: true,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-has-header') === 'true',
        renderHTML: (attributes: Record<string, any>) => {
          return {
            'data-has-header': attributes.hasHeader,
          }
        },
      },
      zebraStriping: {
        default: true,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-zebra-striping') === 'true',
        renderHTML: (attributes: Record<string, any>) => {
          return {
            'data-zebra-striping': attributes.zebraStriping,
          }
        },
      },
    }
  },

  addNodeView() {
    return ReactNodeViewRenderer(TableBlockComponent)
  },
}).configure({
  resizable: false,
  allowTableNodeSelection: true,
})

// Enhanced TableRow with keyboard shortcuts
export const EnhancedTableRow = TableRow.extend({
  addKeyboardShortcuts() {
    return {
      // Enter creates new row below
      Enter: () => {
        if (this.editor.isActive('table')) {
          return this.editor.chain().focus().addRowAfter().run()
        }
        return false
      },
    }
  },
})

// Enhanced TableCell with keyboard shortcuts and limits
export const EnhancedTableCell = TableCell.extend({
  addKeyboardShortcuts() {
    return {
      // Tab navigates to next cell
      Tab: () => {
        if (this.editor.isActive('table')) {
          return this.editor.commands.goToNextCell()
        }
        return false
      },
      // Shift+Tab navigates to previous cell
      'Shift-Tab': () => {
        if (this.editor.isActive('table')) {
          return this.editor.commands.goToPreviousCell()
        }
        return false
      },
    }
  },
})

// Enhanced TableHeader
export const EnhancedTableHeader = TableHeader.extend({
  addKeyboardShortcuts() {
    return {
      // Tab navigates to next cell
      Tab: () => {
        if (this.editor.isActive('table')) {
          return this.editor.commands.goToNextCell()
        }
        return false
      },
      // Shift+Tab navigates to previous cell
      'Shift-Tab': () => {
        if (this.editor.isActive('table')) {
          return this.editor.commands.goToPreviousCell()
        }
        return false
      },
    }
  },
})
