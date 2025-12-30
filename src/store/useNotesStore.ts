import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { fileSystemMiddleware, disableSync, enableSync } from './fileSystemMiddleware'
import type { Note, Project, Tag, SortOption, ViewMode, PageTemplate, CustomProperty, CustomPageTemplate, TemplateExport } from '@/types/note'
import { useAppStore } from './useAppStore'

/**
 * HU-079: Helper to save templates to filesystem
 */
function saveTemplatesToFileSystem(templates: CustomPageTemplate[]): void {
  if (typeof window !== 'undefined' && window.electronAPI?.fileSystem) {
    window.electronAPI.fileSystem
      .saveTemplates(templates)
      .then((result) => {
        if (!result.success) {
          console.error('Failed to save templates:', result.error);
        }
      })
      .catch((error) => {
        console.error('Error saving templates:', error);
      });
  }
}

interface NotesState {
  // Data
  notes: Note[]
  projects: Project[]
  tags: Tag[]
  customTemplates: CustomPageTemplate[]

  // UI State
  selectedNoteId: string | null
  selectedProjectId: string | null
  searchQuery: string
  sortBy: SortOption
  viewMode: ViewMode

  // Notes actions
  addNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => void
  updateNote: (id: string, updates: Partial<Note>) => void
  deleteNote: (id: string) => void
  selectNote: (id: string | null) => void

  // Projects actions
  addProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'noteCount' | 'order' | 'isArchived'>) => string
  updateProject: (id: string, updates: Partial<Project>) => void
  deleteProject: (id: string) => void
  duplicateProject: (id: string) => string
  archiveProject: (id: string) => void
  unarchiveProject: (id: string) => void
  reorderProjects: (projectIds: string[]) => void
  selectProject: (id: string | null) => void

  // Tags actions
  addTag: (tag: Omit<Tag, 'id'>) => void
  updateTag: (id: string, updates: Partial<Tag>) => void
  deleteTag: (id: string) => void

  // UI actions
  setSearchQuery: (query: string) => void
  setSortBy: (sortBy: SortOption) => void
  setViewMode: (viewMode: ViewMode) => void

  // Utils
  getFilteredNotes: () => Note[]
  getActiveProjects: () => Project[]
  getArchivedProjects: () => Project[]
  getProjectNoteCount: (projectId: string) => number
  getProjectPages: (projectId: string, parentId?: string | null) => Note[]
  getPagesByParent: (parentId: string | null, projectId: string) => Note[]
  reorderPages: (pageIds: string[]) => void

  // Custom properties actions
  addCustomProperty: (noteId: string, property: Omit<CustomProperty, 'id'>) => void
  updateCustomProperty: (noteId: string, propertyId: string, updates: Partial<CustomProperty>) => void
  deleteCustomProperty: (noteId: string, propertyId: string) => void
  togglePropertyVisibility: (noteId: string, propertyId: string) => void

  // Variables actions (HU-028 to HU-031, HU-100, HU-101)
  addVariable: (noteId: string, variable: Omit<import('@/types/variable').Variable, 'id' | 'createdAt' | 'updatedAt' | 'history'>) => string
  updateVariable: (noteId: string, variableId: string, updates: Partial<import('@/types/variable').Variable>) => void
  deleteVariable: (noteId: string, variableId: string) => void
  duplicateVariable: (noteId: string, variableId: string) => string
  replaceVariableWithPlainText: (noteId: string, variableId: string) => number // HU-100: Returns number of replacements
  getVariableUsageCount: (noteId: string, variableId: string) => number
  exportVariables: (noteId: string) => import('@/types/variable').VariableExport
  importVariables: (noteId: string, data: import('@/types/variable').VariableExport) => void

  // Global variables actions (HU-101)
  addGlobalVariable: (projectId: string, variable: Omit<import('@/types/variable').Variable, 'id' | 'createdAt' | 'updatedAt' | 'history' | 'scope'>) => string
  updateGlobalVariable: (projectId: string, variableId: string, updates: Partial<import('@/types/variable').Variable>) => void
  deleteGlobalVariable: (projectId: string, variableId: string) => void
  duplicateGlobalVariable: (projectId: string, variableId: string) => string
  getGlobalVariables: (projectId: string) => import('@/types/variable').Variable[]
  getAllVariables: (noteId: string) => import('@/types/variable').Variable[] // Returns both local and global variables for a note

  // Page template helpers
  createPageFromTemplate: (projectId: string, template: PageTemplate, parentId?: string | null) => string
  createPageFromCustomTemplate: (projectId: string, templateId: string, parentId?: string | null) => string

  // Custom template actions (HU-045)
  addCustomTemplate: (template: Omit<CustomPageTemplate, 'id' | 'createdAt' | 'updatedAt'>) => string
  updateCustomTemplate: (id: string, updates: Partial<CustomPageTemplate>) => void
  deleteCustomTemplate: (id: string) => void
  savePageAsTemplate: (noteId: string, name: string, description: string, icon?: string) => string
  exportTemplates: (templateIds?: string[]) => TemplateExport
  importTemplates: (data: TemplateExport) => void

  // Version history actions (HU-042)
  saveVersion: (noteId: string, changeType: import('@/types/note').PageVersion['changeType'], description?: string) => void
  restoreVersion: (noteId: string, versionId: string) => void
  getVersionHistory: (noteId: string) => import('@/types/note').PageVersion[]
  deleteOldVersions: (noteId: string, keepCount?: number) => void

  // Table of Contents actions (HU-041)
  updateTocSettings: (noteId: string, settings: Partial<import('@/types/note').TocSettings>) => void
  getTocSettings: (noteId: string) => import('@/types/note').TocSettings | undefined

  // Data import actions (HU-076)
  importProjects: (projects: Project[]) => void
  importNotes: (notes: Note[]) => void
  clearAllData: () => void
}

