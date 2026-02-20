import { Table } from '@tiptap/extension-table'
import { TableRow } from '@tiptap/extension-table-row'
import { TableHeader } from '@tiptap/extension-table-header'
import { TableCell } from '@tiptap/extension-table-cell'
import { ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { NodeViewContent, NodeViewWrapper } from '@tiptap/react'
import { useState, useRef, useCallback } from 'react'
import {
  Plus,
  Trash2,
  Download,
  Rows3,
  Columns3,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  TableProperties,
  AlignLeft,
  Check,
  GripVertical,
} from 'lucide-react'

// ─── Types ───────────────────────────────────────────────────────────────────
interface HoveredRow {
  idx: number
  centerY: number   // relative to tableContainerRef top
  height: number
  isHeader: boolean
}

interface HoveredCol {
  idx: number
  left: number      // relative to tableContainerRef left
  width: number
}

interface InsertLine {
  pos: number       // px position (y for row, x for col)
  idx: number       // row/col index to insert after
}

// ─── Tooltip ─────────────────────────────────────────────────────────────────
function Tip({ children, label, side = 'top' }: { children: React.ReactNode; label: string; side?: 'top' | 'left' | 'right' | 'bottom' }) {
  const [show, setShow] = useState(false)

  const posStyle: React.CSSProperties =
    side === 'top'
      ? { bottom: 'calc(100% + 6px)', left: '50%', transform: 'translateX(-50%)' }
      : side === 'left'
      ? { right: 'calc(100% + 6px)', top: '50%', transform: 'translateY(-50%)' }
      : side === 'right'
      ? { left: 'calc(100% + 6px)', top: '50%', transform: 'translateY(-50%)' }
      : { top: 'calc(100% + 6px)', left: '50%', transform: 'translateX(-50%)' }

  return (
    <div className="relative inline-flex" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      {show && (
        <div
          className="absolute px-2 py-1 text-xs font-medium rounded-lg whitespace-nowrap pointer-events-none z-[9999]"
          style={{ ...posStyle, backgroundColor: 'var(--color-text-primary)', color: 'var(--color-background)', boxShadow: '0 2px 12px rgba(0,0,0,0.22)' }}
        >
          {label}
        </div>
      )}
    </div>
  )
}

// ─── Mini action button ───────────────────────────────────────────────────────
function MiniBtn({
  onClick, label, children, destructive = false, accent = false,
}: {
  onClick: () => void; label: string; children: React.ReactNode; destructive?: boolean; accent?: boolean
}) {
  return (
    <Tip label={label} side="right">
      <button
        onMouseDown={(e) => { e.preventDefault(); onClick() }}
        className="flex items-center justify-center rounded-lg transition-all duration-100 focus:outline-none"
        style={{ width: 22, height: 22, backgroundColor: 'transparent', color: accent ? 'var(--color-accent)' : 'var(--color-text-secondary)', border: 'none', cursor: 'pointer', padding: 0 }}
        onMouseOver={(e) => {
          const el = e.currentTarget as HTMLButtonElement
          el.style.backgroundColor = destructive ? 'rgba(239,68,68,0.15)' : accent ? 'color-mix(in srgb, var(--color-accent) 15%, transparent)' : 'var(--color-surface)'
          el.style.color = destructive ? 'rgb(239,68,68)' : accent ? 'var(--color-accent)' : 'var(--color-text-primary)'
        }}
        onMouseOut={(e) => {
          const el = e.currentTarget as HTMLButtonElement
          el.style.backgroundColor = 'transparent'
          el.style.color = accent ? 'var(--color-accent)' : 'var(--color-text-secondary)'
        }}
      >
        {children}
      </button>
    </Tip>
  )
}

// ─── Row controls panel (left side) ──────────────────────────────────────────
function RowControls({
  row,
  hasHeader,
  onAddAbove,
  onAddBelow,
  onDelete,
}: {
  row: HoveredRow
  hasHeader: boolean
  onAddAbove: () => void
  onAddBelow: () => void
  onDelete: () => void
}) {
  const rowNum = hasHeader ? row.idx : row.idx + 1
  const panelH = 108

  return (
    <div
      style={{
        position: 'absolute',
        right: 4,
        top: row.centerY,
        transform: 'translateY(-50%)',
        zIndex: 40,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 2,
        padding: '4px 3px',
        borderRadius: 10,
        backgroundColor: 'var(--color-background)',
        border: '1px solid var(--color-border)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
        minHeight: panelH,
        justifyContent: 'space-between',
      }}
    >
      {/* Insert above */}
      <MiniBtn onClick={onAddAbove} label="Insertar fila arriba" accent>
        <ChevronUp style={{ width: 12, height: 12 }} />
      </MiniBtn>

      {/* Row number badge + grip */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
        <GripVertical style={{ width: 10, height: 10, opacity: 0.3, color: 'var(--color-text-secondary)' }} />
        <span style={{ fontSize: 9, fontWeight: 700, lineHeight: 1, opacity: 0.45, color: 'var(--color-text-primary)', fontFamily: 'monospace' }}>
          {rowNum}
        </span>
      </div>

      {/* Delete */}
      <MiniBtn onClick={onDelete} label="Eliminar esta fila" destructive>
        <Trash2 style={{ width: 11, height: 11 }} />
      </MiniBtn>

      {/* Insert below */}
      <MiniBtn onClick={onAddBelow} label="Insertar fila abajo" accent>
        <ChevronDown style={{ width: 12, height: 12 }} />
      </MiniBtn>
    </div>
  )
}

// ─── Column controls overlay (inside table) ───────────────────────────────────
function ColControls({
  col,
  onAddLeft,
  onAddRight,
  onDelete,
}: {
  col: HoveredCol
  onAddLeft: () => void
  onAddRight: () => void
  onDelete: () => void
}) {
  const colLetter = String.fromCharCode(65 + (col.idx % 26))

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: col.left,
        width: col.width,
        zIndex: 35,
        pointerEvents: 'none',
      }}
    >
      {/* Column highlight */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'color-mix(in srgb, var(--color-accent) 7%, transparent)',
          borderLeft: '2px solid color-mix(in srgb, var(--color-accent) 40%, transparent)',
          borderRight: '2px solid color-mix(in srgb, var(--color-accent) 40%, transparent)',
          pointerEvents: 'none',
        }}
      />

      {/* Action pill — centered at top of column */}
      <div
        style={{
          position: 'absolute',
          top: 5,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          padding: '3px 5px',
          borderRadius: 9,
          backgroundColor: 'var(--color-background)',
          border: '1px solid var(--color-border)',
          boxShadow: '0 4px 16px rgba(0,0,0,0.14)',
          pointerEvents: 'all',
          whiteSpace: 'nowrap',
        }}
      >
        <Tip label="Insertar columna a la izquierda" side="top">
          <button
            onMouseDown={(e) => { e.preventDefault(); onAddLeft() }}
            className="flex items-center justify-center rounded-md transition-all"
            style={{ width: 20, height: 20, border: 'none', backgroundColor: 'transparent', cursor: 'pointer', color: 'var(--color-accent)' }}
            onMouseOver={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--color-surface)' }}
            onMouseOut={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent' }}
          >
            <ChevronLeft style={{ width: 11, height: 11 }} />
          </button>
        </Tip>

        {/* Column letter + delete */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2, padding: '0 2px' }}>
          <span style={{ fontSize: 9, fontWeight: 700, fontFamily: 'monospace', opacity: 0.5, color: 'var(--color-text-primary)' }}>
            {colLetter}
          </span>
        </div>

        <Tip label="Eliminar esta columna" side="top">
          <button
            onMouseDown={(e) => { e.preventDefault(); onDelete() }}
            className="flex items-center justify-center rounded-md transition-all"
            style={{ width: 20, height: 20, border: 'none', backgroundColor: 'transparent', cursor: 'pointer', color: 'var(--color-text-secondary)' }}
            onMouseOver={(e) => {
              ;(e.currentTarget as HTMLButtonElement).style.backgroundColor = 'rgba(239,68,68,0.15)'
              ;(e.currentTarget as HTMLButtonElement).style.color = 'rgb(239,68,68)'
            }}
            onMouseOut={(e) => {
              ;(e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent'
              ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--color-text-secondary)'
            }}
          >
            <Trash2 style={{ width: 10, height: 10 }} />
          </button>
        </Tip>

        <Tip label="Insertar columna a la derecha" side="top">
          <button
            onMouseDown={(e) => { e.preventDefault(); onAddRight() }}
            className="flex items-center justify-center rounded-md transition-all"
            style={{ width: 20, height: 20, border: 'none', backgroundColor: 'transparent', cursor: 'pointer', color: 'var(--color-accent)' }}
            onMouseOver={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--color-surface)' }}
            onMouseOut={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent' }}
          >
            <ChevronRight style={{ width: 11, height: 11 }} />
          </button>
        </Tip>
      </div>
    </div>
  )
}

