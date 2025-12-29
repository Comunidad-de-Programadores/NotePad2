import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { NodeViewWrapper } from '@tiptap/react'
import { useCallback, useState, useRef } from 'react'
import { Play, Pause, Volume2, VolumeX, Maximize, X, Link as LinkIcon } from 'lucide-react'
import { parseYouTubeUrl, parseVimeoUrl, isVideoUrl } from '@/lib/imageUtils'

interface VideoAttributes {
  src: string
  platform?: 'youtube' | 'vimeo' | 'local'
  caption?: string
  videoId?: string
}

// Video placeholder for input
function VideoPlaceholder({
  onVideoSelect,
  onCancel,
}: {
  onVideoSelect: (src: string, platform: 'youtube' | 'vimeo' | 'local', videoId?: string) => void
  onCancel: () => void
}) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleUrlSubmit = useCallback(() => {
    setError(null)

    if (!url.trim()) {
      setError('Por favor ingresa una URL')
      return
    }

    const videoInfo = isVideoUrl(url)

    if (!videoInfo.isVideo) {
      setError(
        'URL no válida. Usa YouTube, Vimeo o un archivo de video directo (.mp4, .webm, .ogg)'
      )
      return
    }

    let videoId: string | undefined

    if (videoInfo.platform === 'youtube') {
      videoId = parseYouTubeUrl(url) || undefined
      if (!videoId) {
        setError('No se pudo extraer el ID del video de YouTube')
        return
      }
    } else if (videoInfo.platform === 'vimeo') {
      videoId = parseVimeoUrl(url) || undefined
      if (!videoId) {
        setError('No se pudo extraer el ID del video de Vimeo')
        return
      }
    }

    onVideoSelect(url, videoInfo.platform!, videoId)
  }, [url, onVideoSelect])

  const handleFileUpload = useCallback(
    (file: File) => {
      const validTypes = ['video/mp4', 'video/webm', 'video/ogg']

      if (!validTypes.includes(file.type)) {
        setError('Formato no soportado. Use: MP4, WebM, OGG')
        return
      }

      const maxSize = 100 * 1024 * 1024 // 100MB
      if (file.size > maxSize) {
        setError('El archivo es demasiado grande. Máximo: 100MB')
        return
      }

      // Convert to base64 or object URL for local playback
      const reader = new FileReader()
      reader.onload = (e) => {
        const src = e.target?.result as string
        onVideoSelect(src, 'local')
      }
      reader.onerror = () => {
        setError('Error al cargar el archivo')
      }
      reader.readAsDataURL(file)
    },
    [onVideoSelect]
  )

  return (
    <NodeViewWrapper>
      <div className="my-4 p-6 border-2 border-dashed border-border rounded-lg bg-surface/50">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              URL del video
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleUrlSubmit()
                  if (e.key === 'Escape') onCancel()
                }}
                placeholder="https://youtube.com/watch?v=... o https://vimeo.com/..."
                className="flex-1 px-4 py-2 border border-border rounded-lg bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                autoFocus
              />
              <button
                onClick={handleUrlSubmit}
                className="px-6 py-2 bg-accent text-text-on-accent rounded-lg hover:bg-accent-hover transition-colors flex items-center gap-2"
              >
                <LinkIcon className="w-4 h-4" />
                Insertar
              </button>
            </div>
            <p className="mt-2 text-xs text-text-secondary">
              Soporta YouTube, Vimeo, y archivos directos (.mp4, .webm, .ogg)
            </p>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-surface text-text-secondary">O</span>
            </div>
          </div>

          <div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full px-4 py-3 border-2 border-dashed border-border rounded-lg hover:border-accent hover:bg-accent/5 transition-colors text-text-secondary hover:text-text-primary"
            >
              📁 Subir archivo de video local (MP4, WebM, OGG)
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/webm,video/ogg"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleFileUpload(file)
              }}
            />
          </div>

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
      </div>
    </NodeViewWrapper>
  )
}

