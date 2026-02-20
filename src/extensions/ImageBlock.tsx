import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { NodeViewWrapper } from '@tiptap/react'
import { useCallback, useState, useRef } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, Link as LinkIcon, Clipboard, X, Maximize2 } from 'lucide-react'
import { compressImage, validateImageFile } from '@/lib/imageUtils'
import { cn } from '@/lib/utils'

interface ImageAttributes {
  src: string
  alt?: string
  title?: string
  caption?: string
  width?: 'full' | 'original' | 'fit'
}

// Image viewer modal
function ImageViewer({ src, alt, onClose }: { src: string; alt?: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white hover:bg-white/10 p-2 rounded-lg transition-colors"
      >
        <X className="w-6 h-6" />
      </button>
      <img
        src={src}
        alt={alt || ''}
        className="max-w-full max-h-full object-contain"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  )
}

// Image upload placeholder
function ImageUploadPlaceholder({
  onImageSelect,
  onCancel,
}: {
  onImageSelect: (src: string, alt?: string) => void
  onCancel: () => void
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = useCallback(
    async (file: File) => {
      setError(null)
      setLoading(true)
      setProgress(10)

      const validation = validateImageFile(file, 10)
      if (!validation.valid) {
        setError(validation.error || 'Error validating file')
        setLoading(false)
        setProgress(0)
        return
      }

      try {
        setProgress(30)
        const result = await compressImage(file, 2, 0.85)
        setProgress(80)

        // Simulate upload delay
        await new Promise((resolve) => setTimeout(resolve, 500))
        setProgress(100)

        onImageSelect(result.src, file.name)
      } catch (err) {
        setError('Error al procesar la imagen')
        console.error(err)
      } finally {
        setLoading(false)
        setProgress(0)
      }
    },
    [onImageSelect]
  )

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        handleFileUpload(acceptedFiles[0])
      }
    },
    [handleFileUpload]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  })

  const handleUrlInput = useCallback(() => {
    const url = window.prompt('URL de la imagen:')
    if (url) {
      onImageSelect(url)
    }
  }, [onImageSelect])

  const handlePaste = useCallback(async () => {
    try {
      const clipboardItems = await navigator.clipboard.read()
      for (const item of clipboardItems) {
        for (const type of item.types) {
          if (type.startsWith('image/')) {
            const blob = await item.getType(type)
            const file = new File([blob], 'pasted-image.png', { type })
            handleFileUpload(file)
            return
          }
        }
      }
      setError('No se encontró ninguna imagen en el portapapeles')
    } catch (err) {
      setError('Error al pegar la imagen. Usa Ctrl+V directamente.')
      console.error(err)
    }
  }, [handleFileUpload])

  return (
    <NodeViewWrapper>
      <div className="my-4 rounded-2xl border border-border bg-background overflow-hidden">
        {loading ? (
          /* ── Cargando ───────────────────────────────────────────── */
          <div className="p-8 text-center">
            <div
              className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center"
              style={{ backgroundColor: 'var(--color-accent)', opacity: 0.15 }}
            >
              <Upload className="w-6 h-6" style={{ color: 'var(--color-accent)' }} />
            </div>
            <p className="text-sm font-medium text-text-primary mb-3">Procesando imagen…</p>
            <div className="w-full bg-surface rounded-full h-1.5 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${progress}%`, backgroundColor: 'var(--color-accent)' }}
              />
            </div>
            <p className="text-xs text-text-secondary mt-2">{progress}%</p>
          </div>
        ) : (
          <>
            {/* ── Zona de arrastre ──────────────────────────────────── */}
            <div
              {...getRootProps()}
              className={cn(
                'p-10 cursor-pointer transition-all duration-200 text-center',
                isDragActive
                  ? 'bg-accent/8'
                  : 'hover:bg-surface/60'
              )}
              style={isDragActive ? { outline: `2px dashed var(--color-accent)`, outlineOffset: '-8px', borderRadius: '1rem' } : undefined}
            >
              <input {...getInputProps()} />
              <div
                className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center transition-transform duration-200"
                style={{
                  backgroundColor: isDragActive ? 'var(--color-accent)' : 'var(--color-surface)',
                  transform: isDragActive ? 'scale(1.1)' : 'scale(1)',
                }}
              >
                <Upload
                  className="w-6 h-6 transition-colors"
                  style={{ color: isDragActive ? '#fff' : 'var(--color-text-secondary)' }}
                />
              </div>
              <p className="font-semibold text-text-primary mb-1">
                {isDragActive ? '¡Suelta la imagen aquí!' : 'Arrastra una imagen aquí'}
              </p>
              <p className="text-sm text-text-secondary">
                PNG, JPG, GIF, WebP, SVG · máx. 10 MB
              </p>
            </div>

            {/* ── Separador ─────────────────────────────────────────── */}
            <div className="flex items-center gap-3 px-6">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-text-secondary/60 font-medium">o</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            {/* ── Botones de acción ─────────────────────────────────── */}
            <div className="flex gap-2 p-4">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 hover:opacity-90 active:scale-95"
                style={{
                  backgroundColor: 'var(--color-accent)',
                  color: 'var(--color-text-on-accent)',
                }}
              >
                <Upload className="w-4 h-4" />
                Subir archivo
              </button>
              <button
                onClick={handleUrlInput}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-border bg-surface text-text-primary hover:bg-surface-secondary transition-all duration-150 active:scale-95"
              >
                <LinkIcon className="w-4 h-4 text-text-secondary" />
                Por URL
              </button>
              <button
                onClick={handlePaste}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-border bg-surface text-text-primary hover:bg-surface-secondary transition-all duration-150 active:scale-95"
              >
                <Clipboard className="w-4 h-4 text-text-secondary" />
                Pegar
              </button>
            </div>

            {/* ── Error ─────────────────────────────────────────────── */}
            {error && (
              <div className="mx-4 mb-4 p-3 rounded-xl text-sm flex items-start gap-2"
                style={{ backgroundColor: 'var(--color-error-light)', color: 'var(--color-error-text)' }}>
                <X className="w-4 h-4 mt-0.5 flex-shrink-0" />
                {error}
              </div>
            )}

            {/* ── Cancelar ──────────────────────────────────────────── */}
            <button
              onClick={onCancel}
              className="w-full px-4 pb-4 text-xs text-text-secondary/50 hover:text-text-secondary transition-colors"
            >
              Cancelar
            </button>
          </>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleFileUpload(file)
          }}
        />
      </div>
    </NodeViewWrapper>
  )
}

