import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { NodeViewWrapper } from '@tiptap/react'
import { useCallback, useState, useRef, useEffect } from 'react'
import { Play, Pause, Volume2, VolumeX, X, Upload, SkipForward, SkipBack } from 'lucide-react'

interface AudioAttributes {
  src: string
  caption?: string
  duration?: number
}

// Audio upload placeholder
function AudioPlaceholder({
  onAudioSelect,
  onCancel,
}: {
  onAudioSelect: (src: string, duration: number) => void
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

      const validTypes = ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/m4a', 'audio/x-m4a']

      if (!validTypes.some(type => file.type.includes(type.split('/')[1]))) {
        setError('Formato no soportado. Use: MP3, WAV, OGG, M4A')
        setLoading(false)
        setProgress(0)
        return
      }

      const maxSize = 100 * 1024 * 1024 // 100MB
      if (file.size > maxSize) {
        setError('El archivo es demasiado grande. Máximo: 100MB')
        setLoading(false)
        setProgress(0)
        return
      }

      try {
        setProgress(30)

        // Create audio element to get duration
        const audioElement = document.createElement('audio')
        const reader = new FileReader()

        reader.onload = (e) => {
          const src = e.target?.result as string
          audioElement.src = src

          audioElement.onloadedmetadata = () => {
            setProgress(80)
            const duration = audioElement.duration

            // Simulate upload delay
            setTimeout(() => {
              setProgress(100)
              onAudioSelect(src, duration)
              setLoading(false)
            }, 500)
          }

          audioElement.onerror = () => {
            setError('Error al procesar el archivo de audio')
            setLoading(false)
            setProgress(0)
          }
        }

        reader.onerror = () => {
          setError('Error al cargar el archivo')
          setLoading(false)
          setProgress(0)
        }

        reader.readAsDataURL(file)
      } catch (err) {
        setError('Error al procesar el archivo de audio')
        console.error(err)
        setLoading(false)
        setProgress(0)
      }
    },
    [onAudioSelect]
  )

  return (
    <NodeViewWrapper>
      <div className="my-4 p-6 border-2 border-dashed border-border rounded-lg bg-surface/50">
        {loading ? (
          <div className="text-center">
            <div className="mb-2 text-text-secondary">Subiendo audio...</div>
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
                    Haz clic para subir un archivo de audio
                  </p>
                  <p className="text-sm text-text-secondary">
                    MP3, WAV, OGG, M4A (máx. 100MB)
                  </p>
                </div>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/mp3,audio/mpeg,audio/wav,audio/ogg,audio/m4a"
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

// Custom audio player
function AudioPlayer({ src, caption, duration: initialDuration }: AudioAttributes) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(initialDuration || 0)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [speed, setSpeed] = useState(1)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const updateTime = () => setCurrentTime(audio.currentTime)
    const updateDuration = () => setDuration(audio.duration)
    const handleEnded = () => setIsPlaying(false)

    audio.addEventListener('timeupdate', updateTime)
    audio.addEventListener('loadedmetadata', updateDuration)
    audio.addEventListener('ended', handleEnded)

    return () => {
      audio.removeEventListener('timeupdate', updateTime)
      audio.removeEventListener('loadedmetadata', updateDuration)
      audio.removeEventListener('ended', handleEnded)
    }
  }, [])

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause()
      } else {
        audioRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted
      setIsMuted(!isMuted)
    }
  }

  const changeSpeed = () => {
    const speeds = [0.5, 1, 1.5, 2]
    const currentIndex = speeds.indexOf(speed)
    const nextSpeed = speeds[(currentIndex + 1) % speeds.length]
    setSpeed(nextSpeed)
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed
    }
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value)
    setVolume(newVolume)
    if (audioRef.current) {
      audioRef.current.volume = newVolume
      if (newVolume > 0 && isMuted) {
        setIsMuted(false)
        audioRef.current.muted = false
      }
    }
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value)
    setCurrentTime(newTime)
    if (audioRef.current) {
      audioRef.current.currentTime = newTime
    }
  }

  const skip = (seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(0, Math.min(duration, currentTime + seconds))
    }
  }

  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00'
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  return (
    <div className="my-4">
      <div className="p-4 bg-surface border border-border rounded-lg">
        <audio ref={audioRef} src={src} preload="metadata" />

        {/* Progress bar */}
        <div className="mb-4">
          <input
            type="range"
            min="0"
            max={duration || 0}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-2 bg-border rounded-lg appearance-none cursor-pointer accent-accent"
            style={{
              background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${(currentTime / (duration || 1)) * 100}%, var(--border) ${(currentTime / (duration || 1)) * 100}%, var(--border) 100%)`
            }}
          />
          <div className="flex justify-between text-xs text-text-secondary mt-1">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => skip(-10)}
            className="p-2 text-text-primary hover:bg-background-hover rounded-lg transition-colors"
            title="Retroceder 10s"
          >
            <SkipBack className="w-5 h-5" />
          </button>

          <button
            onClick={togglePlay}
            className="p-3 bg-accent text-white hover:bg-accent/90 rounded-lg transition-colors"
          >
            {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
          </button>

          <button
            onClick={() => skip(10)}
            className="p-2 text-text-primary hover:bg-background-hover rounded-lg transition-colors"
            title="Adelantar 10s"
          >
            <SkipForward className="w-5 h-5" />
          </button>

          <div className="flex-1" />

          <button
            onClick={changeSpeed}
            className="px-3 py-1 text-sm text-text-primary hover:bg-background-hover rounded-lg transition-colors"
            title="Velocidad de reproducción"
          >
            {speed}x
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleMute}
              className="p-2 text-text-primary hover:bg-background-hover rounded-lg transition-colors"
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-20 h-1 bg-border rounded-lg appearance-none cursor-pointer accent-accent"
            />
          </div>
        </div>

        {caption && (
          <div className="mt-3 pt-3 border-t border-border text-sm text-text-secondary">
            {caption}
          </div>
        )}
      </div>
    </div>
  )
}

// Audio component
function AudioComponent(props: any) {
  const { node, updateAttributes, deleteNode } = props
  const { src, caption, duration } = node.attrs as AudioAttributes
  const [isEditing, setIsEditing] = useState(!src)
  const [editingCaption, setEditingCaption] = useState(false)
  const captionRef = useRef<HTMLInputElement>(null)

  const handleAudioSelect = useCallback(
    (newSrc: string, newDuration: number) => {
      updateAttributes({ src: newSrc, duration: newDuration })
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
      <AudioPlaceholder
        onAudioSelect={handleAudioSelect}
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
      <div className="group relative">
        <AudioPlayer src={src} caption={caption} duration={duration} />

        {/* Controls overlay */}
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
          <button
            onClick={deleteNode}
            className="p-2 bg-overlay hover:bg-black/70 text-white rounded-lg transition-colors"
            title="Eliminar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Caption editor */}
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
          !caption && (
            <div
              onClick={() => setEditingCaption(true)}
              className="mt-2 text-sm text-center text-text-secondary hover:text-text-primary cursor-pointer transition-colors"
            >
              Añadir descripción...
            </div>
          )
        )}
      </div>
    </NodeViewWrapper>
  )
}

// TipTap extension
export const AudioBlock = Node.create({
  name: 'audioBlock',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
      caption: {
        default: null,
      },
      duration: {
        default: 0,
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="audio-block"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-type': 'audio-block' }, HTMLAttributes)]
  },

  addNodeView() {
    return ReactNodeViewRenderer(AudioComponent)
  },

  addCommands() {
    return {
      setAudioBlock:
        (attrs: Partial<AudioAttributes>) =>
        ({ commands }: any) => {
          return commands.insertContent({
            type: this.name,
            attrs,
          })
        },
    } as any
  },
})
