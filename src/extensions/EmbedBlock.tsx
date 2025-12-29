import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { NodeViewWrapper } from '@tiptap/react'
import { useCallback, useState } from 'react'
import { X, Link as LinkIcon, ExternalLink, AlertTriangle } from 'lucide-react'

interface EmbedAttributes {
  url: string
  platform?: string
  aspectRatio?: '16:9' | '4:3' | '1:1' | 'custom'
  height?: number
}

// Whitelist of allowed domains for security
const ALLOWED_DOMAINS = [
  'youtube.com',
  'www.youtube.com',
  'youtu.be',
  'vimeo.com',
  'player.vimeo.com',
  'google.com',
  'maps.google.com',
  'figma.com',
  'codepen.io',
  'jsfiddle.net',
  'spotify.com',
  'soundcloud.com',
  'twitter.com',
  'x.com',
  'loom.com',
  'miro.com',
  'airtable.com',
  'typeform.com',
  'calendly.com',
]

// Platform detection
function detectPlatform(url: string): string | null {
  try {
    const urlObj = new URL(url)
    const hostname = urlObj.hostname.replace('www.', '')

    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) return 'YouTube'
    if (hostname.includes('vimeo.com')) return 'Vimeo'
    if (hostname.includes('google.com') && url.includes('maps')) return 'Google Maps'
    if (hostname.includes('figma.com')) return 'Figma'
    if (hostname.includes('codepen.io')) return 'CodePen'
    if (hostname.includes('jsfiddle.net')) return 'JSFiddle'
    if (hostname.includes('spotify.com')) return 'Spotify'
    if (hostname.includes('soundcloud.com')) return 'SoundCloud'
    if (hostname.includes('twitter.com') || hostname.includes('x.com')) return 'Twitter/X'
    if (hostname.includes('loom.com')) return 'Loom'

    return null
  } catch {
    return null
  }
}

// Check if URL is allowed
function isUrlAllowed(url: string): boolean {
  try {
    const urlObj = new URL(url)
    const hostname = urlObj.hostname.replace('www.', '')

    return ALLOWED_DOMAINS.some(domain => hostname.includes(domain))
  } catch {
    return false
  }
}

// Convert URL to embed URL if needed
function getEmbedUrl(url: string, platform: string | null): string {
  try {
    const urlObj = new URL(url)

    // YouTube
    if (platform === 'YouTube') {
      const videoId = urlObj.searchParams.get('v') || urlObj.pathname.split('/').pop()
      return `https://www.youtube.com/embed/${videoId}`
    }

    // Vimeo
    if (platform === 'Vimeo') {
      const videoId = urlObj.pathname.split('/').pop()
      return `https://player.vimeo.com/video/${videoId}`
    }

    // Figma
    if (platform === 'Figma') {
      return `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(url)}`
    }

    // For others, return as is
    return url
  } catch {
    return url
  }
}

