/**
 * HU-067: Git Control Panel Types
 * HU-068: Enhanced commit history types
 */

// Re-export types from electron/GitService
export interface GitConfig {
  initialized: boolean;
  path: string;
  userName?: string;
  userEmail?: string;
  currentBranch?: string;
  remoteUrl?: string;
}

export interface GitStatus {
  isRepo: boolean;
  branch?: string;
  ahead?: number;
  behind?: number;
  modified?: number;
  staged?: number;
  untracked?: number;
  conflicts?: number;
}

export interface GitCommit {
  hash: string;
  author: string;
  email: string;
  date: string;
  message: string;
}

// HU-068: Enhanced commit history types
export interface FileChange {
  path: string;
  oldPath?: string; // For renamed files
  status: 'modified' | 'added' | 'deleted' | 'renamed';
  insertions: number;
  deletions: number;
}

export interface CommitDetails {
  hash: string;
  shortHash: string;
  message: string;
  body?: string;
  author: {
    name: string;
    email: string;
  };
  date: string;
  filesChanged: FileChange[];
  stats: {
    insertions: number;
    deletions: number;
    filesChanged: number;
  };
}

export interface CommitStats {
  totalCommits: number;
  authorStats: Array<{
    author: string;
    email: string;
    commits: number;
  }>;
  activityByMonth: Array<{
    month: string;
    commits: number;
  }>;
  mostChangedFiles: Array<{
    path: string;
    changes: number;
  }>;
}

// Extended types for UI
export interface GitFileStatus {
  path: string;
  status: 'modified' | 'added' | 'deleted' | 'renamed' | 'untracked';
  staged: boolean;
}

export interface GitDetailedStatus extends GitStatus {
  files: GitFileStatus[];
}

// HU-069: Enhanced branch management types
export interface GitBranch {
  name: string;
  current: boolean;
  remote?: string;
  ahead?: number;
  behind?: number;
  lastCommit?: GitCommit;
  upstream?: string;
}

export interface CreateBranchOptions {
  name: string;
  from?: string; // Branch name or commit hash
  checkout?: boolean; // Switch to new branch immediately
}

export interface SwitchBranchOptions {
  branchName: string;
  force?: boolean;
  stash?: boolean;
}

export interface MergeBranchOptions {
  from: string;
  to: string;
  strategy?: 'merge' | 'squash' | 'rebase';
  message?: string;
}

export interface DeleteBranchOptions {
  branchName: string;
  force?: boolean;
  remote?: boolean;
}

export interface MergeResult {
  success: boolean;
  conflicts?: string[];
  message?: string;
}

export interface BranchValidation {
  valid: boolean;
  error?: string;
  suggestion?: string;
}

export interface CommitFormData {
  message: string;
  description?: string;
  amendLast?: boolean;
}

export interface DiffLine {
  lineNumber?: number;
  type: 'added' | 'removed' | 'unchanged' | 'header';
  content: string;
}

export interface FileDiff {
  path: string;
  oldPath?: string; // For renamed files
  status: 'modified' | 'added' | 'deleted' | 'renamed';
  lines: DiffLine[];
  additions: number;
  deletions: number;
}

// Git panel state
export type GitPanelTab = 'changes' | 'staged' | 'history' | 'branches' | 'remote';

export interface GitPanelState {
  isOpen: boolean;
  activeTab: GitPanelTab;
  selectedFile?: string;
  showDiff?: boolean;
  commitDialogOpen?: boolean;
}

// HU-070: Merge Conflict Resolution types
export interface ConflictMarker {
  startLine: number; // <<<<<<< HEAD
  separatorLine: number; // =======
  endLine: number; // >>>>>>> branch
  currentContent: string; // Content between HEAD and separator
  incomingContent: string; // Content between separator and end
  currentBranch: string; // e.g., "HEAD" or branch name
  incomingBranch: string; // e.g., "experimental"
}

