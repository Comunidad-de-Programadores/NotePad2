import { useState, useRef, useCallback, useEffect } from 'react'
import { TaskList } from '@tiptap/extension-task-list'
import { ReactNodeViewRenderer, NodeViewWrapper, NodeViewContent } from '@tiptap/react'
import { ChevronDown, ChevronRight, Pencil, Palette } from 'lucide-react'
import { cn } from '@/lib/utils'

// ─── Inyección de estilos garantizados para los task items ───────────────────
// Se inyecta una sola vez en el <head>. Esto asegura que los estilos de
// alineación del checkbox ganen sobre cualquier CSS global de TipTap o Tailwind.
const TASK_ITEM_STYLE_ID = 'task-item-alignment-styles'
function injectTaskItemStyles() {
  if (document.getElementById(TASK_ITEM_STYLE_ID)) return
  const style = document.createElement('style')
  style.id = TASK_ITEM_STYLE_ID
  style.textContent = `
    /* ── TaskList: alineación checkbox ─────────────────────────── */
    .ProseMirror ul[data-type="taskList"] {
      list-style: none !important;
      padding: 0 !important;
      margin: 0 !important;
    }
    .ProseMirror [data-type="taskItem"] {
      display: flex !important;
      align-items: center !important;
      gap: 0.55rem !important;
      padding: 0.18rem 0 !important;
      list-style: none !important;
    }
    .ProseMirror [data-type="taskItem"] > label {
      display: flex !important;
      align-items: center !important;
      flex-shrink: 0 !important;
      line-height: 0 !important;
      cursor: pointer !important;
      user-select: none !important;
    }
    .ProseMirror [data-type="taskItem"] > label span {
      display: none !important;
    }
    .ProseMirror [data-type="taskItem"] > label input[type="checkbox"] {
      -webkit-appearance: none !important;
      appearance: none !important;
      display: block !important;
      width: 1.1rem !important;
      height: 1.1rem !important;
      min-width: 1.1rem !important;
      min-height: 1.1rem !important;
      border-radius: 50% !important;
      border: 2px solid var(--color-border-hover) !important;
      background: transparent !important;
      cursor: pointer !important;
      position: relative !important;
      flex-shrink: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
      transition: background 0.18s ease, border-color 0.18s ease !important;
    }
    .ProseMirror [data-type="taskItem"] > label input[type="checkbox"]:hover {
      border-color: var(--color-accent) !important;
    }
    .ProseMirror [data-type="taskItem"] > label input[type="checkbox"]:checked {
      background-color: var(--color-accent) !important;
      border-color: var(--color-accent) !important;
    }
    .ProseMirror [data-type="taskItem"] > label input[type="checkbox"]:checked::after {
      content: '' !important;
      position: absolute !important;
      left: 50% !important;
      top: 44% !important;
      width: 0.27rem !important;
      height: 0.5rem !important;
      border-right: 2px solid #fff !important;
      border-bottom: 2px solid #fff !important;
      transform: translate(-50%, -58%) rotate(45deg) !important;
    }
    .ProseMirror [data-type="taskItem"] > div {
      flex: 1 !important;
      min-width: 0 !important;
    }
    .ProseMirror [data-type="taskItem"] p {
      margin: 0 !important;
    }
    .ProseMirror [data-type="taskItem"][data-checked="true"] > div {
      text-decoration: line-through !important;
      opacity: 0.45 !important;
    }
    .ProseMirror [data-type="taskItem"][data-checked="false"] > div {
      text-decoration: none !important;
      opacity: 1 !important;
    }
  `
  document.head.appendChild(style)
}

// ─── Color themes ────────────────────────────────────────────────────────────
type ColorTheme = 'blue' | 'green' | 'orange' | 'purple' | 'rose' | 'amber'

const COLOR_THEMES: Record<ColorTheme, { label: string; hex: string; glow: string }> = {
  blue:   { label: 'Azul',    hex: '#3b82f6', glow: '#3b82f640' },
  green:  { label: 'Verde',   hex: '#22c55e', glow: '#22c55e40' },
  orange: { label: 'Naranja', hex: '#f97316', glow: '#f9731640' },
  purple: { label: 'Morado',  hex: '#a855f7', glow: '#a855f740' },
  rose:   { label: 'Rosa',    hex: '#f43f5e', glow: '#f43f5e40' },
  amber:  { label: 'Ámbar',   hex: '#f59e0b', glow: '#f59e0b40' },
}

// ─── Progress states ─────────────────────────────────────────────────────────
interface ProgressState {
  icon: string
  label: string
  color: string
}

function getProgressState(pct: number, total: number): ProgressState {
  if (total === 0) return { icon: '📋', label: 'Sin tareas',     color: '#9ca3af' }
  if (pct === 0)   return { icon: '🎯', label: 'Sin empezar',   color: '#6b7280' }
  if (pct <= 25)   return { icon: '⚡', label: 'Comenzando',    color: '#f59e0b' }
  if (pct <= 50)   return { icon: '⚡', label: 'En progreso',   color: '#f97316' }
  if (pct < 75)    return { icon: '🚀', label: 'Yendo bien',    color: '#3b82f6' }
  if (pct < 100)   return { icon: '🔥', label: '¡Casi listo!',  color: '#8b5cf6' }
  return             { icon: '🎉', label: '¡Completado!',       color: '#22c55e' }
}

