import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import { useResponsive } from '@/hooks/useResponsive'
import { useGit } from '@/hooks/useGit'
import { Button } from '@/components/ui/Button'
import { ProjectContextMenu } from '@/components/projects/ProjectContextMenu'
import { PagesList } from '@/components/pages/PagesList'
import { fadeVariants, collapseVariants, getAnimationDuration, animationDuration } from '@/lib/animations'
import {
  Home,
  Star,
  Settings,
  Plus,
  FileText,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  MoreHorizontal,
  X,
  GitBranch,
  AlertCircle,
  GripVertical,
} from 'lucide-react'
import { getProjectBadgeText, getProjectBadgeTooltip } from '@/utils/gitStatusUtils'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Project } from '@/types/note'

export function Sidebar() {
  const { t } = useTranslation()
  const { isMobile } = useResponsive()
  const {
    sidebarOpen,
    setSidebarOpen,
    setShowCreateProjectModal,
    newlyCreatedProjectId,
    setSidebarSearchOpen,
    setShowSettingsModal,
    toggleGitPanel,
    gitPanelOpen,
    expandedProjectIds,
    toggleProjectExpansion,
    favoritesViewActive,
    setFavoritesViewActive,
  } = useAppStore()
  const {
    getActiveProjects,
    getArchivedProjects,
    selectProject,
    selectedProjectId,
    reorderProjects,
  } = useNotesStore()

  const [isCollapsed, setIsCollapsed] = useState(false)
  const [showArchived, setShowArchived] = useState(false)

  const activeProjects = getActiveProjects()
  const archivedProjects = getArchivedProjects()

  // HU-067 & HU-073: Git integration
  const { isRepo, totalChanges, hasUncommittedChanges } = useGit({ autoRefresh: true })

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = (event: any) => {
    const { active, over } = event

    if (active.id !== over?.id) {
      const oldIndex = activeProjects.findIndex((p) => p.id === active.id)
      const newIndex = activeProjects.findIndex((p) => p.id === over.id)

      if (oldIndex !== -1 && newIndex !== -1) {
        const reordered = arrayMove(activeProjects, oldIndex, newIndex)
        reorderProjects([...reordered.map((p) => p.id), ...archivedProjects.map((p) => p.id)])
      }
    }
  }

  if (!sidebarOpen && !isMobile) {
    return null
  }

  // HU-032 & HU-034: Mobile drawer overlay behavior
  return (
    <>
      {/* Mobile overlay backdrop */}
      {isMobile && sidebarOpen && (
        <motion.div
          initial="hidden"
          animate="visible"
          exit="hidden"
          variants={fadeVariants}
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <motion.aside
        initial={{ x: isMobile ? -300 : 0 }}
        animate={{
          x: isMobile && !sidebarOpen ? -300 : 0,
          width: isCollapsed && !isMobile ? 60 : isMobile ? '85%' : 280
        }}
        exit={{ x: -300 }}
        transition={{
          duration: getAnimationDuration(animationDuration.normal) / 1000,
          ease: [0.4, 0, 0.2, 1]
        }}
        className={`h-full bg-surface/98 backdrop-blur-md border-r border-border flex flex-col shadow-2xl ${
          isMobile ? 'fixed left-0 top-0 z-50 max-w-[320px] h-screen' : 'relative bg-surface'
        }`}
      >
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        {!isCollapsed && <h1 className="text-xl font-bold text-text-primary">{t('app.name')}</h1>}
        <div className="flex items-center gap-2">
          {/* HU-034: Mobile close button */}
          {isMobile && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(false)}
              title={t('sidebar.close')}
            >
              <X className="w-5 h-5" />
            </Button>
          )}
          {/* Desktop collapse button */}
          {!isMobile && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsCollapsed(!isCollapsed)}
              title={isCollapsed ? t('sidebar.expand') : t('sidebar.collapse')}
            >
              {isCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
            </Button>
          )}
        </div>
      </div>

      {/* Search Button */}
      {!isCollapsed && (
        <div className="p-4">
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={() => setSidebarSearchOpen(true)}
          >
            <Search className="w-4 h-4" />
            <span className="text-text-secondary">{t('sidebar.search')}</span>
            <kbd className="ml-auto px-2 py-1 text-xs bg-background border border-border rounded">
              {navigator.platform.includes('Mac') ? '⌘K' : 'Ctrl+K'}
            </kbd>
          </Button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-4 pb-24 md:pb-4 space-y-2 overflow-y-auto">
        <NavItem
          icon={<Home className="w-5 h-5" />}
          label={t('sidebar.home')}
          active={!favoritesViewActive && !selectedProjectId}
          collapsed={isCollapsed}
          onClick={() => {
            // Clear selection and scroll to top
            selectProject('')
            setFavoritesViewActive(false)
            window.scrollTo({ top: 0, behavior: 'smooth' })
            if (isMobile) setSidebarOpen(false)
          }}
        />
        <NavItem
          icon={<Star className="w-5 h-5" />}
          label={t('sidebar.favorites')}
          active={favoritesViewActive}
          collapsed={isCollapsed}
          onClick={() => {
            // Clear project selection and show favorites view
            selectProject('')
            setFavoritesViewActive(true)
            window.scrollTo({ top: 0, behavior: 'smooth' })
            if (isMobile) setSidebarOpen(false)
          }}
        />

        {/* Active Projects Section */}
        <div className="pt-6">
          <div className="flex items-center justify-between mb-2">
            {!isCollapsed && (
              <h2 className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                {t('sidebar.projects')}
              </h2>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setShowCreateProjectModal(true)}
              title={t('sidebar.newProject')}
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={activeProjects.map((p) => p.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {activeProjects.map((project) => (
                  <div
                    key={project.id}
                    className={`rounded-lg border border-border/50 bg-accent/5 p-2 transition-all ${
                      selectedProjectId === project.id ? 'ring-1 ring-accent/20 bg-accent/10' : ''
                    }`}
                  >
                    <SortableProjectItem
                      project={project}
                      isCollapsed={isCollapsed}
                      isActive={selectedProjectId === project.id}
                      isNewlyCreated={newlyCreatedProjectId === project.id}
                      onSelect={() => {
                        selectProject(project.id)
                        setFavoritesViewActive(false)
                      }}
                    />
                    {/* Show pages list when project is expanded and sidebar is not collapsed */}
                    {expandedProjectIds.includes(project.id) && !isCollapsed && (
                      <motion.div
                        initial="collapsed"
                        animate="expanded"
                        exit="collapsed"
                        variants={collapseVariants}
                        className="mt-1"
                      >
                        <PagesList projectId={project.id} />
                      </motion.div>
                    )}
                  </div>
                ))}

                {activeProjects.length === 0 && !isCollapsed && (
                  <p className="text-sm text-text-secondary px-3 py-2">{t('projects.empty')}</p>
                )}
              </div>
            </SortableContext>
          </DndContext>
        </div>

        {/* Archived Projects Section */}
        {archivedProjects.length > 0 && !isCollapsed && (
          <div className="pt-6">
            <button
              onClick={() => setShowArchived(!showArchived)}
              className="w-full flex items-center justify-between mb-2 px-1 py-1 rounded hover:bg-border/50 transition-colors"
            >
              <h2 className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                {t('sidebar.archived')} ({archivedProjects.length})
              </h2>
              <ChevronDown
                className={`w-4 h-4 text-text-secondary transition-transform ${
                  showArchived ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {showArchived && (
                <motion.div
                  initial="collapsed"
                  animate="expanded"
                  exit="collapsed"
                  variants={collapseVariants}
                  className="space-y-3 overflow-hidden"
                >
                  {archivedProjects.map((project) => (
                    <div
                      key={project.id}
                      className="rounded-lg border border-border/50 bg-accent/5 p-2 transition-all opacity-60"
                    >
                      <ProjectItem
                        project={project}
                        isCollapsed={isCollapsed}
                        isActive={selectedProjectId === project.id}
                        isNewlyCreated={false}
                        onSelect={() => {
                          selectProject(project.id)
                          setFavoritesViewActive(false)
                        }}
                      />
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-border space-y-2">
        {!isCollapsed ? (
          <>
            {/* HU-067: Git toggle button - only show if Git repo */}
            {isRepo && (
              <button
                onClick={toggleGitPanel}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors relative ${
                  gitPanelOpen
                    ? 'bg-accent/10 text-accent'
                    : 'text-text-primary hover:bg-accent/5'
                }`}
              >
                <GitBranch className="w-5 h-5" />
                <span>Git</span>
                {hasUncommittedChanges && (
                  <span className="ml-auto flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                    <span className="text-xs px-1.5 py-0.5 rounded-full bg-orange-500/20 text-orange-600 dark:text-orange-400">
                      {totalChanges}
                    </span>
                  </span>
                )}
              </button>
            )}
            <NavItem
              icon={<Settings className="w-5 h-5" />}
              label={t('sidebar.settings')}
              collapsed={isCollapsed}
              onClick={() => setShowSettingsModal(true)}
            />
          </>
        ) : (
          <>
            {/* HU-067: Git toggle button - collapsed state */}
            {isRepo && (
              <button
                onClick={toggleGitPanel}
                title="Git"
                className={`w-full flex items-center justify-center p-2 rounded-md transition-colors relative ${
                  gitPanelOpen ? 'bg-accent/10 text-accent' : 'text-text-primary hover:bg-border/50'
                }`}
              >
                <GitBranch className="w-5 h-5" />
                {hasUncommittedChanges && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                )}
              </button>
            )}
            <Button variant="ghost" size="icon" className="w-full" onClick={() => setShowSettingsModal(true)}>
              <Settings className="w-5 h-5" />
            </Button>
          </>
        )}
      </div>
    </motion.aside>
    </>
  )
}

interface NavItemProps {
  icon: React.ReactNode
  label: string
  active?: boolean
  collapsed?: boolean
  onClick?: () => void
}

function NavItem({ icon, label, active = false, collapsed = false, onClick }: NavItemProps) {
  if (collapsed) {
    return (
      <button
        onClick={onClick}
        className={`w-full flex items-center justify-center p-2 rounded-md transition-colors ${
          active ? 'bg-accent/10 text-accent' : 'text-text-primary hover:bg-border/50'
        }`}
        title={label}
      >
        {icon}
      </button>
    )
  }

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
        active
          ? 'bg-accent/10 text-accent border-l-3 border-accent'
          : 'text-text-primary hover:bg-accent/5 hover:text-text-primary'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

interface ProjectItemProps {
  project: Project
  isCollapsed: boolean
  isActive: boolean
  isNewlyCreated: boolean
  onSelect: () => void
}

function SortableProjectItem({ project, isCollapsed, isActive, isNewlyCreated, onSelect }: ProjectItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: project.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div ref={setNodeRef} style={style}>
      <ProjectItem
        project={project}
        isCollapsed={isCollapsed}
        isActive={isActive}
        isNewlyCreated={isNewlyCreated}
        onSelect={onSelect}
        dragListeners={listeners}
        dragAttributes={attributes}
      />
    </div>
  )
}

function ProjectItem({
  project,
  isCollapsed,
  isActive,
  isNewlyCreated,
  onSelect,
  dragListeners,
  dragAttributes,
}: ProjectItemProps & { dragListeners?: any; dragAttributes?: any }) {
  // Get expansion state
  const { expandedProjectIds, toggleProjectExpansion } = useAppStore()
  const isExpanded = expandedProjectIds.includes(project.id)

  // HU-073: Get Git status for badge display
  const { isRepo, totalChanges, status } = useGit({ autoRefresh: true })

  // Calculate badge info
  const badgeText = isRepo && status
    ? getProjectBadgeText(
        totalChanges,
        status.ahead || 0,
        status.behind || 0,
        (status.conflicts || 0) > 0
      )
    : ''

  const badgeTooltip = isRepo && status
    ? getProjectBadgeTooltip(
        totalChanges,
        status.ahead || 0,
        status.behind || 0,
        (status.conflicts || 0) > 0
      )
    : ''

  const hasConflicts = status && (status.conflicts || 0) > 0

  if (isCollapsed) {
    return (
      <button
        onClick={onSelect}
        className={`relative w-full flex items-center justify-center p-2 rounded-md transition-colors ${
          isActive ? 'bg-accent/10 ring-2 ring-accent' : 'hover:bg-border/50'
        }`}
        title={`${project.name}${badgeTooltip ? ` - ${badgeTooltip}` : ''}`}
      >
        <span className="text-xl" style={{ color: project.color }}>
          {project.icon}
        </span>
        {/* HU-073: Git Badge for collapsed view */}
        {isRepo && badgeText && (
          <span
            className={`absolute -top-1 -right-1 flex items-center justify-center min-w-[16px] h-4 px-1 text-[10px] font-medium rounded-full ${
              hasConflicts
                ? 'bg-red-500 text-white'
                : totalChanges > 0
                ? 'bg-orange-500 text-white'
                : 'bg-blue-500 text-white'
            }`}
          >
            {badgeText}
          </span>
        )}
      </button>
    )
  }

  return (
    <div className="relative group">
      <div
        role="button"
        tabIndex={0}
        onClick={() => toggleProjectExpansion(project.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            toggleProjectExpansion(project.id)
          }
        }}
        className={`w-full flex items-center gap-2 px-2 py-2 rounded-md text-sm font-medium transition-all cursor-pointer ${
          isActive
            ? 'bg-accent/10 text-accent'
            : 'text-text-primary hover:bg-accent/5'
        }`}
      >
        {/* Drag handle - small grip icon on the left */}
        <div
          {...dragListeners}
          {...dragAttributes}
          className="flex-shrink-0 cursor-grab active:cursor-grabbing p-0.5 hover:bg-accent/10 rounded transition-colors opacity-0 group-hover:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-3 h-3 text-text-secondary" />
        </div>

        {/* Expand/Collapse chevron */}
        <div className="flex-shrink-0 p-0.5">
          <ChevronRight
            className={`w-4 h-4 transition-transform duration-200 ${
              isExpanded ? 'rotate-90' : ''
            }`}
          />
        </div>

        {/* Project icon */}
        <span className="text-lg flex-shrink-0" style={{ color: project.color }}>
          {project.icon}
        </span>

        {/* Project name - clicking selects the project */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onSelect()
          }}
          className={`flex-1 truncate text-left font-medium transition-colors ${
            isActive ? 'text-accent' : 'hover:text-accent'
          }`}
        >
          {project.name}
        </button>

        {/* HU-073: Git Badge for expanded view */}
        {isRepo && badgeText && (
          <span
            className={`flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-medium rounded-full transition-opacity ${
              hasConflicts
                ? 'bg-red-500/20 text-red-600 dark:text-red-400'
                : totalChanges > 0
                ? 'bg-orange-500/20 text-orange-600 dark:text-orange-400'
                : 'bg-blue-500/20 text-blue-600 dark:text-blue-400'
            }`}
            title={badgeTooltip}
          >
            {hasConflicts && <AlertCircle className="w-3 h-3 mr-0.5" />}
            {badgeText}
          </span>
        )}

        {/* Context menu button */}
        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <ProjectContextMenu project={project}>
            <button
              type="button"
              className="p-1 hover:bg-accent/10 rounded transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </ProjectContextMenu>
        </div>
      </div>

      {/* Active indicator bar */}
      {isActive && (
        <div className="absolute left-0 top-1 bottom-1 w-1 bg-accent rounded-r-full" />
      )}
    </div>
  )
}