export const useNotesStore = create<NotesState>()(
  persist(
    fileSystemMiddleware(
      (set, get) => ({
      // Initial state
      notes: [],
      projects: [],
      tags: [],
      customTemplates: [],
      selectedNoteId: null,
      selectedProjectId: null,
      searchQuery: '',
      sortBy: 'updatedAt',
      viewMode: 'grid',

      // Notes actions
      addNote: (noteData) =>
        set((state) => {
          // Calculate next order for this note
          const siblingNotes = state.notes.filter(
            (note) => note.projectId === noteData.projectId && note.parentId === (noteData.parentId || null)
          )
          const maxOrder = Math.max(0, ...siblingNotes.map((n) => n.order))

          return {
            notes: [
              ...state.notes,
              {
                ...noteData,
                id: crypto.randomUUID(),
                parentId: noteData.parentId || null,
                order: maxOrder + 1,
                icon: noteData.icon || '📄',
                relatedLinks: noteData.relatedLinks || [],
                customProperties: noteData.customProperties || [],
                variables: noteData.variables || [],
                createdAt: new Date(),
                updatedAt: new Date(),
              },
            ],
          }
        }),

      updateNote: (id, updates) => {
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id ? { ...note, ...updates, updatedAt: new Date() } : note
          ),
        }))

        // Emit save event for auto-commit
        window.dispatchEvent(new CustomEvent('note:saved', { detail: { id, updates } }))
      },

      deleteNote: (id) =>
        set((state) => {
          const note = state.notes.find((n) => n.id === id);

          // HU-080: Delete all versions for this note
          if (note && typeof window !== 'undefined' && window.electronAPI?.fileSystem) {
            window.electronAPI.fileSystem
              .deleteAllVersions(note.projectId, id)
              .catch((error) => {
                console.error('Error deleting versions:', error);
              });
          }

          return {
            notes: state.notes.filter((note) => note.id !== id),
            selectedNoteId: state.selectedNoteId === id ? null : state.selectedNoteId,
          };
        }),

      selectNote: (id) => set({ selectedNoteId: id }),

      // Projects actions
      addProject: (projectData) => {
        const newId = crypto.randomUUID()
        set((state) => {
          // Calculate next order
          const maxOrder = Math.max(0, ...state.projects.map((p) => p.order))

          return {
            projects: [
              ...state.projects,
              {
                ...projectData,
                id: newId,
                order: maxOrder + 1,
                isArchived: false,
                createdAt: new Date(),
                updatedAt: new Date(),
                noteCount: 0,
              },
            ],
          }
        })
        return newId
      },

      updateProject: (id, updates) =>
        set((state) => ({
          projects: state.projects.map((project) =>
            project.id === id ? { ...project, ...updates, updatedAt: new Date() } : project
          ),
        })),

      deleteProject: (id) =>
        set((state) => ({
          projects: state.projects.filter((project) => project.id !== id),
          selectedProjectId: state.selectedProjectId === id ? null : state.selectedProjectId,
          // También eliminar las notas del proyecto
          notes: state.notes.filter((note) => note.projectId !== id),
        })),

      duplicateProject: (id) => {
        const newId = crypto.randomUUID()
        set((state) => {
          const original = state.projects.find((p) => p.id === id)
          if (!original) return state

          const maxOrder = Math.max(0, ...state.projects.map((p) => p.order))

          return {
            projects: [
              ...state.projects,
              {
                ...original,
                id: newId,
                name: `${original.name} - Copia`,
                order: maxOrder + 1,
                createdAt: new Date(),
                updatedAt: new Date(),
                noteCount: 0,
              },
            ],
          }
        })
        return newId
      },

      archiveProject: (id) =>
        set((state) => ({
          projects: state.projects.map((project) =>
            project.id === id ? { ...project, isArchived: true, updatedAt: new Date() } : project
          ),
          selectedProjectId: state.selectedProjectId === id ? null : state.selectedProjectId,
        })),

      unarchiveProject: (id) =>
        set((state) => ({
          projects: state.projects.map((project) =>
            project.id === id ? { ...project, isArchived: false, updatedAt: new Date() } : project
          ),
        })),

      reorderProjects: (projectIds) =>
        set((state) => {
          const projectMap = new Map(state.projects.map((p) => [p.id, p]))
          return {
            projects: projectIds.map((id, index) => {
              const project = projectMap.get(id)
              return project ? { ...project, order: index } : null
            }).filter(Boolean) as Project[],
          }
        }),

      selectProject: (id) => {
        set({ selectedProjectId: id })
        // Auto-expand the selected project
        if (id) {
          const { expandProject } = useAppStore.getState()
          expandProject(id)
        }
      },

      // Tags actions
      addTag: (tagData) =>
        set((state) => ({
          tags: [
            ...state.tags,
            {
              ...tagData,
              id: crypto.randomUUID(),
            },
          ],
        })),

      updateTag: (id, updates) =>
        set((state) => ({
          tags: state.tags.map((tag) => (tag.id === id ? { ...tag, ...updates } : tag)),
        })),

      deleteTag: (id) =>
        set((state) => ({
          tags: state.tags.filter((tag) => tag.id !== id),
          // Remover el tag de todas las notas
          notes: state.notes.map((note) => ({
            ...note,
            tags: note.tags.filter((tagId) => tagId !== id),
          })),
        })),

      // UI actions
      setSearchQuery: (query) => set({ searchQuery: query }),
      setSortBy: (sortBy) => set({ sortBy }),
      setViewMode: (viewMode) => set({ viewMode }),

      // Utils
      getFilteredNotes: () => {
        const { notes, selectedProjectId, searchQuery, sortBy } = get()

        let filtered = notes

        // Filtrar por proyecto
        if (selectedProjectId) {
          filtered = filtered.filter((note) => note.projectId === selectedProjectId)
        }

        // Filtrar por búsqueda
        if (searchQuery) {
          const query = searchQuery.toLowerCase()
          filtered = filtered.filter(
            (note) =>
              note.title.toLowerCase().includes(query) || note.content.toLowerCase().includes(query)
          )
        }

        // Ordenar
        filtered.sort((a, b) => {
          switch (sortBy) {
            case 'title':
              return a.title.localeCompare(b.title)
            case 'createdAt':
              return b.createdAt.getTime() - a.createdAt.getTime()
            case 'updatedAt':
            default:
              return b.updatedAt.getTime() - a.updatedAt.getTime()
          }
        })

        return filtered
      },

      getActiveProjects: () => {
        const { projects } = get()
        return projects.filter((p) => !p.isArchived).sort((a, b) => a.order - b.order)
      },

      getArchivedProjects: () => {
        const { projects } = get()
        return projects.filter((p) => p.isArchived).sort((a, b) => a.order - b.order)
      },

      getProjectNoteCount: (projectId: string) => {
        const { notes } = get()
        return notes.filter((note) => note.projectId === projectId).length
      },

      getProjectPages: (projectId: string, parentId?: string | null) => {
        const { notes } = get()
        return notes
          .filter((note) => {
            if (note.projectId !== projectId) return false
            if (parentId === undefined) return true
            return note.parentId === parentId
          })
          .sort((a, b) => a.order - b.order)
      },

      getPagesByParent: (parentId: string | null, projectId: string) => {
        const { notes } = get()
        return notes
          .filter((note) => note.projectId === projectId && note.parentId === parentId)
          .sort((a, b) => a.order - b.order)
      },

      reorderPages: (pageIds: string[]) =>
        set((state) => {
          const noteMap = new Map(state.notes.map((n) => [n.id, n]))
          const reorderedNotes = pageIds.map((id, index) => {
            const note = noteMap.get(id)
            return note ? { ...note, order: index } : null
          }).filter(Boolean) as Note[]

          // Merge with non-reordered notes
          const reorderedIds = new Set(pageIds)
          const otherNotes = state.notes.filter((n) => !reorderedIds.has(n.id))

          return {
            notes: [...reorderedNotes, ...otherNotes],
          }
        }),

      // Custom properties actions
      addCustomProperty: (noteId: string, property: Omit<CustomProperty, 'id'>) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  customProperties: [
                    ...note.customProperties,
                    {
                      ...property,
                      id: crypto.randomUUID(),
                    },
                  ],
                  updatedAt: new Date(),
                }
              : note
          ),
        })),

      updateCustomProperty: (noteId: string, propertyId: string, updates: Partial<CustomProperty>) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  customProperties: note.customProperties.map((prop) =>
                    prop.id === propertyId ? { ...prop, ...updates } : prop
                  ),
                  updatedAt: new Date(),
                }
              : note
          ),
        })),

      deleteCustomProperty: (noteId: string, propertyId: string) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  customProperties: note.customProperties.filter((prop) => prop.id !== propertyId),
                  updatedAt: new Date(),
                }
              : note
          ),
        })),

      togglePropertyVisibility: (noteId: string, propertyId: string) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  customProperties: note.customProperties.map((prop) =>
                    prop.id === propertyId ? { ...prop, visible: !prop.visible } : prop
                  ),
                  updatedAt: new Date(),
                }
              : note
          ),
        })),

      // Variables actions (HU-028 to HU-031)
      addVariable: (noteId: string, variable) => {
        const newId = crypto.randomUUID()
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  variables: [
                    ...(note.variables || []),
                    {
                      ...variable,
                      id: newId,
                      createdAt: Date.now(),
                      updatedAt: Date.now(),
                      history: [],
                    },
                  ],
                  updatedAt: new Date(),
                }
              : note
          ),
        }))
        return newId
      },

      updateVariable: (noteId: string, variableId: string, updates) =>
        set((state) => ({
          notes: state.notes.map((note) => {
            if (note.id !== noteId) return note

            const variables = note.variables || []
            const variableIndex = variables.findIndex((v) => v.id === variableId)
            if (variableIndex === -1) return note

            const oldVariable = variables[variableIndex]
            const newVariable = { ...oldVariable, ...updates, updatedAt: Date.now() }

            // Add to history if value changed
            if (updates.value !== undefined && updates.value !== oldVariable.value) {
              const historyEntry = {
                value: oldVariable.value,
                timestamp: Date.now(),
              }
              newVariable.history = [
                historyEntry,
                ...oldVariable.history,
              ].slice(0, 10) // Keep max 10 history entries
            }

            return {
              ...note,
              variables: [
                ...variables.slice(0, variableIndex),
                newVariable,
                ...variables.slice(variableIndex + 1),
              ],
              updatedAt: new Date(),
            }
          }),
        })),

      deleteVariable: (noteId: string, variableId: string) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  variables: (note.variables || []).filter((v) => v.id !== variableId),
                  updatedAt: new Date(),
                }
              : note
          ),
        })),

      duplicateVariable: (noteId: string, variableId: string) => {
        const newId = crypto.randomUUID()
        set((state) => ({
          notes: state.notes.map((note) => {
            if (note.id !== noteId) return note

            const variables = note.variables || []
            const original = variables.find((v) => v.id === variableId)
            if (!original) return note

            return {
              ...note,
              variables: [
                ...variables,
                {
                  ...original,
                  id: newId,
                  name: `${original.name}_2`,
                  createdAt: Date.now(),
                  updatedAt: Date.now(),
                  history: [],
                },
              ],
              updatedAt: new Date(),
            }
          }),
        }))
        return newId
      },

      // HU-100: Replace variable with plain text
      replaceVariableWithPlainText: (noteId: string, variableId: string) => {
        const { notes } = get()
        const note = notes.find((n) => n.id === noteId)
        if (!note) return 0

        const variable = note.variables?.find((v) => v.id === variableId)
        if (!variable) return 0

        // Find and replace all instances of the variable in the HTML content
        // Variable nodes are rendered as: <span data-variable-id="..." data-variable-name="...">...</span>
        // We need to replace them with just the text value

        // Count replacements
        const regex = new RegExp(`data-variable-id="${variableId}"`, 'g')
        const matches = note.content.match(regex)
        const count = matches ? matches.length : 0

        if (count === 0) return 0

        // Replace all variable nodes with plain text
        // Match the entire span tag with the variable
        const replaceRegex = new RegExp(
          `<span[^>]*data-variable-id="${variableId}"[^>]*>.*?</span>`,
          'g'
        )

        const newContent = note.content.replace(replaceRegex, String(variable.value))

        set((state) => ({
          notes: state.notes.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  content: newContent,
                  updatedAt: new Date(),
                }
              : n
          ),
        }))

        return count
      },

      getVariableUsageCount: (noteId: string, variableId: string) => {
        const { notes } = get()
        const note = notes.find((n) => n.id === noteId)
        if (!note) return 0

        // Count occurrences of variable in content
        const regex = new RegExp(`data-variable-id="${variableId}"`, 'g')
        const matches = note.content.match(regex)
        return matches ? matches.length : 0
      },

      exportVariables: (noteId: string) => {
        const { notes } = get()
        const note = notes.find((n) => n.id === noteId)

        return {
          version: '1.0',
          exportedAt: Date.now(),
          variables: note?.variables || [],
        }
      },

      importVariables: (noteId: string, data) =>
        set((state) => ({
          notes: state.notes.map((note) => {
            if (note.id !== noteId) return note

            const existingVariables = note.variables || []
            const existingNames = new Set(existingVariables.map((v) => v.name))

            // Import variables, renaming duplicates
            const importedVariables = data.variables.map((v) => {
              let name = v.name
              let counter = 2
              while (existingNames.has(name)) {
                name = `${v.name}_${counter}`
                counter++
              }
              existingNames.add(name)

              return {
                ...v,
                id: crypto.randomUUID(),
                name,
                createdAt: Date.now(),
                updatedAt: Date.now(),
              }
            })

            return {
              ...note,
              variables: [...existingVariables, ...importedVariables],
              updatedAt: new Date(),
            }
          }),
        })),

      // HU-101: Global variables actions
      addGlobalVariable: (projectId: string, variable) => {
        const newId = crypto.randomUUID()
        set((state) => ({
          projects: state.projects.map((project) =>
            project.id === projectId
              ? {
                  ...project,
                  variables: [
                    ...(project.variables || []),
                    {
                      ...variable,
                      id: newId,
                      scope: 'global' as const,
                      createdAt: Date.now(),
                      updatedAt: Date.now(),
                      history: [],
                    },
                  ],
                  updatedAt: new Date(),
                }
              : project
          ),
        }))
        return newId
      },

      updateGlobalVariable: (projectId: string, variableId: string, updates) =>
        set((state) => ({
          projects: state.projects.map((project) => {
            if (project.id !== projectId) return project

            const variables = project.variables || []
            const variableIndex = variables.findIndex((v) => v.id === variableId)
            if (variableIndex === -1) return project

            const oldVariable = variables[variableIndex]
            const newVariable = { ...oldVariable, ...updates, updatedAt: Date.now() }

            // Add to history if value changed
            if (updates.value !== undefined && updates.value !== oldVariable.value) {
              const historyEntry = {
                value: oldVariable.value,
                timestamp: Date.now(),
              }

              newVariable.history = [
                historyEntry,
                ...oldVariable.history.slice(0, 9), // Keep only last 10 entries
              ]
            }

            const newVariables = [...variables]
            newVariables[variableIndex] = newVariable

            return {
              ...project,
              variables: newVariables,
              updatedAt: new Date(),
            }
          }),
        })),

      deleteGlobalVariable: (projectId: string, variableId: string) =>
        set((state) => ({
          projects: state.projects.map((project) =>
            project.id === projectId
              ? {
                  ...project,
                  variables: (project.variables || []).filter((v) => v.id !== variableId),
                  updatedAt: new Date(),
                }
              : project
          ),
        })),

      duplicateGlobalVariable: (projectId: string, variableId: string) => {
        const newId = crypto.randomUUID()
        set((state) => ({
          projects: state.projects.map((project) => {
            if (project.id !== projectId) return project

            const variables = project.variables || []
            const original = variables.find((v) => v.id === variableId)
            if (!original) return project

            return {
              ...project,
              variables: [
                ...variables,
                {
                  ...original,
                  id: newId,
                  name: `${original.name}_2`,
                  createdAt: Date.now(),
                  updatedAt: Date.now(),
                  history: [],
                },
              ],
              updatedAt: new Date(),
            }
          }),
        }))
        return newId
      },

      getGlobalVariables: (projectId: string) => {
        const { projects } = get()
        const project = projects.find((p) => p.id === projectId)
        return project?.variables || []
      },

      getAllVariables: (noteId: string) => {
        const { notes, projects } = get()
        const note = notes.find((n) => n.id === noteId)
        if (!note) return []

        const localVariables = note.variables || []
        const project = projects.find((p) => p.id === note.projectId)
        const globalVariables = project?.variables || []

        // Return local variables first, then global variables
        // This ensures local variables take precedence in case of name conflicts
        return [...localVariables, ...globalVariables]
      },

      // Page template helpers
      createPageFromTemplate: (projectId: string, template: PageTemplate, parentId?: string | null) => {
        const newId = crypto.randomUUID()
        const now = new Date()
        const dateStr = now.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })

        const templateContent: Record<PageTemplate, { title: string; content: string; icon: string; customProperties?: CustomProperty[] }> = {
          blank: {
            title: 'Sin título',
            content: '',
            icon: '📄',
          },
          'table-of-contents': {
            title: 'Tabla de Contenidos',
            content: '<h1>Tabla de Contenidos</h1><ul><li>Sección 1</li><li>Sección 2</li><li>Sección 3</li></ul>',
            icon: '📑',
          },
          meeting: {
            title: `Meeting - ${dateStr}`,
            content: `<h1>Meeting - ${dateStr}</h1><h2>📅 Fecha</h2><p>${now.toLocaleString('es-ES')}</p><h2>👥 Asistentes</h2><ul><li></li></ul><h2>📋 Agenda</h2><ul><li></li></ul><h2>📝 Notas</h2><p></p><h2>✅ Action Items</h2><ul><li></li></ul>`,
            icon: '🤝',
            customProperties: [
              { id: crypto.randomUUID(), name: 'Fecha', type: 'date', value: now, visible: true },
              { id: crypto.randomUUID(), name: 'Asistentes', type: 'text', value: '', visible: true },
            ],
          },
          'daily-journal': {
            title: dateStr,
            content: `<h1>${dateStr}</h1><h2>😊 Mood</h2><p></p><h2>🎯 Today's Goals</h2><ul><li></li></ul><h2>🙏 Grateful For</h2><ul><li></li></ul><h2>💭 Reflections</h2><p></p>`,
            icon: '📔',
            customProperties: [
              { id: crypto.randomUUID(), name: 'Mood', type: 'select', value: '', visible: true, options: ['😊 Feliz', '😐 Normal', '😔 Triste', '😤 Estresado', '🤗 Agradecido'] },
            ],
          },
          'project-plan': {
            title: 'Project Plan',
            content: `<h1>Project Plan</h1><h2>📋 Overview</h2><p></p><h2>🎯 Objectives</h2><ul><li></li></ul><h2>📅 Timeline</h2><p></p><h2>👥 Resources</h2><ul><li></li></ul><h2>⚠️ Risks</h2><ul><li></li></ul>`,
            icon: '📊',
            customProperties: [
              { id: crypto.randomUUID(), name: 'Status', type: 'select', value: 'Planning', visible: true, options: ['Planning', 'In Progress', 'On Hold', 'Completed'] },
              { id: crypto.randomUUID(), name: 'Start Date', type: 'date', value: now, visible: true },
              { id: crypto.randomUUID(), name: 'Target Date', type: 'date', value: null, visible: true },
            ],
          },
          documentation: {
            title: 'Documentation',
            content: `<h1>Documentation</h1><h2>📋 Overview</h2><p></p><h2>✨ Features</h2><ul><li></li></ul><h2>📚 API Reference</h2><p></p>`,
            icon: '📚',
          },
          'bug-report': {
            title: 'Bug Report',
            content: `<h1>Bug Report</h1><h2>📝 Title</h2><p></p><h2>📄 Description</h2><p></p><h2>🔄 Steps to Reproduce</h2><ol><li></li></ol><h2>✅ Expected Behavior</h2><p></p><h2>❌ Actual Behavior</h2><p></p><h2>💻 Environment</h2><ul><li>OS: </li><li>Browser: </li><li>Version: </li></ul>`,
            icon: '🐛',
            customProperties: [
              { id: crypto.randomUUID(), name: 'Severity', type: 'select', value: 'Medium', visible: true, options: ['Critical', 'High', 'Medium', 'Low'] },
              { id: crypto.randomUUID(), name: 'Status', type: 'select', value: 'Open', visible: true, options: ['Open', 'In Progress', 'Fixed', 'Closed'] },
              { id: crypto.randomUUID(), name: 'Reported Date', type: 'date', value: now, visible: true },
            ],
          },
          tasks: {
            title: 'Tareas',
            content: '<h1>Lista de Tareas</h1><ul><li><input type="checkbox" /> Tarea 1</li><li><input type="checkbox" /> Tarea 2</li><li><input type="checkbox" /> Tarea 3</li></ul>',
            icon: '✅',
          },
        }

        const templateData = templateContent[template]

        set((state) => {
          // Calculate next order for this note
          const siblingNotes = state.notes.filter(
            (note) => note.projectId === projectId && note.parentId === (parentId || null)
          )
          const maxOrder = Math.max(0, ...siblingNotes.map((n) => n.order))

          return {
            notes: [
              ...state.notes,
              {
                id: newId,
                title: templateData.title,
                content: templateData.content,
                projectId,
                parentId: parentId || null,
                order: maxOrder + 1,
                icon: templateData.icon,
                tags: [],
                isFavorite: false,
                isArchived: false,
                relatedLinks: [],
                customProperties: templateData.customProperties || [],
                variables: [],
                versions: [],
                createdAt: now,
                updatedAt: now,
              },
            ],
          }
        })

        return newId
      },

      createPageFromCustomTemplate: (projectId: string, templateId: string, parentId?: string | null) => {
        const { customTemplates } = get()
        const template = customTemplates.find((t) => t.id === templateId)

        if (!template) {
          console.warn('Template not found:', templateId)
          return ''
        }

        const newId = crypto.randomUUID()
        const now = new Date()

        set((state) => {
          // Calculate next order for this note
          const siblingNotes = state.notes.filter(
            (note) => note.projectId === projectId && note.parentId === (parentId || null)
          )
          const maxOrder = Math.max(0, ...siblingNotes.map((n) => n.order))

          // Clone custom properties from template
          const customProperties = (template.customProperties || []).map(prop => ({
            ...prop,
            id: crypto.randomUUID(),
          }))

          return {
            notes: [
              ...state.notes,
              {
                id: newId,
                title: template.name,
                content: template.content,
                projectId,
                parentId: parentId || null,
                order: maxOrder + 1,
                icon: template.icon,
                tags: [],
                isFavorite: false,
                isArchived: false,
                relatedLinks: [],
                customProperties,
                variables: [],
                versions: [],
                createdAt: now,
                updatedAt: now,
              },
            ],
          }
        })

        return newId
      },

      // Custom template actions (HU-045)
      addCustomTemplate: (templateData) => {
        const newId = crypto.randomUUID()
        const now = new Date()

        set((state) => {
          const newTemplates = [
            ...state.customTemplates,
            {
              ...templateData,
              id: newId,
              createdAt: now,
              updatedAt: now,
            },
          ];

          // HU-079: Save to filesystem
          saveTemplatesToFileSystem(newTemplates);

          return { customTemplates: newTemplates };
        })

        return newId
      },

      updateCustomTemplate: (id: string, updates: Partial<CustomPageTemplate>) =>
        set((state) => {
          const updatedTemplates = state.customTemplates.map((template) =>
            template.id === id
              ? { ...template, ...updates, updatedAt: new Date() }
              : template
          );

          // HU-079: Save to filesystem
          saveTemplatesToFileSystem(updatedTemplates);

          return { customTemplates: updatedTemplates };
        }),

      deleteCustomTemplate: (id: string) =>
        set((state) => {
          const filteredTemplates = state.customTemplates.filter(
            (template) => template.id !== id || template.isBuiltIn
          );

          // HU-079: Save to filesystem
          saveTemplatesToFileSystem(filteredTemplates);

          return { customTemplates: filteredTemplates };
        }),

      savePageAsTemplate: (noteId: string, name: string, description: string, icon?: string) => {
        const { notes, addCustomTemplate } = get()
        const note = notes.find((n) => n.id === noteId)

        if (!note) {
          console.warn('Note not found:', noteId)
          return ''
        }

        return addCustomTemplate({
          name,
          description,
          icon: icon || note.icon,
          content: note.content,
          isBuiltIn: false,
          customProperties: note.customProperties.map(prop => ({
            ...prop,
            id: crypto.randomUUID(), // Generate new IDs for cloned properties
          })),
        })
      },

      exportTemplates: (templateIds?: string[]) => {
        const { customTemplates } = get()

        const templatesToExport = templateIds
          ? customTemplates.filter((t) => templateIds.includes(t.id))
          : customTemplates.filter((t) => !t.isBuiltIn) // Only export custom templates by default

        return {
          version: '1.0',
          exportedAt: Date.now(),
          templates: templatesToExport,
        }
      },

      importTemplates: (data: TemplateExport) =>
        set((state) => {
          const existingNames = new Set(state.customTemplates.map((t) => t.name))
          const now = new Date()

          // Import templates, renaming duplicates
          const importedTemplates = data.templates.map((template) => {
            let name = template.name
            let counter = 2
            while (existingNames.has(name)) {
              name = `${template.name} (${counter})`
              counter++
            }
            existingNames.add(name)

            return {
              ...template,
              id: crypto.randomUUID(),
              name,
              isBuiltIn: false, // Imported templates are never built-in
              createdAt: now,
              updatedAt: now,
            }
          })

          const newTemplates = [...state.customTemplates, ...importedTemplates];

          // HU-079: Save to filesystem
          saveTemplatesToFileSystem(newTemplates);

          return {
            customTemplates: newTemplates,
          }
        }),

      // Version history actions (HU-042)
      saveVersion: (noteId: string, changeType, description) =>
        set((state) => {
          const note = state.notes.find((n) => n.id === noteId)
          if (!note) return state

          const version: import('@/types/note').PageVersion = {
            id: crypto.randomUUID(),
            content: note.content,
            timestamp: Date.now(),
            changeType,
            changeDescription: description,
          }

          // HU-080: Save version to filesystem
          if (typeof window !== 'undefined' && window.electronAPI?.fileSystem) {
            window.electronAPI.fileSystem
              .saveVersion(note.projectId, noteId, version)
              .then((result) => {
                if (result && result.success) {
                  // Cleanup old versions (keep last 10)
                  return window.electronAPI?.fileSystem.deleteOldVersions(note.projectId, noteId, 10);
                }
              })
              .catch((error) => {
                console.error('Error saving version:', error);
              });
          }

          const versions = note.versions || []
          const newVersions = [version, ...versions].slice(0, 50) // Keep max 50 versions in memory

          return {
            notes: state.notes.map((n) =>
              n.id === noteId
                ? { ...n, versions: newVersions }
                : n
            ),
          }
        }),

      restoreVersion: (noteId: string, versionId: string) =>
        set((state) => {
          const note = state.notes.find((n) => n.id === noteId)
          if (!note || !note.versions) return state

          const version = note.versions.find((v) => v.id === versionId)
          if (!version) return state

          // Save current state as a version before restoring
          const currentVersion: import('@/types/note').PageVersion = {
            id: crypto.randomUUID(),
            content: note.content,
            timestamp: Date.now(),
            changeType: 'before-destructive',
            changeDescription: 'Antes de restaurar versión',
          }

          const newVersions = [currentVersion, ...note.versions].slice(0, 50)

          return {
            notes: state.notes.map((n) =>
              n.id === noteId
                ? { ...n, content: version.content, versions: newVersions, updatedAt: new Date() }
                : n
            ),
          }
        }),

      getVersionHistory: (noteId: string) => {
        const { notes } = get()
        const note = notes.find((n) => n.id === noteId)
        return note?.versions || []
      },

      deleteOldVersions: (noteId: string, keepCount = 50) =>
        set((state) => {
          const note = state.notes.find((n) => n.id === noteId);

          // HU-080: Delete old versions from filesystem
          if (note && typeof window !== 'undefined' && window.electronAPI?.fileSystem) {
            window.electronAPI.fileSystem
              .deleteOldVersions(note.projectId, noteId, keepCount)
              .catch((error) => {
                console.error('Error deleting old versions:', error);
              });
          }

          return {
            notes: state.notes.map((note) =>
              note.id === noteId
                ? { ...note, versions: (note.versions || []).slice(0, keepCount) }
                : note
            ),
          };
        }),

      // Table of Contents actions (HU-041)
      updateTocSettings: (noteId: string, settings) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  tocSettings: {
                    ...(note.tocSettings || {
                      enabled: false,
                      maxLevel: 3,
                      style: 'list',
                      position: 'sidebar',
                    }),
                    ...settings,
                  },
                  updatedAt: new Date(),
                }
              : note
          ),
        })),

      getTocSettings: (noteId: string) => {
        const { notes } = get()
        const note = notes.find((n) => n.id === noteId)
        return note?.tocSettings
      },

      // Data import actions (HU-076)
      importProjects: (projects: Project[]) => {
        // Disable sync during import to avoid writing back to filesystem
        disableSync()
        set(() => ({
          projects: projects,
        }))
        // Re-enable sync after a short delay
        setTimeout(() => enableSync(), 100)
      },

      importNotes: (notes: Note[]) => {
        // Disable sync during import to avoid writing back to filesystem
        disableSync()
        set(() => ({
          notes: notes,
        }))
        // Re-enable sync after a short delay
        setTimeout(() => enableSync(), 100)
      },

      clearAllData: () =>
        set(() => ({
          notes: [],
          projects: [],
          tags: [],
          customTemplates: [],
          selectedNoteId: null,
          selectedProjectId: null,
        })),
      })
    ),
    {
      name: 'notes-storage',
    }
  )
)