// ─── Insert indicator line ────────────────────────────────────────────────────
function InsertLine({
  direction, pos, onClick,
}: {
  direction: 'row' | 'col'; pos: number; onClick: () => void
}) {
  const isRow = direction === 'row'
  return (
    <div
      style={{
        position: 'absolute',
        ...(isRow ? { left: 0, right: 0, top: pos - 1, height: 2 } : { top: 0, bottom: 0, left: pos - 1, width: 2 }),
        zIndex: 30,
        pointerEvents: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div style={{ ...(isRow ? { width: '100%', height: '100%' } : { height: '100%', width: '100%' }), backgroundColor: 'var(--color-accent)', borderRadius: 1 }} />
      <button
        onMouseDown={(e) => { e.preventDefault(); onClick() }}
        style={{
          position: 'absolute',
          ...(isRow
            ? { left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }
            : { top: '40%', left: '50%', transform: 'translate(-50%,-50%)' }),
          width: 18, height: 18,
          borderRadius: '50%',
          backgroundColor: 'var(--color-accent)',
          border: '2px solid var(--color-background)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          pointerEvents: 'all',
          boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
        }}
      >
        <Plus style={{ width: 9, height: 9, color: '#fff' }} />
      </button>
    </div>
  )
}

// ─── Edge add button ──────────────────────────────────────────────────────────
function EdgeBtn({ direction, onClick, label }: { direction: 'row' | 'col'; onClick: () => void; label: string }) {
  const [hov, setHov] = useState(false)
  const isRow = direction === 'row'
  return (
    <Tip label={label} side={isRow ? 'right' : 'bottom'}>
      <button
        onMouseDown={(e) => { e.preventDefault(); onClick() }}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{
          ...(isRow
            ? { width: '100%', height: 26, marginTop: 4, flexDirection: 'row', gap: 6, fontSize: 12 }
            : { width: 26, flexDirection: 'column', gap: 2, fontSize: 9 }),
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 8,
          border: `1.5px dashed ${hov ? 'var(--color-accent)' : 'var(--color-border)'}`,
          backgroundColor: hov ? 'color-mix(in srgb, var(--color-accent) 8%, var(--color-surface))' : 'transparent',
          color: hov ? 'var(--color-accent)' : 'var(--color-text-secondary)',
          cursor: 'pointer',
          transition: 'all 0.15s',
          fontWeight: 500,
        }}
      >
        <Plus style={{ width: 12, height: 12, flexShrink: 0 }} />
        {isRow && <span>Agregar fila</span>}
        {!isRow && (
          <span style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', opacity: hov ? 0.9 : 0, transition: 'opacity 0.15s' }}>Col</span>
        )}
      </button>
    </Tip>
  )
}

// ─── Toolbar button ───────────────────────────────────────────────────────────
function TBtn({ onClick, label, children, destructive = false, active = false }: {
  onClick: () => void; label: string; children: React.ReactNode; destructive?: boolean; active?: boolean
}) {
  return (
    <Tip label={label}>
      <button
        onMouseDown={(e) => { e.preventDefault(); onClick() }}
        className="flex items-center justify-center w-7 h-7 rounded-lg focus:outline-none"
        style={active ? { backgroundColor: 'color-mix(in srgb, var(--color-accent) 14%, transparent)', color: 'var(--color-accent)' } : { color: 'var(--color-text-secondary)', backgroundColor: 'transparent' }}
        onMouseOver={(e) => {
          const el = e.currentTarget as HTMLButtonElement
          el.style.backgroundColor = destructive ? 'rgba(239,68,68,0.12)' : active ? 'color-mix(in srgb, var(--color-accent) 22%, transparent)' : 'var(--color-surface)'
          el.style.color = destructive ? 'rgb(239,68,68)' : active ? 'var(--color-accent)' : 'var(--color-text-primary)'
        }}
        onMouseOut={(e) => {
          const el = e.currentTarget as HTMLButtonElement
          el.style.backgroundColor = active ? 'color-mix(in srgb, var(--color-accent) 14%, transparent)' : 'transparent'
          el.style.color = active ? 'var(--color-accent)' : destructive ? 'var(--color-text-secondary)' : 'var(--color-text-secondary)'
        }}
      >{children}</button>
    </Tip>
  )
}
function TSep() {
  return <div className="w-px h-4 rounded-full mx-0.5 flex-shrink-0" style={{ backgroundColor: 'var(--color-border)' }} />
}
function TLabel({ children }: { children: React.ReactNode }) {
  return <span className="text-[9px] font-black uppercase tracking-widest px-1 select-none" style={{ color: 'var(--color-text-secondary)', opacity: 0.45 }}>{children}</span>
}

// ─── Main component ───────────────────────────────────────────────────────────
function TableBlockComponent({ node, editor, getPos, updateAttributes }: NodeViewProps) {
  const [toolbarHov, setToolbarHov] = useState(false)
  const [showTitle, setShowTitle] = useState(!!node.attrs.tableTitle)
  const [titleValue, setTitleValue] = useState(node.attrs.tableTitle || '')
  const [editingTitle, setEditingTitle] = useState(false)

  // Context controls state
  const [hoveredRow, setHoveredRow] = useState<HoveredRow | null>(null)
  const [hoveredCol, setHoveredCol] = useState<HoveredCol | null>(null)
  const [rowInsert, setRowInsert] = useState<InsertLine | null>(null)
  const [colInsert, setColInsert] = useState<InsertLine | null>(null)

  const tableAreaRef = useRef<HTMLDivElement>(null)   // outer flex wrapper (table + right btn)
  const tableContainerRef = useRef<HTMLDivElement>(null)
  const rowControlsAreaRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const lastMouse = useRef({ x: 0, y: 0 })

  const hasHeader = node.attrs.hasHeader as boolean
  const zebraStriping = node.attrs.zebraStriping as boolean

  // ── Title ──────────────────────────────────────────────────────────────────
  const saveTitle = useCallback(() => {
    updateAttributes({ tableTitle: titleValue || null })
    setEditingTitle(false)
    if (!titleValue) setShowTitle(false)
  }, [titleValue, updateAttributes])

  const toggleTitle = () => {
    if (showTitle) {
      updateAttributes({ tableTitle: null }); setShowTitle(false); setTitleValue('')
    } else {
      setShowTitle(true); setEditingTitle(true)
      setTimeout(() => titleRef.current?.focus(), 30)
    }
  }

  // ── Navigate to a cell and run a command ───────────────────────────────────
  const goToCell = useCallback((cell: Element, command: string) => {
    const rect = cell.getBoundingClientRect()
    const pos = editor.view.posAtCoords({ left: rect.left + 4, top: rect.top + 4 })
    if (pos?.pos !== undefined) {
      ;(editor.chain().setTextSelection(pos.pos) as any)[command]().run()
    }
  }, [editor])

  // ── Row commands ───────────────────────────────────────────────────────────
  const rowCmd = useCallback((rowIdx: number, cmd: string) => {
    const container = tableContainerRef.current
    if (!container) return
    const row = container.querySelectorAll('table tr')[rowIdx]
    if (!row) return
    const cell = row.querySelector('td, th')
    if (cell) goToCell(cell, cmd)
  }, [goToCell])

  // ── Col commands ───────────────────────────────────────────────────────────
  const colCmd = useCallback((colIdx: number, cmd: string) => {
    const container = tableContainerRef.current
    if (!container) return
    const firstRow = container.querySelector('table tr:first-child')
    if (!firstRow) return
    const cell = firstRow.querySelectorAll('td, th')[colIdx]
    if (cell) goToCell(cell, cmd)
  }, [goToCell])

  // ── Global toolbar commands ────────────────────────────────────────────────
  const run = (fn: () => boolean) => () => fn()
  const addRowAbove   = run(() => editor.chain().focus().addRowBefore().run())
  const addRowBelow   = run(() => editor.chain().focus().addRowAfter().run())
  const deleteRow     = run(() => editor.chain().focus().deleteRow().run())
  const addColLeft    = run(() => editor.chain().focus().addColumnBefore().run())
  const addColRight   = run(() => editor.chain().focus().addColumnAfter().run())
  const deleteCol     = run(() => editor.chain().focus().deleteColumn().run())
  const deleteTable   = run(() => editor.chain().focus().deleteTable().run())
  const addRowAtEnd   = () => editor.chain().focus().addRowAfter().run()
  const addColAtEnd   = () => editor.chain().focus().addColumnAfter().run()

  // ── Mouse tracking (fires on the outer area wrapper) ──────────────────────
  const handleAreaMouseMove = useCallback((e: React.MouseEvent) => {
    const dx = Math.abs(e.clientX - lastMouse.current.x)
    const dy = Math.abs(e.clientY - lastMouse.current.y)
    if (dx < 1 && dy < 1) return
    lastMouse.current = { x: e.clientX, y: e.clientY }

    const container = tableContainerRef.current
    if (!container) return
    const table = container.querySelector('table')
    if (!table) return

    const cRect = container.getBoundingClientRect()
    const mouseY = e.clientY
    const mouseX = e.clientX

    // ── Detect hovered row by Y only (works even in left-controls area) ──
    // eslint-disable-next-line prefer-const
    let newRow: HoveredRow | null = null as HoveredRow | null
    let newRowInsert: InsertLine | null = null

    const rows = table.querySelectorAll('tr')
    rows.forEach((row, idx) => {
      const r = row.getBoundingClientRect()
      const isHeader = row.querySelector('th') !== null

      if (mouseY >= r.top - 1 && mouseY <= r.bottom + 1) {
        const relTop = r.top - cRect.top + container.scrollTop
        newRow = {
          idx,
          centerY: relTop + r.height / 2,
          height: r.height,
          isHeader,
        }
      }

      // Between-row insert line (near bottom of each body row)
      if (!isHeader) {
        const relBottom = r.bottom - cRect.top + container.scrollTop
        if (Math.abs(mouseY - r.bottom) < 10 && relBottom > 5 && relBottom < cRect.height - 5) {
          newRowInsert = { pos: relBottom, idx }
        }
      }
    })

    setHoveredRow(newRow)
    setRowInsert(newRow ? newRowInsert : null)

    // ── Detect hovered column (only when mouse X is over the table) ──────
    let newCol: HoveredCol | null = null
    let newColInsert: InsertLine | null = null

    if (mouseX >= cRect.left && mouseX <= cRect.right && newRow?.isHeader) {
      const firstRow = table.querySelector('tr')
      if (firstRow) {
        firstRow.querySelectorAll('th, td').forEach((cell, idx) => {
          const r = cell.getBoundingClientRect()
          if (mouseX >= r.left && mouseX <= r.right) {
            newCol = {
              idx,
              left: r.left - cRect.left + container.scrollLeft,
              width: r.width,
            }
          }
          // Between-column insert (near right border, skip last cell)
          const relRight = r.right - cRect.left + container.scrollLeft
          if (idx < firstRow.querySelectorAll('th, td').length - 1 && Math.abs(mouseX - r.right) < 10) {
            newColInsert = { pos: relRight, idx }
          }
        })
      }
    }

    setHoveredCol(newCol)
    setColInsert(newRow?.isHeader ? newColInsert : null)
  }, [])

  const clearControls = useCallback(() => {
    setHoveredRow(null)
    setHoveredCol(null)
    setRowInsert(null)
    setColInsert(null)
  }, [])

  // ── CSV export ─────────────────────────────────────────────────────────────
  const exportCSV = () => {
    const pos = getPos()
    if (typeof pos !== 'number') return
    const tableNode = editor.view.nodeDOM(pos) as HTMLElement | null
    if (!tableNode) return
    const csvRows: string[] = []
    tableNode.querySelectorAll('tr').forEach((row) => {
      const rowData: string[] = []
      row.querySelectorAll('th, td').forEach((cell) => {
        const text = (cell.textContent || '').trim()
        rowData.push(text.includes(',') || text.includes('"') ? `"${text.replace(/"/g, '""')}"` : text)
      })
      csvRows.push(rowData.join(','))
    })
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = (node.attrs.tableTitle || 'tabla') + '.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <NodeViewWrapper>
      <div
        className="table-block-wrapper-pro my-5"
        onMouseEnter={() => setToolbarHov(true)}
        onMouseLeave={() => { setToolbarHov(false); clearControls() }}
      >
        {/* ── Toolbar ────────────────────────────────────────────────────── */}
        <div
          className="table-toolbar-pro flex items-center gap-0.5 px-2 py-1.5 mb-2 rounded-xl flex-wrap"
          style={{
            border: '1px solid var(--color-border)',
            backgroundColor: 'var(--color-background)',
            boxShadow: toolbarHov ? '0 4px 20px rgba(0,0,0,0.09)' : '0 1px 4px rgba(0,0,0,0.04)',
            opacity: toolbarHov ? 1 : 0.5,
            transition: 'opacity 0.2s, box-shadow 0.2s',
          }}
        >
          <div className="flex items-center gap-1.5 pr-2 mr-0.5" style={{ borderRight: '1px solid var(--color-border)' }}>
            <TableProperties className="w-3.5 h-3.5" style={{ color: 'var(--color-accent)' }} />
            <span className="text-xs font-semibold" style={{ color: 'var(--color-text-primary)' }}>Tabla</span>
          </div>

          <TLabel>Fila</TLabel>
          <TBtn onClick={addRowAbove} label="Insertar fila arriba (selección actual)"><ChevronUp className="w-3.5 h-3.5" /></TBtn>
          <TBtn onClick={addRowBelow} label="Insertar fila abajo (selección actual)"><ChevronDown className="w-3.5 h-3.5" /></TBtn>
          <TBtn onClick={deleteRow} label="Eliminar fila seleccionada" destructive>
            <span className="flex gap-0.5 items-center"><Rows3 className="w-3 h-3" /><span style={{ fontSize: 9, fontWeight: 900 }}>×</span></span>
          </TBtn>

          <TSep />

          <TLabel>Columna</TLabel>
          <TBtn onClick={addColLeft} label="Insertar columna a la izquierda"><ChevronLeft className="w-3.5 h-3.5" /></TBtn>
          <TBtn onClick={addColRight} label="Insertar columna a la derecha"><ChevronRight className="w-3.5 h-3.5" /></TBtn>
          <TBtn onClick={deleteCol} label="Eliminar columna seleccionada" destructive>
            <span className="flex gap-0.5 items-center"><Columns3 className="w-3 h-3" /><span style={{ fontSize: 9, fontWeight: 900 }}>×</span></span>
          </TBtn>

          <TSep />

          <TLabel>Estilo</TLabel>
          <TBtn onClick={() => updateAttributes({ hasHeader: !hasHeader })} label={hasHeader ? 'Quitar encabezado' : 'Añadir encabezado'} active={hasHeader}>
            <AlignLeft className="w-3.5 h-3.5" />
          </TBtn>
          <TBtn onClick={() => updateAttributes({ zebraStriping: !zebraStriping })} label={zebraStriping ? 'Quitar filas alternas' : 'Activar filas alternas'} active={zebraStriping}>
            <Rows3 className="w-3.5 h-3.5" />
          </TBtn>
          <TBtn onClick={toggleTitle} label={showTitle ? 'Quitar título' : 'Añadir título a la tabla'} active={showTitle}>
            <span className="text-[10px] font-black leading-none">T</span>
          </TBtn>

          <TSep />
          <TBtn onClick={exportCSV} label="Exportar como CSV"><Download className="w-3.5 h-3.5" /></TBtn>
          <TSep />
          <TBtn onClick={deleteTable} label="Eliminar tabla completa" destructive><Trash2 className="w-3.5 h-3.5" /></TBtn>
        </div>

        {/* ── Table title ────────────────────────────────────────────────── */}
        {showTitle && (
          <div className="mb-2 px-1">
            {editingTitle ? (
              <div className="flex items-center gap-2">
                <input
                  ref={titleRef}
                  type="text"
                  value={titleValue}
                  onChange={(e) => setTitleValue(e.target.value)}
                  onBlur={saveTitle}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') { setEditingTitle(false); setTitleValue(node.attrs.tableTitle || '') } }}
                  placeholder="Título de la tabla..."
                  className="flex-1 text-sm font-semibold px-3 py-1.5 rounded-xl bg-transparent focus:outline-none"
                  style={{ border: '1.5px solid var(--color-accent)', color: 'var(--color-text-primary)' }}
                />
                <button onMouseDown={(e) => { e.preventDefault(); saveTitle() }} className="p-1.5 rounded-lg" style={{ backgroundColor: 'var(--color-accent)', color: '#fff' }}>
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onMouseDown={(e) => { e.preventDefault(); setEditingTitle(true) }}
                className="text-sm font-semibold text-left w-full px-2 py-0.5 rounded-lg hover:opacity-70 transition-opacity"
                style={{ color: 'var(--color-text-primary)', background: 'none', border: 'none', cursor: 'text' }}
              >
                {titleValue || 'Título de la tabla'}
              </button>
            )}
          </div>
        )}

        {/* ── Table area: [left row controls] [table + col controls] [right edge btn] ── */}
        <div
          ref={tableAreaRef}
          style={{ display: 'flex', gap: 4, alignItems: 'stretch', position: 'relative' }}
          onMouseMove={handleAreaMouseMove}
          onMouseLeave={clearControls}
        >
          {/* Left panel: row controls */}
          <div ref={rowControlsAreaRef} style={{ width: 44, position: 'relative', flexShrink: 0 }}>
            {hoveredRow && !hoveredRow.isHeader && (
              <RowControls
                row={hoveredRow}
                hasHeader={hasHeader}
                onAddAbove={() => rowCmd(hoveredRow.idx, 'addRowBefore')}
                onAddBelow={() => rowCmd(hoveredRow.idx, 'addRowAfter')}
                onDelete={() => rowCmd(hoveredRow.idx, 'deleteRow')}
              />
            )}
          </div>

          {/* Table container */}
          <div
            ref={tableContainerRef}
            className={[
              'table-container-pro flex-1 overflow-x-auto rounded-xl',
              zebraStriping ? 'zebra-striping' : '',
              hasHeader ? 'has-header' : '',
            ].join(' ')}
            style={{ position: 'relative', border: '1px solid var(--color-border)', boxShadow: '0 1px 6px rgba(0,0,0,0.05)' }}
          >
            <NodeViewContent className="table-nodecontent-pro" as="div" />

            {/* Between-row insert line */}
            {rowInsert && (
              <InsertLine
                direction="row"
                pos={rowInsert.pos}
                onClick={() => rowCmd(rowInsert.idx, 'addRowAfter')}
              />
            )}

            {/* Between-column insert line */}
            {colInsert && (
              <InsertLine
                direction="col"
                pos={colInsert.pos}
                onClick={() => colCmd(colInsert.idx, 'addColumnAfter')}
              />
            )}

            {/* Column highlight + controls overlay */}
            {hoveredCol && (
              <ColControls
                col={hoveredCol}
                onAddLeft={() => colCmd(hoveredCol.idx, 'addColumnBefore')}
                onAddRight={() => colCmd(hoveredCol.idx, 'addColumnAfter')}
                onDelete={() => colCmd(hoveredCol.idx, 'deleteColumn')}
              />
            )}
          </div>

          {/* Right edge: add column */}
          <EdgeBtn direction="col" onClick={addColAtEnd} label="Agregar columna al final" />
        </div>

        {/* Bottom edge: add row */}
        <EdgeBtn direction="row" onClick={addRowAtEnd} label="Agregar fila al final" />
      </div>
    </NodeViewWrapper>
  )
}

// ─── TipTap extensions ───────────────────────────────────────────────────────
export const EnhancedTable = Table.extend({
  addAttributes() {
    return {
      hasHeader: {
        default: true,
        parseHTML: (el: HTMLElement) => el.getAttribute('data-has-header') !== 'false',
        renderHTML: (a: Record<string, any>) => ({ 'data-has-header': String(a.hasHeader) }),
      },
      zebraStriping: {
        default: true,
        parseHTML: (el: HTMLElement) => el.getAttribute('data-zebra') !== 'false',
        renderHTML: (a: Record<string, any>) => ({ 'data-zebra': String(a.zebraStriping) }),
      },
      tableTitle: {
        default: null,
        parseHTML: (el: HTMLElement) => el.getAttribute('data-table-title') || null,
        renderHTML: (a: Record<string, any>) => ({ 'data-table-title': a.tableTitle || '' }),
      },
    }
  },
  addNodeView() {
    return ReactNodeViewRenderer(TableBlockComponent)
  },
}).configure({ resizable: false, allowTableNodeSelection: true })

export const EnhancedTableRow = TableRow.extend({
  addKeyboardShortcuts() {
    return {
      Enter: () => this.editor.isActive('table') ? this.editor.chain().focus().addRowAfter().run() : false,
    }
  },
})

export const EnhancedTableCell = TableCell.extend({
  addKeyboardShortcuts() {
    return {
      Tab: () => this.editor.isActive('table') ? this.editor.commands.goToNextCell() : false,
      'Shift-Tab': () => this.editor.isActive('table') ? this.editor.commands.goToPreviousCell() : false,
    }
  },
})

export const EnhancedTableHeader = TableHeader.extend({
  addKeyboardShortcuts() {
    return {
      Tab: () => this.editor.isActive('table') ? this.editor.commands.goToNextCell() : false,
      'Shift-Tab': () => this.editor.isActive('table') ? this.editor.commands.goToPreviousCell() : false,
    }
  },
})
