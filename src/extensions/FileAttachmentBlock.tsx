import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { NodeViewWrapper } from '@tiptap/react'
import { useCallback, useState, useRef } from 'react'
import {
  Upload,
  X,
  Download,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  FileArchive,
  File as FileIcon,
  ExternalLink,
} from 'lucide-react'

interface FileAttachmentAttributes {
  src: string
  fileName: string
  fileSize: number
  fileType: string
  uploadDate?: string
}

// Get appropriate icon for file type
function getFileIcon(fileType: string) {
  if (fileType.startsWith('image/')) return FileImage
  if (fileType.startsWith('video/')) return FileVideo
  if (fileType.startsWith('audio/')) return FileAudio
  if (fileType.includes('pdf')) return FileText
  if (fileType.includes('zip') || fileType.includes('rar') || fileType.includes('7z')) return FileArchive
  if (fileType.includes('document') || fileType.includes('text')) return FileText
  return FileIcon
}

// Format file size
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}

// File upload placeholder
function FileUploadPlaceholder({
  onFileSelect,
  onCancel,
}: {
  onFileSelect: (src: string, fileName: string, fileSize: number, fileType: string) => void
  onCancel: () => void
}) {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = useCallback(
    async (file: File) => {
      setError(null)
      setLoading(true)
      setProgress(10)

      const maxSize = 50 * 1024 * 1024 // 50MB
      if (file.size > maxSize) {
        setError('El archivo es demasiado grande. Máximo: 50MB')
        setLoading(false)
        setProgress(0)
        return
      }

      try {
        setProgress(30)

        const reader = new FileReader()
        reader.onload = (e) => {
          const src = e.target?.result as string
          setProgress(80)

          // Simulate upload delay
          setTimeout(() => {
            setProgress(100)
            onFileSelect(src, file.name, file.size, file.type)
            setLoading(false)
          }, 500)
        }

        reader.onerror = () => {
          setError('Error al cargar el archivo')
          setLoading(false)
          setProgress(0)
        }

        reader.readAsDataURL(file)
      } catch (err) {
        setError('Error al procesar el archivo')
        console.error(err)
        setLoading(false)
        setProgress(0)
      }
    },
    [onFileSelect]
  )

  return (
    <NodeViewWrapper>
      <div className="my-4 p-6 border-2 border-dashed border-border rounded-lg bg-surface/50">
        {loading ? (
          <div className="text-center">
            <div className="mb-2 text-text-secondary">Subiendo archivo...</div>
            <div className="w-full bg-border rounded-full h-2 overflow-hidden">
              <div
                className="bg-accent h-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full p-8 rounded-lg border-2 border-dashed border-border hover:border-accent/50 hover:bg-accent/5 transition-colors cursor-pointer"
              >
                <div className="text-center">
                  <Upload className="w-12 h-12 mx-auto mb-4 text-text-secondary" />
                  <p className="text-text-primary font-medium mb-2">
                    Haz clic para adjuntar un archivo
                  </p>
                  <p className="text-sm text-text-secondary">
                    Cualquier tipo de archivo (máx. 50MB)
                  </p>
                </div>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleFileUpload(file)
                }}
              />

              <button
                onClick={onCancel}
                className="w-full px-4 py-2 text-sm text-text-secondary hover:text-text-primary transition-colors"
              >
                Cancelar
              </button>

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-sm">
                  {error}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </NodeViewWrapper>
  )
}

// File preview component (for images and PDFs)
function FilePreview({ src, fileType, fileName }: { src: string; fileType: string; fileName: string }) {
  if (fileType.startsWith('image/')) {
    return (
      <div className="mt-3 rounded-lg overflow-hidden bg-background-secondary">
        <img
          src={src}
          alt={fileName}
          className="w-full h-48 object-cover"
        />
      </div>
    )
  }

  // For PDFs, we could show a preview using iframe or PDF.js, but for simplicity we'll skip it
  // as it would require additional dependencies

  return null
}

// File attachment card
function FileAttachmentCard({
  src,
  fileName,
  fileSize,
  fileType,
  uploadDate,
  onDelete,
}: FileAttachmentAttributes & { onDelete: () => void }) {
  const Icon = getFileIcon(fileType)

  const handleOpen = () => {
    // Open file in new tab or download
    const link = document.createElement('a')
    link.href = src
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.click()
  }

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation()
    const link = document.createElement('a')
    link.href = src
    link.download = fileName
    link.click()
  }

  return (
    <div className="my-4">
      <div className="group p-4 bg-surface border border-border rounded-lg hover:shadow-md transition-all">
        <div className="flex items-start gap-4">
          {/* File icon */}
          <div className="flex-shrink-0 p-3 bg-accent/10 rounded-lg">
            <Icon className="w-8 h-8 text-accent" />
          </div>

          {/* File info */}
          <div className="flex-1 min-w-0">
            <h4 className="text-text-primary font-medium truncate">{fileName}</h4>
            <div className="flex items-center gap-3 mt-1 text-sm text-text-secondary">
              <span>{formatFileSize(fileSize)}</span>
              {uploadDate && (
                <>
                  <span>•</span>
                  <span>{new Date(uploadDate).toLocaleDateString()}</span>
                </>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={handleOpen}
              className="p-2 text-text-secondary hover:text-accent hover:bg-background-hover rounded-lg transition-colors"
              title="Abrir"
            >
              <ExternalLink className="w-4 h-4" />
            </button>
            <button
              onClick={handleDownload}
              className="p-2 text-text-secondary hover:text-accent hover:bg-background-hover rounded-lg transition-colors"
              title="Descargar"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={onDelete}
              className="p-2 text-text-secondary hover:text-red-500 hover:bg-background-hover rounded-lg transition-colors"
              title="Eliminar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Preview for images */}
        <FilePreview src={src} fileType={fileType} fileName={fileName} />
      </div>
    </div>
  )
}

// File attachment component
function FileAttachmentComponent(props: any) {
  const { node, updateAttributes, deleteNode } = props
  const { src, fileName, fileSize, fileType, uploadDate } = node.attrs as FileAttachmentAttributes
  const [isEditing, setIsEditing] = useState(!src)

  const handleFileSelect = useCallback(
    (newSrc: string, newFileName: string, newFileSize: number, newFileType: string) => {
      updateAttributes({
        src: newSrc,
        fileName: newFileName,
        fileSize: newFileSize,
        fileType: newFileType,
        uploadDate: new Date().toISOString(),
      })
      setIsEditing(false)
    },
    [updateAttributes]
  )

  if (isEditing || !src) {
    return (
      <FileUploadPlaceholder
        onFileSelect={handleFileSelect}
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

  return (
    <NodeViewWrapper>
      <FileAttachmentCard
        src={src}
        fileName={fileName}
        fileSize={fileSize}
        fileType={fileType}
        uploadDate={uploadDate}
        onDelete={deleteNode}
      />
    </NodeViewWrapper>
  )
}

// TipTap extension
export const FileAttachmentBlock = Node.create({
  name: 'fileAttachmentBlock',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
      fileName: {
        default: '',
      },
      fileSize: {
        default: 0,
      },
      fileType: {
        default: '',
      },
      uploadDate: {
        default: null,
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="file-attachment-block"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-type': 'file-attachment-block' }, HTMLAttributes)]
  },

  addNodeView() {
    return ReactNodeViewRenderer(FileAttachmentComponent)
  },

  addCommands() {
    return {
      setFileAttachmentBlock:
        (attrs: Partial<FileAttachmentAttributes>) =>
        ({ commands }: any) => {
          return commands.insertContent({
            type: this.name,
            attrs,
          })
        },
    } as any
  },
})