export interface ConflictFile {
  path: string;
  conflictMarkers: ConflictMarker[];
  fullContent: string; // Full file content with markers
  resolved: boolean; // All conflicts in this file resolved
}

export interface MergeStatus {
  inProgress: boolean;
  conflictFiles: ConflictFile[];
  currentBranch: string;
  mergingBranch: string;
  resolvedCount: number;
  totalConflicts: number;
}

export type ConflictResolution = 'current' | 'incoming' | 'both' | 'manual';

export interface ResolveConflictOptions {
  filePath: string;
  conflictIndex: number; // Which conflict in the file (0-based)
  resolution: ConflictResolution;
  manualContent?: string; // Used when resolution is 'manual'
}

// HU-071: Remote Repository Synchronization types
export interface RemoteInfo {
  name: string; // e.g., "origin"
  url: string; // e.g., "https://github.com/user/repo.git"
  fetchUrl?: string;
  pushUrl?: string;
  authType?: 'https' | 'ssh' | 'none';
}

export interface RemoteAuth {
  type: 'https' | 'ssh';
  username?: string; // For HTTPS
  token?: string; // Personal Access Token for HTTPS
  saveCredentials?: boolean; // Use credential helper
  sshKeyPath?: string; // Path to SSH private key
}

export interface SyncStatus {
  ahead: number; // Commits ahead of remote
  behind: number; // Commits behind remote
  lastSync?: Date;
  canPush: boolean; // Has commits to push
  canPull: boolean; // Has commits to pull
  diverged: boolean; // Branches have diverged
}

export interface PushPullOptions {
  remote?: string; // Default: "origin"
  branch?: string; // Default: current branch
  force?: boolean;
  setUpstream?: boolean; // -u flag
  stash?: boolean; // Auto-stash if needed
}

export interface RemoteBranch {
  name: string; // e.g., "origin/main"
  remote: string; // e.g., "origin"
  branch: string; // e.g., "main"
  lastCommit?: GitCommit;
}

export interface StashEntry {
  index: number;
  message: string;
  branch: string;
  timestamp: Date;
}

export interface PushPullResult {
  success: boolean;
  message?: string;
  conflicts?: string[]; // Files with conflicts after pull
  requiresAuth?: boolean;
  stashed?: boolean; // If changes were stashed
}

// HU-072: Git Project Configuration types
export interface GitProjectConfig {
  userIdentity: {
    name: string;
    email: string;
    useGlobal: boolean;
  };
  autoCommit: {
    enabled: boolean;
    triggers: {
      afterSave: boolean;
      interval?: number; // in minutes
      onClose: boolean;
    };
    messageTemplate: string;
  };
  ignorePatterns: string[];
  hooks: {
    preCommit?: string[];
    postCommit?: string[];
  };
  protectedBranches: string[];
}

export type GitIgnoreTemplate =
  | 'Bloc de Notas Default'
  | 'Obsidian Compatible'
  | 'Notion Export'
  | 'Media Heavy'
  | 'Custom';

export interface GitIgnoreTemplateContent {
  name: GitIgnoreTemplate;
  content: string;
}

export interface GitConfigExport {
  version: string;
  config: GitProjectConfig;
  exportedAt: Date;
}

// HU-073: Git Visual Status Indicators types
export interface FileGitStatus {
  path: string;
  status: 'unmodified' | 'modified' | 'added' | 'deleted' | 'renamed' | 'conflicted';
  staged: boolean;
  diff?: LineDiff[];
}

export interface LineDiff {
  lineNumber: number;
  type: 'added' | 'deleted' | 'modified';
  oldContent?: string;
  newContent?: string;
}

export interface ProjectGitStatus {
  hasUncommittedChanges: boolean;
  changesCount: number;
  ahead: number;
  behind: number;
  hasConflicts: boolean;
  currentBranch: string;
}

export interface GitStatusColor {
  textClass: string;
  bgClass: string;
  borderClass: string;
  icon?: string;
}
