/**
 * HU-068: Git Commit History with Timeline and Advanced Features
 * Shows commit history with search, filtering, and detailed views
 */

import { useEffect, useState, useMemo } from 'react';
import { useGit } from '@/hooks/useGit';
import {
  GitCommit as GitCommitIcon,
  User,
  Calendar,
  Loader2,
  History,
  Search,
  Filter,
  BarChart3,
  X,
  GitBranch,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { CommitDetailsModal } from './CommitDetailsModal';
import type { GitCommit, CommitStats } from '@/types/git';
import { useWorkspace } from '@/contexts/WorkspaceProvider';
import { useNotesStore } from '@/store/useNotesStore';

type ViewMode = 'timeline' | 'stats';

export function HistoryTab() {
  const { workspacePath } = useWorkspace();
  const selectedProjectId = useNotesStore((state) => state.selectedProjectId);
  const projectPath = useMemo(() => {
    if (!workspacePath || !selectedProjectId) return null;
    return `${workspacePath}/Proyectos/${selectedProjectId}`;
  }, [workspacePath, selectedProjectId]);

  const { commits, isLoading, getCommits, isRepo } = useGit();

  const [viewMode, setViewMode] = useState<ViewMode>('timeline');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [authorFilter, setAuthorFilter] = useState('');
  const [selectedCommit, setSelectedCommit] = useState<string | null>(null);
  const [stats, setStats] = useState<CommitStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [cherryPickingHash, setCherryPickingHash] = useState<string | null>(null);

  useEffect(() => {
    if (isRepo) {
      getCommits(50);
    }
  }, [isRepo]);

  // Load statistics when switching to stats view
  useEffect(() => {
    if (viewMode === 'stats' && !stats && projectPath) {
      loadStats();
    }
  }, [viewMode, stats, projectPath]);

  const loadStats = async () => {
    if (!projectPath) return;
    setLoadingStats(true);
    try {
      const result = await window.electronAPI?.git.getCommitStats(projectPath);
      if (result?.success && result.data) {
        setStats(result.data);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoadingStats(false);
    }
  };

  // Filter commits based on search and filters
  const filteredCommits = useMemo(() => {
    if (!commits) return [];

    let filtered = commits;

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (commit) =>
          commit.message.toLowerCase().includes(query) ||
          commit.author.toLowerCase().includes(query) ||
          commit.hash.toLowerCase().includes(query)
      );
    }

    // Author filter
    if (authorFilter) {
      filtered = filtered.filter((commit) =>
        commit.author.toLowerCase().includes(authorFilter.toLowerCase())
      );
    }

    return filtered;
  }, [commits, searchQuery, authorFilter]);

  // Get unique authors for filter
  const authors = useMemo(() => {
    if (!commits) return [];
    const uniqueAuthors = new Set(commits.map((c) => c.author));
    return Array.from(uniqueAuthors);
  }, [commits]);

  // Group commits by date
  const groupedCommits = useMemo(() => {
    const groups: { [key: string]: GitCommit[] } = {};

    filteredCommits.forEach((commit) => {
      const date = new Date(commit.date);
      const key = format(date, 'yyyy-MM-dd');
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(commit);
    });

    return groups;
  }, [filteredCommits]);

  const formatDateGroup = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return 'Hoy';
    } else if (diffInHours < 48) {
      return 'Ayer';
    } else if (diffInHours < 168) {
      return format(date, "EEEE d 'de' MMMM", { locale: es });
    } else {
      return format(date, "d 'de' MMMM 'de' yyyy", { locale: es });
    }
  };

  const formatCommitTime = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return formatDistanceToNow(date, { addSuffix: true, locale: es });
    } catch {
      return dateString;
    }
  };

  const handleRefresh = () => {
    getCommits(50);
    if (viewMode === 'stats') {
      setStats(null);
      loadStats();
    }
  };

  // HU-096: Cherry-pick handler
  const handleCherryPick = async (hash: string, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent opening commit details

    if (!projectPath) return;

    const confirmed = confirm(
      `¿Estás seguro de que quieres aplicar los cambios de este commit a la rama actual?\n\nHash: ${hash.substring(0, 7)}`
    );

    if (!confirmed) return;

    setCherryPickingHash(hash);
    try {
      const result = await window.electronAPI?.git.cherryPick(projectPath, hash);

      if (result?.success) {
        // Check for conflicts
        const statusResult = await window.electronAPI?.git.getStatus(projectPath);
        if (statusResult?.status?.conflicts && statusResult.status.conflicts > 0) {
          alert(`Cherry-pick completado pero hay ${statusResult.status.conflicts} conflictos por resolver.`);
        } else {
          alert('Cherry-pick aplicado exitosamente');
        }
        await getCommits(50);
      } else {
        alert(`Error al hacer cherry-pick: ${result?.error || 'Error desconocido'}`);
      }
    } catch (error) {
      console.error('Error doing cherry-pick:', error);
      alert('Ocurrió un error al hacer cherry-pick');
    } finally {
      setCherryPickingHash(null);
    }
  };

  if (isLoading && !commits) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!commits || commits.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-6">
        <History className="w-12 h-12 text-muted-foreground mb-4" />
        <p className="text-sm font-medium text-muted-foreground mb-1">
          No hay commits
        </p>
        <p className="text-xs text-muted-foreground text-center">
          El historial de commits aparecerá aquí
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header with search and view toggle */}
      <div className="p-4 border-b border-border space-y-3">
        {/* View mode toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('timeline')}
            className={cn(
              'flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
              viewMode === 'timeline'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/50'
            )}
          >
            <History className="w-4 h-4 inline-block mr-2" />
            Timeline
          </button>
          <button
            onClick={() => setViewMode('stats')}
            className={cn(
              'flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
              viewMode === 'stats'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/50'
            )}
          >
            <BarChart3 className="w-4 h-4 inline-block mr-2" />
            Estadísticas
          </button>
        </div>

        {/* Search and filters (only in timeline mode) */}
        {viewMode === 'timeline' && (
          <>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Buscar en commits..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2 bg-accent/50 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Filters */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={cn(
                'w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors',
                showFilters || authorFilter
                  ? 'bg-accent text-foreground'
                  : 'bg-accent/50 text-muted-foreground hover:bg-accent/70'
              )}
            >
              <Filter className="w-4 h-4" />
              Filtros
              {authorFilter && (
                <span className="ml-1 px-2 py-0.5 bg-accent rounded text-xs">
                  1
                </span>
              )}
            </button>

            {showFilters && (
              <div className="p-3 bg-accent/30 rounded-lg space-y-2">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Autor
                  </label>
                  <select
                    value={authorFilter}
                    onChange={(e) => setAuthorFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="">Todos los autores</option>
                    {authors.map((author) => (
                      <option key={author} value={author}>
                        {author}
                      </option>
                    ))}
                  </select>
                </div>

                {authorFilter && (
                  <button
                    onClick={() => setAuthorFilter('')}
                    className="w-full px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Limpiar filtros
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {viewMode === 'timeline' ? (
          <div className="p-4">
            {Object.keys(groupedCommits).length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground">
                  No se encontraron commits
                </p>
              </div>
            ) : (
              Object.entries(groupedCommits).map(([dateKey, dateCommits]) => (
                <div key={dateKey} className="mb-6">
                  {/* Date header */}
                  <div className="sticky top-0 bg-background/95 backdrop-blur-sm z-10 mb-3 pb-2 border-b border-border">
                    <h3 className="text-sm font-semibold text-muted-foreground">
                      {formatDateGroup(dateKey)}
                    </h3>
                  </div>

                  {/* Timeline */}
                  <div className="relative">
                    {/* Timeline line */}
                    <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-border" />

                    {/* Commits */}
                    <div className="space-y-3">
                      {dateCommits.map((commit, index) => (
                        <div
                          key={commit.hash}
                          className="relative pl-8 group"
                        >
                          {/* Timeline dot */}
                          <div
                            className={cn(
                              'absolute left-0 top-2 w-4 h-4 rounded-full border-2 bg-background transition-colors',
                              index === 0 && dateKey === Object.keys(groupedCommits)[0]
                                ? 'border-accent bg-accent'
                                : 'border-border group-hover:border-accent'
                            )}
                          />

                          {/* Commit card */}
                          <div
                            onClick={() => setSelectedCommit(commit.hash)}
                            className={cn(
                              'group/card p-3 rounded-lg border border-border hover:bg-accent/20 transition-colors cursor-pointer',
                              index === 0 && dateKey === Object.keys(groupedCommits)[0] && 'bg-accent/10'
                            )}
                          >
                            {/* Commit message */}
                            <div className="flex items-start gap-2 mb-2">
                              <GitCommitIcon className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                              <p className="text-sm font-medium line-clamp-2 break-words flex-1">
                                {commit.message}
                              </p>
                              {/* HU-096: Cherry-pick button */}
                              <button
                                onClick={(e) => handleCherryPick(commit.hash, e)}
                                disabled={cherryPickingHash !== null}
                                className={cn(
                                  'flex-shrink-0 p-1.5 rounded opacity-0 group-hover/card:opacity-100 transition-opacity',
                                  'hover:bg-accent/30 text-accent',
                                  'disabled:opacity-50 disabled:cursor-not-allowed'
                                )}
                                title="Cherry-pick este commit"
                              >
                                {cherryPickingHash === commit.hash ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <GitBranch className="w-4 h-4" />
                                )}
                              </button>
                            </div>

                            {/* Commit metadata */}
                            <div className="ml-6 space-y-1">
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <User className="w-3 h-3" />
                                <span>{commit.author}</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Calendar className="w-3 h-3" />
                                <span>{formatCommitTime(commit.date)}</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs">
                                <code className="px-1.5 py-0.5 bg-accent/20 rounded text-[10px] font-mono">
                                  {commit.hash.substring(0, 7)}
                                </code>
                                {index === 0 && dateKey === Object.keys(groupedCommits)[0] && (
                                  <span className="px-1.5 py-0.5 bg-green-500/20 text-green-600 dark:text-green-400 rounded text-[10px] font-medium">
                                    HEAD
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}

            {/* Load more button */}
            {filteredCommits.length >= 50 && (
              <button
                onClick={() => getCommits(filteredCommits.length + 50)}
                className="w-full mt-4 px-4 py-2 text-sm text-muted-foreground hover:bg-accent/50 rounded-lg transition-colors"
              >
                Cargar más
              </button>
            )}
          </div>
        ) : (
          // Statistics view
          <div className="p-4 space-y-6">
            {loadingStats ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : stats ? (
              <>
                {/* Overview */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-accent/10 rounded-lg border border-border">
                    <p className="text-sm text-muted-foreground mb-1">
                      Total de commits
                    </p>
                    <p className="text-2xl font-bold">{stats.totalCommits}</p>
                  </div>
                  <div className="p-4 bg-accent/10 rounded-lg border border-border">
                    <p className="text-sm text-muted-foreground mb-1">
                      Contribuidores
                    </p>
                    <p className="text-2xl font-bold">{stats.authorStats.length}</p>
                  </div>
                </div>

                {/* Author statistics */}
                {stats.authorStats.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-3">
                      Contribuciones por autor
                    </h3>
                    <div className="space-y-2">
                      {stats.authorStats.slice(0, 5).map((authorStat, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-3 p-3 bg-accent/5 rounded-lg border border-border"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              {authorStat.author}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {authorStat.email}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold">
                              {authorStat.commits}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              commits
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Activity by month */}
                {stats.activityByMonth.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-3">
                      Actividad por mes (últimos 12 meses)
                    </h3>
                    <div className="space-y-2">
                      {stats.activityByMonth.slice(0, 12).map((activity, index) => {
                        const maxCommits = Math.max(...stats.activityByMonth.map(a => a.commits));
                        const percentage = (activity.commits / maxCommits) * 100;

                        return (
                          <div key={index} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">
                                {activity.month}
                              </span>
                              <span className="font-medium">
                                {activity.commits} commits
                              </span>
                            </div>
                            <div className="h-2 bg-accent/20 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-accent rounded-full transition-all"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Most changed files */}
                {stats.mostChangedFiles.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-3">
                      Archivos más modificados
                    </h3>
                    <div className="space-y-2">
                      {stats.mostChangedFiles.slice(0, 10).map((file, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 bg-accent/5 rounded border border-border"
                        >
                          <p className="text-xs font-mono truncate flex-1 mr-2">
                            {file.path}
                          </p>
                          <span className="text-xs font-medium text-muted-foreground">
                            {file.changes} cambios
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground">
                  No hay estadísticas disponibles
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Commit Details Modal */}
      {selectedCommit && projectPath && (
        <CommitDetailsModal
          projectPath={projectPath}
          commitHash={selectedCommit}
          isOpen={!!selectedCommit}
          onClose={() => setSelectedCommit(null)}
          onRefresh={handleRefresh}
        />
      )}
    </div>
  );
}