// Embed URL input placeholder
function EmbedPlaceholder({
  onEmbedSelect,
  onCancel,
}: {
  onEmbedSelect: (url: string, platform: string | null, aspectRatio: '16:9' | '4:3' | '1:1' | 'custom') => void
  onCancel: () => void
}) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<{ platform: string | null; embedUrl: string } | null>(null)
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '4:3' | '1:1' | 'custom'>('16:9')

  const handleUrlChange = (newUrl: string) => {
    setUrl(newUrl)
    setError(null)

    if (!newUrl.trim()) {
      setPreview(null)
      return
    }

    if (!isUrlAllowed(newUrl)) {
      setError('URL no permitida. Solo se permiten dominios de confianza.')
      setPreview(null)
      return
    }

    const platform = detectPlatform(newUrl)
    const embedUrl = getEmbedUrl(newUrl, platform)

    setPreview({ platform, embedUrl })
  }

  const handleSubmit = () => {
    if (!url.trim()) {
      setError('Por favor ingresa una URL')
      return
    }

    if (!isUrlAllowed(url)) {
      setError('URL no permitida. Solo se permiten dominios de confianza.')
      return
    }

    const platform = detectPlatform(url)
    onEmbedSelect(url, platform, aspectRatio)
  }

  return (
    <NodeViewWrapper>
      <div className="my-4 p-6 border-2 border-dashed border-border rounded-lg bg-surface/50">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              URL para embeber
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={url}
                onChange={(e) => handleUrlChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSubmit()
                  if (e.key === 'Escape') onCancel()
                }}
                placeholder="https://..."
                className="flex-1 px-4 py-2 border border-border rounded-lg bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                autoFocus
              />
              <button
                onClick={handleSubmit}
                disabled={!preview}
                className="px-6 py-2 bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <LinkIcon className="w-4 h-4" />
                Insertar
              </button>
            </div>
            <p className="mt-2 text-xs text-text-secondary">
              Soporta: YouTube, Vimeo, Google Maps, Figma, CodePen, JSFiddle, Spotify, SoundCloud, Twitter/X, Loom
            </p>
          </div>

          {/* Aspect ratio selector */}
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              Relación de aspecto
            </label>
            <div className="flex gap-2">
              {(['16:9', '4:3', '1:1', 'custom'] as const).map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setAspectRatio(ratio)}
                  className={`px-3 py-2 text-sm rounded transition-colors ${
                    aspectRatio === ratio
                      ? 'bg-accent text-white'
                      : 'bg-background-hover text-text-secondary hover:bg-background-hover/80'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          {/* Preview */}
          {preview && (
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                Vista previa
                {preview.platform && (
                  <span className="ml-2 text-xs text-text-secondary">
                    ({preview.platform})
                  </span>
                )}
              </label>
              <div className={`bg-background-secondary rounded-lg overflow-hidden ${
                aspectRatio === 'custom' ? 'h-96' : aspectRatio === '16:9' ? 'aspect-video' : aspectRatio === '4:3' ? 'aspect-[4/3]' : 'aspect-square'
              }`}>
                <iframe
                  src={preview.embedUrl}
                  className="w-full h-full border-0"
                  sandbox="allow-scripts allow-same-origin allow-presentation allow-forms"
                  loading="lazy"
                />
              </div>
            </div>
          )}

          <button
            onClick={onCancel}
            className="w-full px-4 py-2 text-sm text-text-secondary hover:text-text-primary transition-colors"
          >
            Cancelar
          </button>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-sm flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </NodeViewWrapper>
  )
}

// Embed display component
function EmbedDisplay({
  url,
  platform,
  aspectRatio = '16:9',
  height,
  onDelete,
}: EmbedAttributes & { onDelete: () => void }) {
  const embedUrl = getEmbedUrl(url, platform || null)

  const handleOpenExternal = () => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="my-4 group">
      <div className="relative">
        <div className={`bg-surface border border-border rounded-lg overflow-hidden ${
          aspectRatio === 'custom' && height
            ? ''
            : aspectRatio === '16:9'
            ? 'aspect-video'
            : aspectRatio === '4:3'
            ? 'aspect-[4/3]'
            : 'aspect-square'
        }`} style={aspectRatio === 'custom' && height ? { height: `${height}px` } : {}}>
          <iframe
            src={embedUrl}
            className="w-full h-full border-0"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-forms"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>

        {/* Controls overlay */}
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
          <button
            onClick={handleOpenExternal}
            className="p-2 bg-overlay hover:bg-black/70 text-white rounded-lg transition-colors"
            title="Abrir en nueva pestaña"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 bg-overlay hover:bg-black/70 text-white rounded-lg transition-colors"
            title="Eliminar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Platform label */}
        {platform && (
          <div className="absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="text-xs text-white bg-overlay px-2 py-1 rounded">
              {platform}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

// Embed component
function EmbedComponent(props: any) {
  const { node, updateAttributes, deleteNode } = props
  const { url, platform, aspectRatio, height } = node.attrs as EmbedAttributes
  const [isEditing, setIsEditing] = useState(!url)

  const handleEmbedSelect = useCallback(
    (newUrl: string, newPlatform: string | null, newAspectRatio: '16:9' | '4:3' | '1:1' | 'custom') => {
      updateAttributes({
        url: newUrl,
        platform: newPlatform,
        aspectRatio: newAspectRatio,
      })
      setIsEditing(false)
    },
    [updateAttributes]
  )

  if (isEditing || !url) {
    return (
      <EmbedPlaceholder
        onEmbedSelect={handleEmbedSelect}
        onCancel={() => {
          if (!url) {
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
      <EmbedDisplay
        url={url}
        platform={platform}
        aspectRatio={aspectRatio}
        height={height}
        onDelete={deleteNode}
      />
    </NodeViewWrapper>
  )
}

// TipTap extension
export const EmbedBlock = Node.create({
  name: 'embedBlock',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      url: {
        default: null,
      },
      platform: {
        default: null,
      },
      aspectRatio: {
        default: '16:9',
      },
      height: {
        default: null,
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="embed-block"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-type': 'embed-block' }, HTMLAttributes)]
  },

  addNodeView() {
    return ReactNodeViewRenderer(EmbedComponent)
  },

  addCommands() {
    return {
      setEmbedBlock:
        (attrs: Partial<EmbedAttributes>) =>
        ({ commands }: any) => {
          return commands.insertContent({
            type: this.name,
            attrs,
          })
        },
    } as any
  },
})
