import { Editor } from '@tiptap/react'

export interface BlockType {
  id: string
  label: string
  description: string
  icon: string
  category: BlockCategory
  keywords: string[]
  action: (editor: Editor) => void
}

export type BlockCategory = 'basicos' | 'multimedia' | 'especial' | 'avanzados'

export interface BlockCategoryInfo {
  id: BlockCategory
  label: string
  icon: string
}

export const blockCategories: BlockCategoryInfo[] = [
  { id: 'basicos', label: 'BÁSICOS', icon: '📝' },
  { id: 'multimedia', label: 'MULTIMEDIA', icon: '🎨' },
  { id: 'especial', label: 'ESPECIAL', icon: '💡' },
  { id: 'avanzados', label: 'AVANZADOS', icon: '🔧' },
]

export const blockTypes: BlockType[] = [
  // BÁSICOS
  {
    id: 'text',
    label: 'Texto',
    description: 'Párrafo de texto normal',
    icon: '📄',
    category: 'basicos',
    keywords: ['text', 'texto', 'paragraph', 'parrafo', 'p'],
    action: (editor) => {
      editor.chain().focus().setParagraph().run()
    },
  },
  {
    id: 'heading1',
    label: 'Título 1',
    description: 'Título principal de gran tamaño',
    icon: '📰',
    category: 'basicos',
    keywords: ['h1', 'heading', 'titulo', 'heading1', 'title'],
    action: (editor) => {
      editor.chain().focus().setHeading({ level: 1 }).run()
    },
  },
  {
    id: 'heading2',
    label: 'Título 2',
    description: 'Título de sección mediano',
    icon: '📰',
    category: 'basicos',
    keywords: ['h2', 'heading', 'titulo', 'heading2', 'subtitle'],
    action: (editor) => {
      editor.chain().focus().setHeading({ level: 2 }).run()
    },
  },
  {
    id: 'heading3',
    label: 'Título 3',
    description: 'Título de subsección pequeño',
    icon: '📰',
    category: 'basicos',
    keywords: ['h3', 'heading', 'titulo', 'heading3'],
    action: (editor) => {
      editor.chain().focus().setHeading({ level: 3 }).run()
    },
  },
  {
    id: 'bulletList',
    label: 'Lista con viñetas',
    description: 'Lista simple con puntos',
    icon: '•',
    category: 'basicos',
    keywords: ['bullet', 'list', 'lista', 'viñetas', 'ul', 'unordered'],
    action: (editor) => {
      editor.chain().focus().toggleBulletList().run()
    },
  },
  {
    id: 'orderedList',
    label: 'Lista numerada',
    description: 'Lista con números',
    icon: '1.',
    category: 'basicos',
    keywords: ['numbered', 'list', 'lista', 'numerada', 'ol', 'ordered'],
    action: (editor) => {
      editor.chain().focus().toggleOrderedList().run()
    },
  },
  {
    id: 'taskList',
    label: 'Lista de tareas',
    description: 'Lista con checkboxes',
    icon: '☑',
    category: 'basicos',
    keywords: ['task', 'todo', 'checkbox', 'check', 'tareas', 'lista'],
    action: (editor) => {
      editor.chain().focus().toggleTaskList().run()
    },
  },
  {
    id: 'toggle',
    label: 'Toggle',
    description: 'Acordeón expandible/colapsable',
    icon: '▶',
    category: 'basicos',
    keywords: ['toggle', 'accordion', 'acordeon', 'collapse', 'expand'],
    action: (editor) => {
      ;(editor.chain().focus() as any).toggleToggleBlock().run()
    },
  },

  // MULTIMEDIA
  {
    id: 'image',
    label: 'Imagen',
    description: 'Subir imagen o URL',
    icon: '🖼️',
    category: 'multimedia',
    keywords: ['image', 'img', 'imagen', 'photo', 'foto', 'picture'],
    action: (editor) => {
      // @ts-expect-error - Custom command from ImageBlock extension
      editor.chain().focus().setImageBlock({ src: null }).run()
    },
  },
  {
    id: 'video',
    label: 'Video',
    description: 'YouTube, Vimeo o archivo local',
    icon: '🎥',
    category: 'multimedia',
    keywords: ['video', 'youtube', 'vimeo', 'mp4', 'vid'],
    action: (editor) => {
      // @ts-expect-error - Custom command from VideoBlock extension
      editor.chain().focus().setVideoBlock({ src: null }).run()
    },
  },
  {
    id: 'audio',
    label: 'Audio',
    description: 'Archivo de audio',
    icon: '🎵',
    category: 'multimedia',
    keywords: ['audio', 'sound', 'sonido', 'mp3', 'music'],
    action: (editor) => {
      // @ts-expect-error - Custom command from AudioBlock extension
      editor.chain().focus().setAudioBlock({ src: null }).run()
    },
  },
  {
    id: 'file',
    label: 'Archivo adjunto',
    description: 'Adjuntar cualquier archivo',
    icon: '📎',
    category: 'multimedia',
    keywords: ['file', 'archivo', 'attachment', 'adjunto', 'document'],
    action: (editor) => {
      // @ts-expect-error - Custom command from FileAttachmentBlock extension
      editor.chain().focus().setFileAttachmentBlock({ src: null }).run()
    },
  },

  // ESPECIAL
  {
    id: 'quote',
    label: 'Cita',
    description: 'Bloque de cita destacado',
    icon: '💬',
    category: 'especial',
    keywords: ['quote', 'cita', 'blockquote', 'citation'],
    action: (editor) => {
      // @ts-expect-error - Custom command from QuoteBlock extension
      editor.chain().focus().toggleQuoteBlock().run()
    },
  },
  {
    id: 'callout',
    label: 'Callout',
    description: 'Alerta con info, advertencia o error',
    icon: '⚠️',
    category: 'especial',
    keywords: ['callout', 'alert', 'alerta', 'info', 'warning', 'error', 'success'],
    action: (editor) => {
      // @ts-expect-error - Custom command from CalloutBlock extension
      editor.chain().focus().setCalloutBlock({ type: 'info' }).run()
    },
  },
  {
    id: 'code',
    label: 'Código',
    description: 'Bloque de código con resaltado',
    icon: '💻',
    category: 'especial',
    keywords: ['code', 'codigo', 'programming', 'snippet'],
    action: (editor) => {
      editor.chain().focus().toggleCodeBlock().run()
    },
  },
  {
    id: 'divider',
    label: 'Separador',
    description: 'Línea horizontal divisoria',
    icon: '➖',
    category: 'especial',
    keywords: ['divider', 'separator', 'separador', 'line', 'hr'],
    action: (editor) => {
      editor.chain().focus().setHorizontalRule().run()
    },
  },
  {
    id: 'table',
    label: 'Tabla',
    description: 'Insertar tabla',
    icon: '📊',
    category: 'especial',
    keywords: ['table', 'tabla', 'grid', 'spreadsheet'],
    action: (editor) => {
      ;(editor.chain().focus() as any).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
    },
  },
  {
    id: 'math',
    label: 'Ecuación matemática',
    description: 'Fórmula con KaTeX',
    icon: '∑',
    category: 'especial',
    keywords: ['math', 'equation', 'ecuacion', 'matematica', 'formula', 'katex'],
    action: (editor) => {
      // @ts-expect-error - Custom command from MathBlock extension
      editor.chain().focus().setMathBlock({ latex: '' }).run()
    },
  },

  // AVANZADOS
  {
    id: 'variable',
    label: 'Variable',
    description: 'Abrir panel de variables (HU-028)',
    icon: '📌',
    category: 'avanzados',
    keywords: ['variable', 'reference', 'referencia', 'var', 'variables'],
    action: (editor) => {
      // Import the store to open the variables panel
      import('@/store/useAppStore').then(({ useAppStore }) => {
        const { setVariablesPanelOpen } = useAppStore.getState()
        setVariablesPanelOpen(true)
      })
      editor.chain().focus().run()
    },
  },
  {
    id: 'toc',
    label: 'Tabla de contenidos',
    description: 'Índice auto-generado',
    icon: '📑',
    category: 'avanzados',
    keywords: ['toc', 'table of contents', 'tabla de contenidos', 'index', 'indice'],
    action: (editor) => {
      // @ts-expect-error - Custom command from TocBlock extension
      editor.chain().focus().setTocBlock({}).run()
    },
  },
  {
    id: 'embed',
    label: 'Embed',
    description: 'Iframe genérico',
    icon: '🌐',
    category: 'avanzados',
    keywords: ['embed', 'iframe', 'integrar', 'external'],
    action: (editor) => {
      // @ts-expect-error - Custom command from EmbedBlock extension
      editor.chain().focus().setEmbedBlock({ url: null }).run()
    },
  },
]

// Helper function to get blocks by category
export function getBlocksByCategory(category: BlockCategory): BlockType[] {
  return blockTypes.filter((block) => block.category === category)
}

// Helper function for fuzzy search
export function searchBlocks(query: string): BlockType[] {
  if (!query || query === '/') {
    return blockTypes
  }

  const normalizedQuery = query.toLowerCase().replace('/', '').trim()

  if (!normalizedQuery) {
    return blockTypes
  }

  return blockTypes.filter((block) => {
    const searchString =
      `${block.label} ${block.description} ${block.keywords.join(' ')}`.toLowerCase()

    // Simple fuzzy matching: check if all characters appear in order
    let queryIndex = 0
    for (let i = 0; i < searchString.length && queryIndex < normalizedQuery.length; i++) {
      if (searchString[i] === normalizedQuery[queryIndex]) {
        queryIndex++
      }
    }

    return queryIndex === normalizedQuery.length
  })
}