// ─── Component ───────────────────────────────────────────────────────────────
function TaskListComponent(props: any) {
  const { node, updateAttributes } = props
  const {
    listTitle   = '',
    colorTheme  = 'blue',
    isCollapsed = false,
  } = node.attrs as { listTitle: string; colorTheme: ColorTheme; isCollapsed: boolean }

  // Inyectar estilos de alineación la primera vez que se monta el componente
  useEffect(() => { injectTaskItemStyles() }, [])

  const [editingTitle,    setEditingTitle]    = useState(false)
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [showCelebration, setShowCelebration] = useState(false)
  const titleInputRef    = useRef<HTMLInputElement>(null)
  const prevPctRef       = useRef(0)

  // ── Task counting ─────────────────────────────────────────────────────────
  const countTasks = useCallback(() => {
    let total = 0, completed = 0
    const traverse = (content: any) => {
      content.forEach((child: any) => {
        if (child.type.name === 'taskItem') {
          total++
          if (child.attrs.checked) completed++
        }
        if (child.content?.forEach) traverse(child.content)
      })
    }
    traverse(node.content)
    return { total, completed }
  }, [node])

  const { total, completed } = countTasks()
  const pct   = total > 0 ? Math.round((completed / total) * 100) : 0
  const state = getProgressState(pct, total)
  const theme = COLOR_THEMES[colorTheme] ?? COLOR_THEMES.blue
  // Bar turns green when all done; otherwise uses theme color
  const barColor = pct === 100 ? '#22c55e' : theme.hex

  // ── Celebration at 100% ───────────────────────────────────────────────────
  useEffect(() => {
    if (pct === 100 && prevPctRef.current < 100 && total > 0) {
      setShowCelebration(true)
      const t = setTimeout(() => setShowCelebration(false), 2200)
      return () => clearTimeout(t)
    }
    prevPctRef.current = pct
  }, [pct, total])

  // ── Handlers ──────────────────────────────────────────────────────────────
  const saveTitle = useCallback(() => {
    updateAttributes({ listTitle: titleInputRef.current?.value ?? '' })
    setEditingTitle(false)
  }, [updateAttributes])

  const toggleCollapse = useCallback(() => {
    updateAttributes({ isCollapsed: !isCollapsed })
  }, [updateAttributes, isCollapsed])

  const setTheme = useCallback((t: ColorTheme) => {
    updateAttributes({ colorTheme: t })
    setShowColorPicker(false)
  }, [updateAttributes])

  const MILESTONES = [25, 50, 75]

  return (
    <NodeViewWrapper>
      <div
        className={cn(
          'task-list-card my-5 rounded-2xl border overflow-hidden',
          'transition-all duration-300',
          showCelebration && 'task-list-celebration'
        )}
        style={{
          borderColor: showCelebration ? barColor : 'var(--color-border)',
          boxShadow: showCelebration
            ? `0 0 0 2px ${barColor}40, 0 0 24px ${barColor}25`
            : '0 1px 3px rgba(0,0,0,0.06)',
        }}
      >
        {/* ── Header ────────────────────────────────────────────────────── */}
        <div
          className="px-4 pt-3.5 pb-2 flex items-center gap-2"
          style={{ borderBottom: total > 0 ? `1px solid var(--color-border)` : 'none' }}
        >
          {/* Collapse toggle */}
          <button
            onClick={toggleCollapse}
            className="flex-shrink-0 w-5 h-5 flex items-center justify-center rounded text-text-secondary/50 hover:text-text-primary hover:bg-surface transition-all"
            title={isCollapsed ? 'Expandir' : 'Colapsar'}
          >
            {isCollapsed
              ? <ChevronRight className="w-3.5 h-3.5" />
              : <ChevronDown  className="w-3.5 h-3.5" />
            }
          </button>

          {/* Title */}
          <div className="flex-1 min-w-0">
            {editingTitle ? (
              <input
                ref={titleInputRef}
                type="text"
                defaultValue={listTitle}
                placeholder="Nombre de la lista…"
                maxLength={80}
                className="w-full bg-transparent outline-none text-sm font-semibold text-text-primary placeholder:text-text-secondary/40"
                style={{ borderBottom: `2px solid ${barColor}` }}
                onBlur={saveTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); saveTitle() }
                  if (e.key === 'Escape') setEditingTitle(false)
                }}
                autoFocus
              />
            ) : (
              <button
                onClick={() => setEditingTitle(true)}
                className="group flex items-center gap-1.5 max-w-full"
                title="Editar nombre"
              >
                <span className={cn(
                  'text-sm font-semibold truncate transition-colors',
                  listTitle ? 'text-text-primary' : 'text-text-secondary/40 italic'
                )}>
                  {listTitle || 'Lista de tareas'}
                </span>
                <Pencil className="w-3 h-3 flex-shrink-0 opacity-0 group-hover:opacity-30 transition-opacity text-text-secondary" />
              </button>
            )}
          </div>

          {/* Status badge */}
          {total > 0 && (
            <span
              className="flex-shrink-0 flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold transition-all duration-500"
              style={{ backgroundColor: `${barColor}18`, color: state.color }}
            >
              <span className="text-xs leading-none">{state.icon}</span>
              <span>{state.label}</span>
            </span>
          )}

          {/* Color theme picker */}
          <div className="relative flex-shrink-0">
            <button
              onClick={() => setShowColorPicker(!showColorPicker)}
              className="w-5 h-5 rounded-full border-2 border-transparent hover:border-border-hover transition-all hover:scale-110 focus:outline-none"
              style={{ backgroundColor: theme.hex }}
              title="Cambiar color del tema"
            >
              <span className="sr-only"><Palette className="w-3 h-3" /></span>
            </button>
            {showColorPicker && (
              <>
                <div className="fixed inset-0 z-[49]" onClick={() => setShowColorPicker(false)} />
                <div className="absolute top-full right-0 mt-2 p-2.5 bg-background border border-border rounded-xl shadow-2xl z-50 flex gap-2">
                  {(Object.entries(COLOR_THEMES) as [ColorTheme, typeof COLOR_THEMES[ColorTheme]][]).map(([key, val]) => (
                    <button
                      key={key}
                      onClick={() => setTheme(key)}
                      className={cn(
                        'w-6 h-6 rounded-full border-2 transition-all hover:scale-110',
                        colorTheme === key ? 'border-text-primary scale-110' : 'border-transparent'
                      )}
                      style={{ backgroundColor: val.hex }}
                      title={val.label}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── Progress section ──────────────────────────────────────────── */}
        {total > 0 && (
          <div className="px-4 py-3 bg-surface/30">
            {/* Stats row */}
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-text-secondary">
                <span className="font-bold tabular-nums" style={{ color: barColor }}>{completed}</span>
                <span className="text-text-secondary/60"> / {total} tarea{total !== 1 ? 's' : ''}</span>
              </span>
              <span
                className="text-xs font-bold tabular-nums transition-all duration-500"
                style={{ color: barColor }}
              >
                {pct}%
              </span>
            </div>

            {/* Progress bar track with milestone markers */}
            <div className="relative h-2.5 flex items-center">
              {/* Track */}
              <div className="absolute inset-0 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-surface)' }}>
                {/* Fill */}
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: barColor,
                    boxShadow: pct > 0 ? `0 0 8px ${barColor}50` : 'none',
                  }}
                />
              </div>

              {/* Milestone dots */}
              {MILESTONES.map((ms) => {
                const reached = pct >= ms
                return (
                  <div
                    key={ms}
                    className="absolute w-3 h-3 rounded-full border-2 transition-all duration-300 flex items-center justify-center"
                    style={{
                      left:            `calc(${ms}% - 6px)`,
                      zIndex:          2,
                      backgroundColor: reached ? barColor : 'var(--color-background)',
                      borderColor:     reached ? barColor : 'var(--color-border)',
                      boxShadow:       reached ? `0 0 0 2px ${barColor}30` : 'none',
                    }}
                  >
                    {reached && (
                      <svg className="w-1.5 h-1.5" viewBox="0 0 6 6" fill="none">
                        <path d="M1 3l1.5 1.5L5 1" stroke="white" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Celebration burst */}
            {showCelebration && (
              <div className="flex items-center justify-center gap-2 mt-2 text-sm font-semibold task-list-burst" style={{ color: barColor }}>
                🎊 <span>¡Todas las tareas completadas!</span> 🎊
              </div>
            )}
          </div>
        )}

        {/* ── Task list content ─────────────────────────────────────────── */}
        {!isCollapsed && (
          <div className="px-4 py-3">
            <NodeViewContent as="ul" data-type="taskList" />
          </div>
        )}

        {/* Collapsed hint */}
        {isCollapsed && total > 0 && (
          <div className="px-4 py-2 text-xs text-text-secondary/50 italic">
            {completed} de {total} completadas — clic en ▶ para ver
          </div>
        )}
      </div>
    </NodeViewWrapper>
  )
}

// ─── Extension ───────────────────────────────────────────────────────────────
export const TaskListWithProgress = TaskList.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      listTitle: {
        default: '',
        parseHTML:  (el) => el.getAttribute('data-list-title') ?? '',
        renderHTML: (attrs) => ({ 'data-list-title': attrs.listTitle ?? '' }),
      },
      colorTheme: {
        default: 'blue',
        parseHTML:  (el) => el.getAttribute('data-color-theme') ?? 'blue',
        renderHTML: (attrs) => ({ 'data-color-theme': attrs.colorTheme ?? 'blue' }),
      },
      isCollapsed: {
        default: false,
        parseHTML:  (el) => el.getAttribute('data-collapsed') === 'true',
        renderHTML: (attrs) => ({ 'data-collapsed': attrs.isCollapsed ? 'true' : 'false' }),
      },
    }
  },

  addNodeView() {
    return ReactNodeViewRenderer(TaskListComponent)
  },
})