// Custom video player for local files
function LocalVideoPlayer({ src, caption }: { src: string; caption?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [speed, setSpeed] = useState(1)

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
      } else {
        videoRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted
      setIsMuted(!isMuted)
    }
  }

  const changeSpeed = () => {
    const speeds = [0.5, 1, 1.5, 2]
    const currentIndex = speeds.indexOf(speed)
    const nextSpeed = speeds[(currentIndex + 1) % speeds.length]
    setSpeed(nextSpeed)
    if (videoRef.current) {
      videoRef.current.playbackRate = nextSpeed
    }
  }

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (document.fullscreenElement) {
        document.exitFullscreen()
      } else {
        videoRef.current.requestFullscreen()
      }
    }
  }

  return (
    <div className="relative group">
      <video
        ref={videoRef}
        src={src}
        className="w-full rounded-lg"
        onClick={togglePlay}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* Custom controls */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="flex items-center gap-2">
          <button
            onClick={togglePlay}
            className="p-2 text-white hover:bg-white/20 rounded-lg transition-colors"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>

          <button
            onClick={toggleMute}
            className="p-2 text-white hover:bg-white/20 rounded-lg transition-colors"
          >
            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <button
            onClick={changeSpeed}
            className="px-3 py-1 text-sm text-white hover:bg-white/20 rounded-lg transition-colors"
          >
            {speed}x
          </button>

          <div className="flex-1" />

          <button
            onClick={toggleFullscreen}
            className="p-2 text-white hover:bg-white/20 rounded-lg transition-colors"
          >
            <Maximize className="w-5 h-5" />
          </button>
        </div>
      </div>

      {caption && <div className="mt-2 text-sm text-center text-text-secondary">{caption}</div>}
    </div>
  )
}

// Video component
function VideoComponent(props: any) {
  const { node, updateAttributes, deleteNode } = props
  const { src, platform, videoId, caption } = node.attrs as VideoAttributes
  const [isEditing, setIsEditing] = useState(!src)
  const [editingCaption, setEditingCaption] = useState(false)
  const captionRef = useRef<HTMLInputElement>(null)

  const handleVideoSelect = useCallback(
    (newSrc: string, newPlatform: 'youtube' | 'vimeo' | 'local', newVideoId?: string) => {
      updateAttributes({ src: newSrc, platform: newPlatform, videoId: newVideoId })
      setIsEditing(false)
    },
    [updateAttributes]
  )

  const saveCaption = useCallback(() => {
    if (captionRef.current) {
      updateAttributes({ caption: captionRef.current.value })
      setEditingCaption(false)
    }
  }, [updateAttributes])

  if (isEditing || !src) {
    return (
      <VideoPlaceholder
        onVideoSelect={handleVideoSelect}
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
      <div className="my-4 group">
        <div className="relative">
          {platform === 'youtube' && videoId && (
            <div className="relative aspect-video">
              <iframe
                src={`https://www.youtube.com/embed/${videoId}`}
                className="w-full h-full rounded-lg"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

          {platform === 'vimeo' && videoId && (
            <div className="relative aspect-video">
              <iframe
                src={`https://player.vimeo.com/video/${videoId}`}
                className="w-full h-full rounded-lg"
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

          {platform === 'local' && <LocalVideoPlayer src={src} caption={caption} />}

          {/* Controls overlay */}
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
            <button
              onClick={() => setIsEditing(true)}
              className="p-2 bg-overlay hover:bg-black/70 text-white rounded-lg transition-colors"
              title="Cambiar video"
            >
              <LinkIcon className="w-4 h-4" />
            </button>
            <button
              onClick={deleteNode}
              className="p-2 bg-overlay hover:bg-black/70 text-white rounded-lg transition-colors"
              title="Eliminar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Caption (only for YouTube/Vimeo, local player has its own) */}
        {platform !== 'local' && (
          <>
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
          </>
        )}
      </div>
    </NodeViewWrapper>
  )
}

// TipTap extension
export const VideoBlock = Node.create({
  name: 'videoBlock',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
      platform: {
        default: null,
      },
      videoId: {
        default: null,
      },
      caption: {
        default: null,
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="video-block"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-type': 'video-block' }, HTMLAttributes)]
  },

  addNodeView() {
    return ReactNodeViewRenderer(VideoComponent)
  },

  addCommands() {
    return {
      setVideoBlock:
        (attrs: Partial<VideoAttributes>) =>
        ({ commands }: any) => {
          return commands.insertContent({
            type: this.name,
            attrs,
          })
        },
    } as any
  },
})
