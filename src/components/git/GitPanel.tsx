/**
 * HU-067/070/071: Git Control Panel
 * Main Git panel component with tabs for Changes, History, Branches, and Remote
 */

import { useState, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useNotesStore } from '@/store/useNotesStore';
import { useWorkspace } from '@/contexts/WorkspaceProvider';
import { useGit } from '@/hooks/useGit';
import { useAutoCommit } from '@/hooks/useAutoCommit';
import {
  X,
  GitBranch,
  History,
  FileEdit,
  AlertCircle,
  Loader2,
  GitFork,
  Cloud,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { ChangesTab } from './ChangesTab';
import { HistoryTab } from './HistoryTab';
import { BranchesTab } from './BranchesTab';
import { RemoteTab } from './RemoteTab';
import { ConflictResolutionModal } from './ConflictResolutionModal';
import GitSettingsModal from './GitSettingsModal';
import type { GitProjectConfig } from '@/types/git';

export function GitPanel() {
  const { gitPanelOpen, gitPanelActiveTab, setGitPanelOpen, setGitPanelActiveTab } = useAppStore();
  const { selectedProjectId, projects, updateProject } = useNotesStore();
  const { workspacePath } = useWorkspace();
  const { isRepo, isLoading, error, status, totalChanges, hasUncommittedChanges, isMergeInProgress, refresh } = useGit();
  const [showConflictModal, setShowConflictModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const currentProject = projects.find((p) => p.id === selectedProjectId);
  const projectName = currentProject?.name || 'Unknown Project';

  // Auto-commit integration
  const projectPath = workspacePath && selectedProjectId
    ? `${workspacePath}/Proyectos/${selectedProjectId}`
    : '';

  useAutoCommit({
    enabled: !!isRepo && !!projectPath,
    projectPath,
    config: currentProject?.gitConfig || null,
  });

  // Check for merge conflicts on mount and when status changes
  useEffect(() => {
    const checkMergeStatus = async () => {
      const mergeInProgress = await isMergeInProgress();
      if (mergeInProgress) {
        setShowConflictModal(true);
      }
    };

    if (isRepo && !isLoading) {
      checkMergeStatus();
    }
  }, [isRepo, isLoading, status]);

  if (!gitPanelOpen) return null;

  // Don't show panel if not a Git repository
  if (!isRepo && !isLoading) {
    return (
      <AnimatePresence>
        <motion.div
          initial={{ x: 400 }}
          animate={{ x: 0 }}
          exit={{ x: 400 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="fixed right-0 top-0 h-full w-80 bg-background border-l border-border shadow-lg z-40 flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-muted-foreground" />
              <h2 className="font-semibold text-lg">Git</h2>
            </div>
            <button
              onClick={() => setGitPanelOpen(false)}
              className="p-1 hover:bg-accent rounded-md transition-colors"
              aria-label="Close Git panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Not a repo message */}
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="text-center">
              <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-2">
                Este proyecto no tiene Git inicializado
              </p>
              <p className="text-sm text-muted-foreground">
                Inicializa Git para comenzar a usar control de versiones
              </p>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 400 }}
        animate={{ x: 0 }}
        exit={{ x: 400 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed right-0 top-0 h-full w-96 bg-background border-l border-border shadow-lg z-40 flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-accent" />
            <h2 className="font-semibold text-lg">Git</h2>
            {hasUncommittedChanges && (
              <span className="px-2 py-0.5 text-xs rounded-full bg-orange-500/20 text-orange-600 dark:text-orange-400">
                {totalChanges}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowSettingsModal(true)}
              className="p-1 hover:bg-accent rounded-md transition-colors"
              aria-label="Git settings"
              title="Git Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              onClick={() => setGitPanelOpen(false)}
              className="p-1 hover:bg-accent rounded-md transition-colors"
              aria-label="Close Git panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border">
          <button
            onClick={() => setGitPanelActiveTab('changes')}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors',
              'hover:bg-accent/50',
              gitPanelActiveTab === 'changes'
                ? 'border-b-2 border-accent text-accent'
                : 'text-muted-foreground'
            )}
          >
            <FileEdit className="w-4 h-4" />
            Changes
            {totalChanges > 0 && (
              <span className={cn(
                "px-1.5 py-0.5 text-xs rounded-full",
                status?.conflicts && status.conflicts > 0
                  ? "bg-red-500/20 text-red-600 dark:text-red-400"
                  : "bg-accent/20 text-accent"
              )}>
                {totalChanges}
              </span>
            )}
          </button>

          <button
            onClick={() => setGitPanelActiveTab('history')}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors',
              'hover:bg-accent/50',
              gitPanelActiveTab === 'history'
                ? 'border-b-2 border-accent text-accent'
                : 'text-muted-foreground'
            )}
          >
            <History className="w-4 h-4" />
            History
          </button>

          <button
            onClick={() => setGitPanelActiveTab('branches')}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors',
              'hover:bg-accent/50',
              gitPanelActiveTab === 'branches'
                ? 'border-b-2 border-accent text-accent'
                : 'text-muted-foreground'
            )}
          >
            <GitFork className="w-4 h-4" />
            Branches
          </button>

          <button
            onClick={() => setGitPanelActiveTab('remote')}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors',
              'hover:bg-accent/50',
              gitPanelActiveTab === 'remote'
                ? 'border-b-2 border-accent text-accent'
                : 'text-muted-foreground'
            )}
          >
            <Cloud className="w-4 h-4" />
            Remote
            {status && (status.ahead || status.behind) && gitPanelActiveTab !== 'remote' ? (
              <span className="px-1.5 py-0.5 text-xs rounded-full bg-orange-500/20 text-orange-600">
                {(status.ahead || 0) + (status.behind || 0)}
              </span>
            ) : null}
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="mx-4 mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm text-red-600 dark:text-red-400 font-medium">Error</p>
                <p className="text-xs text-red-600/80 dark:text-red-400/80 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {/* Tab content */}
        {!isLoading && (
          <div className="flex-1 overflow-hidden">
            {gitPanelActiveTab === 'changes' && <ChangesTab />}
            {gitPanelActiveTab === 'history' && <HistoryTab />}
            {gitPanelActiveTab === 'branches' && <BranchesTab />}
            {gitPanelActiveTab === 'remote' && <RemoteTab />}
          </div>
        )}

        {/* Footer - Enhanced Git status (HU-073) */}
        {status && (
          <div className="p-3 border-t border-border bg-accent/5 space-y-2">
            {/* Branch info */}
            <div className="flex items-center gap-2 text-sm">
              <GitBranch className="w-4 h-4 text-muted-foreground" />
              <span className="font-medium">{status.branch || 'main'}</span>
              {status.ahead ? (
                <span className="text-xs text-green-600 dark:text-green-400">
                  ↑{status.ahead}
                </span>
              ) : null}
              {status.behind ? (
                <span className="text-xs text-orange-600 dark:text-orange-400">
                  ↓{status.behind}
                </span>
              ) : null}
            </div>

            {/* Detailed status counts */}
            {(status.modified || status.staged || status.conflicts) ? (
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                {status.modified && status.modified > 0 && (
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-orange-500" />
                    {status.modified} modified
                  </span>
                )}
                {status.staged && status.staged > 0 && (
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-green-500" />
                    {status.staged} staged
                  </span>
                )}
                {status.conflicts && status.conflicts > 0 && (
                  <span className="flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 text-red-500" />
                    {status.conflicts} conflicts
                  </span>
                )}
              </div>
            ) : null}
          </div>
        )}

        {/* HU-070: Conflict Resolution Modal */}
        <ConflictResolutionModal
          isOpen={showConflictModal}
          onClose={() => setShowConflictModal(false)}
          onComplete={() => {
            setShowConflictModal(false);
            refresh();
          }}
        />

        {/* HU-072: Git Settings Modal */}
        {selectedProjectId && (
          <GitSettingsModal
            open={showSettingsModal}
            onOpenChange={setShowSettingsModal}
            projectId={selectedProjectId}
            projectName={projectName}
            currentConfig={currentProject?.gitConfig}
            onSave={(config: GitProjectConfig) => {
              updateProject(selectedProjectId, { gitConfig: config });
            }}
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
