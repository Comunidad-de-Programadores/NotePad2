/**
 * HU-067: Git Control Panel Hook
 * Custom hook for Git operations
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useWorkspace } from '../contexts/WorkspaceProvider';
import { useNotesStore } from '../store/useNotesStore';
import type {
  GitConfig,
  GitCommit,
  GitFileStatus,
  GitDetailedStatus,
  GitBranch,
  CreateBranchOptions,
  SwitchBranchOptions,
  DeleteBranchOptions,
  MergeBranchOptions,
  MergeResult,
  BranchValidation,
  FileGitStatus
} from '../types/git';

interface UseGitOptions {
  autoRefresh?: boolean;
  refreshInterval?: number; // in milliseconds
}

export const useGit = ({ autoRefresh = true, refreshInterval = 5000 }: UseGitOptions = {}) => {
  const { workspacePath } = useWorkspace();
  const selectedProjectId = useNotesStore((state) => state.selectedProjectId);

  // Construct the project path: workspace/Proyectos/projectId
  const activeProjectPath = useMemo(() => {
    if (!workspacePath || !selectedProjectId) return null;
    return `${workspacePath}/Proyectos/${selectedProjectId}`;
  }, [workspacePath, selectedProjectId]);

  const [isRepo, setIsRepo] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<GitConfig | null>(null);
  const [status, setStatus] = useState<GitDetailedStatus | null>(null);
  const [commits, setCommits] = useState<GitCommit[]>([]);

  // HU-069: Branch management state
  const [branches, setBranches] = useState<GitBranch[]>([]);

  // HU-073: File statuses for visual indicators
  const [fileStatuses, setFileStatuses] = useState<FileGitStatus[]>([]);

  /**
   * Check if current directory is a Git repository
   */
  const checkIsRepo = useCallback(async () => {
    if (!activeProjectPath) {
      setIsRepo(false);
      return false;
    }

    try {
      const result = await window.electronAPI?.git.isRepo(activeProjectPath);
      const isRepoValue = result?.isRepo ?? false;
      setIsRepo(isRepoValue);
      return isRepoValue;
    } catch (err) {
      console.error('Error checking git repo:', err);
      setIsRepo(false);
      return false;
    }
  }, [activeProjectPath]);

  /**
   * Parse git status output to get file list
   */
  const parseGitStatus = useCallback(async (): Promise<GitFileStatus[]> => {
    if (!activeProjectPath || !window.electronAPI?.git) return [];

    try {
      // We'll need to add a new IPC method to get detailed file status
      // For now, return empty array - we'll enhance the backend later
      return [];
    } catch (err) {
      console.error('Error parsing git status:', err);
      return [];
    }
  }, [activeProjectPath]);

  /**
   * Get Git configuration
   */
  const getConfig = useCallback(async () => {
    if (!activeProjectPath || !isRepo) return;

    try {
      setIsLoading(true);
      setError(null);
      const result = await window.electronAPI?.git.getConfig(activeProjectPath);
      setConfig(result?.config ?? null);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to get git config';
      setError(errorMsg);
      console.error('Error getting git config:', err);
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectPath, isRepo]);

  /**
   * HU-073: Get file-level statuses
   */
  const getFileStatuses = useCallback(async () => {
    if (!activeProjectPath || !isRepo) return;

    try {
      const result = await window.electronAPI?.git.getFileStatuses(activeProjectPath);
      if (result?.success && result?.data) {
        setFileStatuses(result.data);
      }
    } catch (err) {
      console.error('Error getting file statuses:', err);
    }
  }, [activeProjectPath, isRepo]);

  /**
   * Get Git status
   */
  const getStatus = useCallback(async () => {
    if (!activeProjectPath || !isRepo) return;

    try {
      setIsLoading(true);
      setError(null);
      const result = await window.electronAPI?.git.getStatus(activeProjectPath);
      const files = await parseGitStatus();

      if (result?.status) {
        setStatus({
          ...result.status,
          files,
        });
      }

      // HU-073: Also fetch file statuses for visual indicators
      await getFileStatuses();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to get git status';
      setError(errorMsg);
      console.error('Error getting git status:', err);
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectPath, isRepo, parseGitStatus, getFileStatuses]);

  /**
   * Get commit history
   */
  const getCommits = useCallback(async (limit: number = 50) => {
    if (!activeProjectPath || !isRepo) return;

    try {
      setIsLoading(true);
      setError(null);
      const result = await window.electronAPI?.git.getCommits(activeProjectPath, limit);
      setCommits(result?.commits ?? []);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to get commits';
      setError(errorMsg);
      console.error('Error getting commits:', err);
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectPath, isRepo]);

  /**
   * Initialize Git repository
   */
  const initialize = useCallback(async (userName?: string, userEmail?: string) => {
    if (!activeProjectPath) return { success: false, error: 'No project path' };

    try {
      setIsLoading(true);
      setError(null);
      const result = await window.electronAPI?.git.initialize(activeProjectPath, userName, userEmail);

      if (result && result.success) {
        await checkIsRepo();
        await getConfig();
        await getStatus();
      }

      return result ?? { success: false, error: 'Git API not available' };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to initialize git';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectPath, checkIsRepo, getConfig, getStatus]);

  /**
   * Create a commit
   */
  const commit = useCallback(async (message: string) => {
    if (!activeProjectPath || !isRepo) {
      return { success: false, error: 'Not a git repository' };
    }

    if (!message || message.trim().length < 3) {
      return { success: false, error: 'Commit message must be at least 3 characters' };
    }

    try {
      setIsLoading(true);
      setError(null);
      const result = await window.electronAPI?.git.commit(activeProjectPath, message);

      if (result && result.success) {
        await getStatus();
        await getCommits();
      }

      return result ?? { success: false, error: 'Git API not available' };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to commit';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectPath, isRepo, getStatus, getCommits]);

  /**
   * Add remote repository
   */
  const addRemote = useCallback(async (remoteName: string, remoteUrl: string) => {
    if (!activeProjectPath || !isRepo) {
      return { success: false, error: 'Not a git repository' };
    }

    try {
      setIsLoading(true);
      setError(null);
      const result = await window.electronAPI?.git.addRemote(activeProjectPath, remoteName, remoteUrl);

      if (result && result.success) {
        await getConfig();
      }

      return result ?? { success: false, error: 'Git API not available' };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to add remote';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectPath, isRepo, getConfig]);

  // ============================================================================
  // HU-069: Branch Management Methods
  // ============================================================================

  /**
   * Validate branch name
   */
  const validateBranchName = useCallback(async (name: string): Promise<BranchValidation> => {
    try {
      const result = await window.electronAPI?.git.validateBranchName(name);
      if (result && result.success && result.data) {
        return result.data;
      }
      return { valid: false, error: result?.error || 'Validation failed' };
    } catch (err) {
      return { valid: false, error: 'Failed to validate branch name' };
    }
  }, []);

  /**
   * List all branches
   */
  const listBranches = useCallback(async (includeRemote: boolean = true) => {
    if (!activeProjectPath || !isRepo) {
      return { success: false, error: 'Not a git repository' };
    }

    try {
      const result = await window.electronAPI?.git.listBranches(activeProjectPath, includeRemote);

      if (result && result.success && result.data) {
        setBranches(result.data);
      }

      return result ?? { success: false, error: 'Git API not available' };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to list branches';
      console.error('Error listing branches:', err);
      return { success: false, error: errorMsg };
    }
  }, [activeProjectPath, isRepo]);

  /**
   * Create a new branch
   */
  const createBranch = useCallback(async (options: CreateBranchOptions) => {
    if (!activeProjectPath || !isRepo) {
      return { success: false, error: 'Not a git repository' };
    }

    try {
      setIsLoading(true);
      setError(null);
      const result = await window.electronAPI?.git.createBranch(activeProjectPath, options);

      if (result && result.success) {
        await listBranches();
        await getStatus();
      }

      return result ?? { success: false, error: 'Git API not available' };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to create branch';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectPath, isRepo, listBranches, getStatus]);

  /**
   * Switch to a different branch
   */
  const switchBranch = useCallback(async (options: SwitchBranchOptions) => {
    if (!activeProjectPath || !isRepo) {
      return { success: false, error: 'Not a git repository' };
    }

    try {
      setIsLoading(true);
      setError(null);
      const result = await window.electronAPI?.git.switchBranch(activeProjectPath, options);

      if (result && result.success) {
        await listBranches();
        await getStatus();
        await getCommits();
      }

      return result ?? { success: false, error: 'Git API not available' };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to switch branch';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectPath, isRepo, listBranches, getStatus, getCommits]);

  /**
   * Delete a branch
   */
  const deleteBranch = useCallback(async (options: DeleteBranchOptions) => {
    if (!activeProjectPath || !isRepo) {
      return { success: false, error: 'Not a git repository' };
    }

    try {
      setIsLoading(true);
      setError(null);
      const result = await window.electronAPI?.git.deleteBranch(activeProjectPath, options);

      if (result && result.success) {
        await listBranches();
      }

      return result ?? { success: false, error: 'Git API not available' };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to delete branch';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectPath, isRepo, listBranches]);

  /**
   * Merge branches
   */
  const mergeBranch = useCallback(async (options: MergeBranchOptions): Promise<{ success: boolean; data?: MergeResult; error?: string }> => {
    if (!activeProjectPath || !isRepo) {
      return { success: false, error: 'Not a git repository' };
    }

    try {
      setIsLoading(true);
      setError(null);
      const result = await window.electronAPI?.git.mergeBranch(activeProjectPath, options);

      if (result && result.success) {
        await listBranches();
        await getStatus();
        await getCommits();
      }

      return result ?? { success: false, error: 'Git API not available' };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to merge branch';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectPath, isRepo, listBranches, getStatus, getCommits]);

  /**
   * Check if there are uncommitted changes
   */
  const checkUncommittedChanges = useCallback(async (): Promise<boolean> => {
    if (!activeProjectPath || !isRepo) {
      return false;
    }

    try {
      const result = await window.electronAPI?.git.hasUncommittedChanges(activeProjectPath);
      return (result && result.success && result.data) ? result.data : false;
    } catch (err) {
      console.error('Error checking uncommitted changes:', err);
      return false;
    }
  }, [activeProjectPath, isRepo]);

  /**
   * Stash uncommitted changes
   */
  const stashChanges = useCallback(async (message?: string) => {
    if (!activeProjectPath || !isRepo) {
      return { success: false, error: 'Not a git repository' };
    }

    try {
      setIsLoading(true);
      const result = await window.electronAPI?.git.stashChanges(activeProjectPath, message);

      if (result && result.success) {
        await getStatus();
      }

      return result ?? { success: false, error: 'Git API not available' };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to stash changes';
      return { success: false, error: errorMsg };
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectPath, isRepo, getStatus]);

  /**
   * Apply stashed changes
   */
  const applyStash = useCallback(async () => {
    if (!activeProjectPath || !isRepo) {
      return { success: false, error: 'Not a git repository' };
    }

    try {
      setIsLoading(true);
      const result = await window.electronAPI?.git.applyStash(activeProjectPath);

      if (result && result.success) {
        await getStatus();
      }

      return result ?? { success: false, error: 'Git API not available' };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to apply stash';
      return { success: false, error: errorMsg };
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectPath, isRepo, getStatus]);

  /**
   * Compare two branches
   */
  const compareBranches = useCallback(async (branch1: string, branch2: string) => {
    if (!activeProjectPath || !isRepo) {
      return { success: false, error: 'Not a git repository' };
    }

    try {
      const result = await window.electronAPI?.git.compareBranches(activeProjectPath, branch1, branch2);
      return result;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to compare branches';
      return { success: false, error: errorMsg };
    }
  }, [activeProjectPath, isRepo]);

  /**
   * Refresh all git data
   */
  const refresh = useCallback(async () => {
    await checkIsRepo();
    await getConfig();
    await getStatus();
    await getCommits();
    await listBranches();
  }, [checkIsRepo, getConfig, getStatus, getCommits, listBranches]);

  /**
   * Get total number of changes
   */
  const getTotalChanges = useCallback(() => {
    if (!status) return 0;
    return (status.modified || 0) + (status.untracked || 0);
  }, [status]);

  /**
   * Check if there are uncommitted changes
   */
  const hasUncommittedChanges = useCallback(() => {
    return getTotalChanges() > 0;
  }, [getTotalChanges]);

  /**
   * HU-073: Get file status by path
   */
  const getFileStatus = useCallback((filePath: string): FileGitStatus | undefined => {
    return fileStatuses.find(f => f.path === filePath || f.path.endsWith(filePath));
  }, [fileStatuses]);

  // ========================================
  // HU-070: Merge Conflict Resolution
  // ========================================

  /**
   * Check if there's a merge in progress
   */
  const isMergeInProgress = useCallback(async (): Promise<boolean> => {
    if (!activeProjectPath || !window.electronAPI?.git) return false;

    try {
      const result = await window.electronAPI.git.isMergeInProgress(activeProjectPath);
      return result.data || false;
    } catch (err) {
      console.error('Error checking merge status:', err);
      return false;
    }
  }, [activeProjectPath]);

  /**
   * Get merge status with conflict details
   */
  const getMergeStatus = useCallback(async () => {
    if (!activeProjectPath || !window.electronAPI?.git) return null;

    try {
      const result = await window.electronAPI.git.getMergeStatus(activeProjectPath);
      return result.data || null;
    } catch (err) {
      console.error('Error getting merge status:', err);
      return null;
    }
  }, [activeProjectPath]);

  /**
   * Resolve a conflict
   */
  const resolveConflict = useCallback(async (
    filePath: string,
    conflictIndex: number,
    resolution: 'current' | 'incoming' | 'both' | 'manual',
    manualContent?: string
  ) => {
    if (!activeProjectPath || !window.electronAPI?.git) {
      throw new Error('Git not available');
    }

    try {
      const result = await window.electronAPI.git.resolveConflict(activeProjectPath, {
        filePath,
        conflictIndex,
        resolution,
        manualContent
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to resolve conflict');
      }

      await getStatus();
      return result;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to resolve conflict';
      setError(errorMsg);
      throw err;
    }
  }, [activeProjectPath, getStatus]);

  /**
   * Mark a conflict as resolved
   */
  const markConflictResolved = useCallback(async (filePath: string) => {
    if (!activeProjectPath || !window.electronAPI?.git) {
      throw new Error('Git not available');
    }

    try {
      const result = await window.electronAPI.git.markConflictResolved(activeProjectPath, filePath);

      if (!result.success) {
        throw new Error(result.error || 'Failed to mark conflict as resolved');
      }

      await getStatus();
      return result;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to mark conflict as resolved';
      setError(errorMsg);
      throw err;
    }
  }, [activeProjectPath, getStatus]);

  /**
   * Complete merge after all conflicts are resolved
   */
  const completeMerge = useCallback(async (message?: string) => {
    if (!activeProjectPath || !window.electronAPI?.git) {
      throw new Error('Git not available');
    }

    try {
      const result = await window.electronAPI.git.completeMerge(activeProjectPath, message);

      if (!result.success) {
        throw new Error(result.error || 'Failed to complete merge');
      }

      await refresh();
      return result;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to complete merge';
      setError(errorMsg);
      throw err;
    }
  }, [activeProjectPath, refresh]);

  /**
   * Abort the current merge
   */
  const abortMerge = useCallback(async () => {
    if (!activeProjectPath || !window.electronAPI?.git) {
      throw new Error('Git not available');
    }

    try {
      const result = await window.electronAPI.git.abortMerge(activeProjectPath);

      if (!result.success) {
        throw new Error(result.error || 'Failed to abort merge');
      }

      await refresh();
      return result;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to abort merge';
      setError(errorMsg);
      throw err;
    }
  }, [activeProjectPath, refresh]);

  // ========================================
  // HU-071: Remote Repository Synchronization
  // ========================================

  /**
   * Get list of remotes
   */
  const getRemotes = useCallback(async () => {
    if (!activeProjectPath || !window.electronAPI?.git) return [];

    try {
      const result = await window.electronAPI.git.getRemotes(activeProjectPath);
      return result.data || [];
    } catch (err) {
      console.error('Error getting remotes:', err);
      return [];
    }
  }, [activeProjectPath]);

  /**
   * Add a remote
   */
  const addRemoteFull = useCallback(async (
    name: string,
    url: string,
    auth?: any
  ) => {
    if (!activeProjectPath || !window.electronAPI?.git) {
      throw new Error('Git not available');
    }

    try {
      const result = await window.electronAPI.git.addRemoteFull(activeProjectPath, name, url, auth);

      if (!result.success) {
        throw new Error(result.error || 'Failed to add remote');
      }

      await getConfig();
      return result;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to add remote';
      setError(errorMsg);
      throw err;
    }
  }, [activeProjectPath, getConfig]);

  /**
   * Remove a remote
   */
  const removeRemote = useCallback(async (name: string) => {
    if (!activeProjectPath || !window.electronAPI?.git) {
      throw new Error('Git not available');
    }

    try {
      const result = await window.electronAPI.git.removeRemote(activeProjectPath, name);

      if (!result.success) {
        throw new Error(result.error || 'Failed to remove remote');
      }

      await getConfig();
      return result;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to remove remote';
      setError(errorMsg);
      throw err;
    }
  }, [activeProjectPath, getConfig]);

  /**
   * Fetch from remote
   */
  const fetch = useCallback(async (remote: string = 'origin') => {
    if (!activeProjectPath || !window.electronAPI?.git) {
      throw new Error('Git not available');
    }

    try {
      const result = await window.electronAPI.git.fetch(activeProjectPath, remote);

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch from remote');
      }

      await getStatus();
      return result;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to fetch from remote';
      setError(errorMsg);
      throw err;
    }
  }, [activeProjectPath, getStatus]);

  /**
   * Get sync status with remote
   */
  const getSyncStatus = useCallback(async (remote: string = 'origin') => {
    if (!activeProjectPath || !window.electronAPI?.git) return null;

    try {
      const result = await window.electronAPI.git.getSyncStatus(activeProjectPath, remote);
      return result.data || null;
    } catch (err) {
      console.error('Error getting sync status:', err);
      return null;
    }
  }, [activeProjectPath]);

  /**
   * Push to remote
   */
  const push = useCallback(async (options?: any) => {
    if (!activeProjectPath || !window.electronAPI?.git) {
      throw new Error('Git not available');
    }

    try {
      const result = await window.electronAPI.git.push(activeProjectPath, options);

      if (!result.success) {
        throw new Error(result.error || 'Failed to push to remote');
      }

      await getStatus();
      return result;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to push to remote';
      setError(errorMsg);
      throw err;
    }
  }, [activeProjectPath, getStatus]);

  /**
   * Pull from remote
   */
  const pull = useCallback(async (options?: any) => {
    if (!activeProjectPath || !window.electronAPI?.git) {
      throw new Error('Git not available');
    }

    try {
      const result = await window.electronAPI.git.pull(activeProjectPath, options);

      if (!result.success) {
        throw new Error(result.error || 'Failed to pull from remote');
      }

      // Check if there are conflicts
      if (result.data?.conflicts && result.data.conflicts.length > 0) {
        // Conflicts detected, user needs to resolve them
        await getStatus();
        return result;
      }

      await refresh();
      return result;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to pull from remote';
      setError(errorMsg);
      throw err;
    }
  }, [activeProjectPath, getStatus, refresh]);

  /**
   * Sync with remote (pull + push)
   */
  const sync = useCallback(async (options?: any) => {
    if (!activeProjectPath || !window.electronAPI?.git) {
      throw new Error('Git not available');
    }

    try {
      const result = await window.electronAPI.git.sync(activeProjectPath, options);

      if (!result.success) {
        throw new Error(result.error || 'Failed to sync with remote');
      }

      // Check if there are conflicts
      if (result.data?.conflicts && result.data.conflicts.length > 0) {
        // Conflicts detected, user needs to resolve them
        await getStatus();
        return result;
      }

      await refresh();
      return result;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to sync with remote';
      setError(errorMsg);
      throw err;
    }
  }, [activeProjectPath, getStatus, refresh]);

  /**
   * Get list of stashes
   */
  const getStashes = useCallback(async () => {
    if (!activeProjectPath || !window.electronAPI?.git) return [];

    try {
      const result = await window.electronAPI.git.getStashes(activeProjectPath);
      return result.data || [];
    } catch (err) {
      console.error('Error getting stashes:', err);
      return [];
    }
  }, [activeProjectPath]);

  // Initialize on mount and when project changes
  useEffect(() => {
    if (activeProjectPath) {
      refresh();
    }
  }, [activeProjectPath]); // Don't include refresh to avoid infinite loop

  // Auto-refresh if enabled
  useEffect(() => {
    if (!autoRefresh || !isRepo || !activeProjectPath) return;

    const intervalId = setInterval(() => {
      getStatus();
    }, refreshInterval);

    return () => clearInterval(intervalId);
  }, [autoRefresh, isRepo, activeProjectPath, refreshInterval]); // Don't include getStatus

  return {
    // State
    isRepo,
    isLoading,
    error,
    config,
    status,
    commits,
    branches, // HU-069
    fileStatuses, // HU-073

    // Computed
    totalChanges: getTotalChanges(),
    hasUncommittedChanges: hasUncommittedChanges(),
    getFileStatus, // HU-073

    // Actions
    initialize,
    commit,
    addRemote,
    refresh,
    getCommits,

    // HU-069: Branch management actions
    validateBranchName,
    listBranches,
    createBranch,
    switchBranch,
    deleteBranch,
    mergeBranch,
    checkUncommittedChanges,
    stashChanges,
    applyStash,
    compareBranches,

    // HU-070: Merge conflict resolution actions
    isMergeInProgress,
    getMergeStatus,
    resolveConflict,
    markConflictResolved,
    completeMerge,
    abortMerge,

    // HU-071: Remote synchronization actions
    getRemotes,
    addRemoteFull,
    removeRemote,
    fetch,
    getSyncStatus,
    push,
    pull,
    sync,
    getStashes,

    // Utils
    checkIsRepo,
  };
};