// Image component with caption and controls
function ImageComponent(props: any) {
  const { node, updateAttributes, deleteNode } = props
  const { src, alt, caption, width = 'fit' } = node.attrs as ImageAttributes
  const [isEditing, setIsEditing] = useState(!src)
  const [isViewing, setIsViewing] = useState(false)
  const [editingCaption, setEditingCaption] = useState(false)
  const [editingAlt, setEditingAlt] = useState(false)
  const captionRef = useRef<HTMLInputElement>(null)
  const altRef = useRef<HTMLInputElement>(null)

  const handleImageSelect = useCallback(
    (newSrc: string, newAlt?: string) => {
      updateAttributes({ src: newSrc, alt: newAlt || alt })
      setIsEditing(false)
    },
    [updateAttributes, alt]
  )

  const handleWidthChange = useCallback(
    (newWidth: 'full' | 'original' | 'fit') => {
      updateAttributes({ width: newWidth })
    },
    [updateAttributes]
  )

  const saveCaption = useCallback(() => {
    if (captionRef.current) {
      updateAttributes({ caption: captionRef.current.value })
      setEditingCaption(false)
    }
  }, [updateAttributes])

  const saveAlt = useCallback(() => {
    if (altRef.current) {
      updateAttributes({ alt: altRef.current.value })
      setEditingAlt(false)
    }
  }, [updateAttributes])

  if (isEditing || !src) {
    return (
      <ImageUploadPlaceholder
        onImageSelect={handleImageSelect}
        onCancel={() => {
          if (!src) {
            deleteNode()
          } else {
            setIsEditing(false)
          }
        }}
      />
    )
  }

  const widthClasses = {
    full: 'w-full',
    original: 'w-auto max-w-full',
    fit: 'w-full max-w-3xl',
  }

  return (
    <NodeViewWrapper>
      <div className="my-4 group">
        <div className="relative inline-block max-w-full">
          <img
            src={src}
            alt={alt || ''}
            className={cn(
              'rounded-lg cursor-pointer transition-all',
              widthClasses[width],
              'hover:shadow-lg'
            )}
            onClick={() => setIsViewing(true)}
            loading="lazy"
          />

          {/* Image controls overlay */}
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
            <button
              onClick={() => setIsViewing(true)}
              className="p-2 bg-overlay hover:bg-black/70 text-white rounded-lg transition-colors"
              title="Ver en pantalla completa"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsEditing(true)}
              className="p-2 bg-overlay hover:bg-black/70 text-white rounded-lg transition-colors"
              title="Cambiar imagen"
            >
              <Upload className="w-4 h-4" />
            </button>
            <button
              onClick={deleteNode}
              className="p-2 bg-overlay hover:bg-black/70 text-white rounded-lg transition-colors"
              title="Eliminar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Width controls */}
          <div className="absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
            <button
              onClick={() => handleWidthChange('full')}
              className={cn(
                'px-2 py-1 text-xs rounded transition-colors',
                width === 'full'
                  ? 'bg-accent text-white'
                  : 'bg-overlay hover:bg-black/70 text-white'
              )}
            >
              100%
            </button>
            <button
              onClick={() => handleWidthChange('fit')}
              className={cn(
                'px-2 py-1 text-xs rounded transition-colors',
                width === 'fit'
                  ? 'bg-accent text-white'
                  : 'bg-overlay hover:bg-black/70 text-white'
              )}
            >
              Ajustar
            </button>
            <button
              onClick={() => handleWidthChange('original')}
              className={cn(
                'px-2 py-1 text-xs rounded transition-colors',
                width === 'original'
                  ? 'bg-accent text-white'
                  : 'bg-overlay hover:bg-black/70 text-white'
              )}
            >
              Original
            </button>
          </div>
        </div>

        {/* Caption */}
        {editingCaption ? (
          <div className="mt-2">
            <input
              ref={captionRef}
              type="text"
              defaultValue={caption || ''}
              placeholder="Añadir descripción..."
              className="w-full px-3 py-2 text-sm border border-border rounded bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
              onBlur={saveCaption}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveCaption()
                if (e.key === 'Escape') setEditingCaption(false)
              }}
              autoFocus
            />
          </div>
        ) : (
          <div
            onClick={() => setEditingCaption(true)}
            className="mt-2 text-sm text-center text-text-secondary hover:text-text-primary cursor-pointer transition-colors"
          >
            {caption || 'Añadir descripción...'}
          </div>
        )}

        {/* Alt text (for accessibility) */}
        {editingAlt ? (
          <div className="mt-1">
            <input
              ref={altRef}
              type="text"
              defaultValue={alt || ''}
              placeholder="Texto alternativo (accesibilidad)..."
              className="w-full px-3 py-1 text-xs border border-border rounded bg-surface text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent"
              onBlur={saveAlt}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveAlt()
                if (e.key === 'Escape') setEditingAlt(false)
              }}
              autoFocus
            />
          </div>
        ) : (
          <div
            onClick={() => setEditingAlt(true)}
            className="mt-1 text-xs text-center text-text-secondary/50 hover:text-text-secondary cursor-pointer transition-colors"
          >
            {alt ? `Alt: ${alt}` : 'Añadir texto alt...'}
          </div>
        )}
      </div>

      {/* Full-screen viewer */}
      {isViewing && <ImageViewer src={src} alt={alt} onClose={() => setIsViewing(false)} />}
    </NodeViewWrapper>
  )
}

// TipTap extension
export const ImageBlock = Node.create({
  name: 'imageBlock',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
      alt: {
        default: null,
      },
      title: {
        default: null,
      },
      caption: {
        default: null,
      },
      width: {
        default: 'fit',
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="image-block"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-type': 'image-block' }, HTMLAttributes)]
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageComponent)
  },

  addCommands() {
    return {
      setImageBlock:
        (attrs: Partial<ImageAttributes>) =>
        ({ commands }: any) => {
          return commands.insertContent({
            type: this.name,
            attrs,
          })
        },
    } as any
  },
})
