import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import { Button } from '@/components/ui/Button'
import { Star, FileText, Calendar, ChevronRight, Heart, Sparkles } from 'lucide-react'
import type { Note, Project } from '@/types/note'

export function FavoritesView() {
  const { t } = useTranslation()
  const { notes, projects, selectNote, updateNote } = useNotesStore()
  const { setFavoritesViewActive } = useAppStore()

  // Get all favorite notes
  const favoriteNotes = notes.filter((note) => note.isFavorite && !note.isArchived)

  // Group favorites by project
  const favoritesByProject = favoriteNotes.reduce((acc, note) => {
    const projectId = note.projectId
    if (!acc[projectId]) {
      acc[projectId] = []
    }
    acc[projectId].push(note)
    return acc
  }, {} as Record<string, Note[]>)

  // Get project info
  const getProjectInfo = (projectId: string): Project | undefined => {
    return projects.find((p) => p.id === projectId)
  }

  const handleNoteClick = (note: Note) => {
    selectNote(note.id)
    setFavoritesViewActive(false)
  }

  const handleRemoveFavorite = (note: Note, e: React.MouseEvent) => {
    e.stopPropagation()
    updateNote(note.id, { isFavorite: false })
  }

  if (favoriteNotes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="max-w-md text-center space-y-6"
        >
          <div className="relative">
            <motion.div
              animate={{
                scale: [1, 1.1, 1],
                rotate: [0, 5, -5, 0],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <Star className="w-24 h-24 mx-auto text-yellow-500/20 fill-current" />
            </motion.div>
            <motion.div
              className="absolute -top-2 -right-2"
              animate={{
                y: [0, -10, 0],
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <Sparkles className="w-8 h-8 text-yellow-400" />
            </motion.div>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-text-primary mb-2">
              {t('favorites.empty.title') || 'Sin favoritos aún'}
            </h2>
            <p className="text-text-secondary">
              {t('favorites.empty.description') ||
                'Marca tus páginas favoritas haciendo clic en la estrella para acceder rápidamente a ellas desde aquí.'}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 text-sm text-text-secondary bg-accent/5 p-4 rounded-lg border border-accent/10">
            <Heart className="w-5 h-5 text-accent" />
            <span>Tus páginas favoritas aparecerán aquí</span>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <Star className="w-8 h-8 text-yellow-500 fill-current" />
            <h1 className="text-3xl font-bold text-text-primary">
              {t('sidebar.favorites') || 'Favoritos'}
            </h1>
          </div>
          <p className="text-text-secondary">
            {favoriteNotes.length} {favoriteNotes.length === 1 ? 'página favorita' : 'páginas favoritas'}
          </p>
        </motion.div>

        {/* Favorites Grid */}
        <div className="space-y-8">
          {Object.entries(favoritesByProject).map(([projectId, projectNotes], projectIndex) => {
            const project = getProjectInfo(projectId)
            if (!project) return null

            return (
              <motion.div
                key={projectId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: projectIndex * 0.1 }}
              >
                {/* Project Header */}
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-2xl" style={{ color: project.color }}>
                    {project.icon}
                  </span>
                  <h2 className="text-xl font-semibold text-text-primary">{project.name}</h2>
                  <span className="text-sm text-text-secondary">
                    ({projectNotes.length})
                  </span>
                </div>

                {/* Notes Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {projectNotes.map((note, noteIndex) => (
                    <motion.div
                      key={note.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3, delay: projectIndex * 0.1 + noteIndex * 0.05 }}
                      whileHover={{ scale: 1.02, y: -4 }}
                      onClick={() => handleNoteClick(note)}
                      className="group cursor-pointer bg-surface border border-border rounded-lg p-5 shadow-sm hover:shadow-md transition-all relative overflow-hidden"
                    >
                      {/* Background Gradient */}
                      <div
                        className="absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity"
                        style={{
                          background: `linear-gradient(135deg, ${project.color}20 0%, transparent 100%)`,
                        }}
                      />

                      {/* Content */}
                      <div className="relative z-10">
                        {/* Header */}
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <span className="text-2xl flex-shrink-0">{note.icon}</span>
                            <h3 className="font-semibold text-text-primary truncate">
                              {note.title || 'Sin título'}
                            </h3>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity -mr-2 -mt-1"
                            onClick={(e) => handleRemoveFavorite(note, e)}
                            title="Quitar de favoritos"
                          >
                            <Star className="w-5 h-5 text-yellow-500 fill-current hover:text-gray-400 transition-colors" />
                          </Button>
                        </div>

                        {/* Preview Content */}
                        {note.content && (
                          <div className="mb-3 text-sm text-text-secondary line-clamp-2">
                            {note.content.replace(/<[^>]*>/g, '').substring(0, 100)}
                            {note.content.length > 100 && '...'}
                          </div>
                        )}

                        {/* Footer */}
                        <div className="flex items-center justify-between text-xs text-text-secondary">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>
                              {new Date(note.updatedAt).toLocaleDateString('es-ES', {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-accent opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="font-medium">Abrir</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </div>
                        </div>

                        {/* Tags */}
                        {note.tags && note.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-3">
                            {note.tags.slice(0, 3).map((tagId) => (
                              <span
                                key={tagId}
                                className="text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent"
                              >
                                {tagId}
                              </span>
                            ))}
                            {note.tags.length > 3 && (
                              <span className="text-xs px-2 py-0.5 text-text-secondary">
                                +{note.tags.length - 3}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Favorite Star Badge */}
                      <div className="absolute top-3 right-3">
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
