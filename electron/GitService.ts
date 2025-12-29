import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs-extra';
import path from 'path';

const execAsync = promisify(exec);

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

// HU-069: Branch management interfaces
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
  from?: string;
  checkout?: boolean;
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

// HU-070: Merge Conflict Resolution interfaces
export interface ConflictMarker {
  startLine: number;
  separatorLine: number;
  endLine: number;
  currentContent: string;
  incomingContent: string;
  currentBranch: string;
  incomingBranch: string;
}

export interface ConflictFile {
  path: string;
  conflictMarkers: ConflictMarker[];
  fullContent: string;
  resolved: boolean;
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
  conflictIndex: number;
  resolution: ConflictResolution;
  manualContent?: string;
}

// HU-071: Remote Repository Synchronization interfaces
export interface RemoteInfo {
  name: string;
  url: string;
  fetchUrl?: string;
  pushUrl?: string;
  authType?: 'https' | 'ssh' | 'none';
}

export interface RemoteAuth {
  type: 'https' | 'ssh';
  username?: string;
  token?: string;
  saveCredentials?: boolean;
  sshKeyPath?: string;
}

export interface SyncStatus {
  ahead: number;
  behind: number;
  lastSync?: Date;
  canPush: boolean;
  canPull: boolean;
  diverged: boolean;
}

export interface PushPullOptions {
  remote?: string;
  branch?: string;
  force?: boolean;
  setUpstream?: boolean;
  stash?: boolean;
}

export interface RemoteBranch {
  name: string;
  remote: string;
  branch: string;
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
  conflicts?: string[];
  requiresAuth?: boolean;
  stashed?: boolean;
}

export class GitService {
  /**
   * Check if a directory is a Git repository
   */
  async isGitRepo(dirPath: string): Promise<boolean> {
    try {
      const gitDir = path.join(dirPath, '.git');
      return await fs.pathExists(gitDir);
    } catch {
      return false;
    }
  }

  /**
   * Initialize a Git repository
   * HU-066: Initialize Git repository
   */
  async initialize(
    projectPath: string,
    userName?: string,
    userEmail?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Check if already initialized
      if (await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Repository already initialized' };
      }

      // Initialize git
      await execAsync('git init', { cwd: projectPath });

      // Configure user if provided
      if (userName) {
        await execAsync(`git config user.name "${userName}"`, { cwd: projectPath });
      }

      if (userEmail) {
        await execAsync(`git config user.email "${userEmail}"`, { cwd: projectPath });
      }

      // Create .gitignore
      const gitignoreContent = `# Bloc de Notas 2 - Files to ignore
.bloc/cache/
.bloc/temp/
.bloc/logs/
*.tmp
*.swp
*.bak
*~
.DS_Store
Thumbs.db
desktop.ini

# Optional: ignore large assets
# Assets/videos/
`;

      await fs.writeFile(path.join(projectPath, '.gitignore'), gitignoreContent, 'utf-8');

      // Create initial commit
      await execAsync('git add .', { cwd: projectPath });
      await execAsync('git commit -m "🎉 Inicialización del proyecto"', { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error initializing git:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Get Git configuration
   */
  async getConfig(projectPath: string): Promise<GitConfig> {
    const config: GitConfig = {
      initialized: false,
      path: projectPath
    };

    try {
      // Check if repo is initialized
      config.initialized = await this.isGitRepo(projectPath);

      if (!config.initialized) {
        return config;
      }

      // Get user name
      try {
        const { stdout: userName } = await execAsync('git config user.name', { cwd: projectPath });
        config.userName = userName.trim();
      } catch {
        // User name not configured
      }

      // Get user email
      try {
        const { stdout: userEmail } = await execAsync('git config user.email', { cwd: projectPath });
        config.userEmail = userEmail.trim();
      } catch {
        // User email not configured
      }

      // Get current branch
      try {
        const { stdout: branch } = await execAsync('git branch --show-current', { cwd: projectPath });
        config.currentBranch = branch.trim();
      } catch {
        config.currentBranch = 'main';
      }

      // Get remote URL
      try {
        const { stdout: remoteUrl } = await execAsync('git config --get remote.origin.url', { cwd: projectPath });
        config.remoteUrl = remoteUrl.trim();
      } catch {
        // No remote configured
      }

      return config;
    } catch (error) {
      console.error('Error getting git config:', error);
      return config;
    }
  }

  /**
   * Get Git status
   * HU-066: Get repository status
   */
  async getStatus(projectPath: string): Promise<GitStatus> {
    const status: GitStatus = { isRepo: false };

    try {
      status.isRepo = await this.isGitRepo(projectPath);

      if (!status.isRepo) {
        return status;
      }

      // Get current branch
      try {
        const { stdout: branch } = await execAsync('git branch --show-current', { cwd: projectPath });
        status.branch = branch.trim();
      } catch {
        status.branch = 'main';
      }

      // Get status info
      const { stdout: statusOutput } = await execAsync('git status --porcelain', { cwd: projectPath });

      const lines = statusOutput.split('\n').filter(line => line.trim());

      status.modified = lines.filter(line => line.startsWith(' M')).length;
      status.staged = lines.filter(line => line.match(/^[MADRC]/)).length;
      status.untracked = lines.filter(line => line.startsWith('??')).length;
      status.conflicts = lines.filter(line => line.startsWith('UU')).length;

      // Get ahead/behind info
      try {
        const { stdout: aheadBehind } = await execAsync('git rev-list --left-right --count HEAD...@{u}', { cwd: projectPath });
        const [ahead, behind] = aheadBehind.trim().split('\t').map(Number);
        status.ahead = ahead || 0;
        status.behind = behind || 0;
      } catch {
        // No upstream configured
        status.ahead = 0;
        status.behind = 0;
      }

      return status;
    } catch (error) {
      console.error('Error getting git status:', error);
      return status;
    }
  }

  /**
   * HU-073: Get detailed file status for visual indicators
   */
  async getFileStatuses(projectPath: string): Promise<Array<{
    path: string;
    status: 'unmodified' | 'modified' | 'added' | 'deleted' | 'renamed' | 'conflicted';
    staged: boolean;
  }>> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return [];
      }

      const { stdout } = await execAsync('git status --porcelain', { cwd: projectPath });
      const lines = stdout.split('\n').filter(line => line.trim());

      return lines.map(line => {
        const statusCode = line.substring(0, 2);
        const filePath = line.substring(3);

        let status: 'unmodified' | 'modified' | 'added' | 'deleted' | 'renamed' | 'conflicted' = 'unmodified';
        let staged = false;

        // Parse status code (XY format where X=staged, Y=unstaged)
        const stagedStatus = statusCode[0];
        const unstagedStatus = statusCode[1];

        // Determine if staged
        staged = stagedStatus !== ' ' && stagedStatus !== '?';

        // Determine file status
        if (statusCode === 'UU' || statusCode === 'AA' || statusCode === 'DD') {
          status = 'conflicted';
        } else if (statusCode.startsWith('R')) {
          status = 'renamed';
        } else if (stagedStatus === 'A' || unstagedStatus === 'A' || statusCode === '??') {
          status = 'added';
        } else if (stagedStatus === 'D' || unstagedStatus === 'D') {
          status = 'deleted';
        } else if (stagedStatus === 'M' || unstagedStatus === 'M') {
          status = 'modified';
        }

        return {
          path: filePath.trim(),
          status,
          staged
        };
      });
    } catch (error) {
      console.error('Error getting file statuses:', error);
      return [];
    }
  }

  /**
   * Get commit history
   */
  async getCommits(projectPath: string, limit: number = 10): Promise<GitCommit[]> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return [];
      }

      const { stdout } = await execAsync(
        `git log --pretty=format:"%H|%an|%ae|%ai|%s" -n ${limit}`,
        { cwd: projectPath }
      );

      const commits: GitCommit[] = stdout
        .split('\n')
        .filter(line => line.trim())
        .map(line => {
          const [hash, author, email, date, message] = line.split('|');
          return {
            hash: hash.trim(),
            author: author.trim(),
            email: email.trim(),
            date: date.trim(),
            message: message.trim()
          };
        });

      return commits;
    } catch (error) {
      console.error('Error getting commits:', error);
      return [];
    }
  }

  /**
   * Create a commit
   */
  async commit(projectPath: string, message: string): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      // Stage all changes
      await execAsync('git add .', { cwd: projectPath });

      // Commit
      await execAsync(`git commit -m "${message.replace(/"/g, '\\"')}"`, { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error creating commit:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Get global git configuration
   */
  async getGlobalConfig(): Promise<{ userName?: string; userEmail?: string }> {
    const config: { userName?: string; userEmail?: string } = {};

    try {
      const { stdout: userName } = await execAsync('git config --global user.name');
      config.userName = userName.trim();
    } catch {
      // Global user name not configured
    }

    try {
      const { stdout: userEmail } = await execAsync('git config --global user.email');
      config.userEmail = userEmail.trim();
    } catch {
      // Global user email not configured
    }

    return config;
  }

  /**
   * Get detailed commit information
   * HU-068: Get commit details with file changes
   */
  async getCommitDetails(projectPath: string, hash: string): Promise<CommitDetails | null> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return null;
      }

      // Get commit metadata
      const { stdout: metaData } = await execAsync(
        `git show --no-patch --pretty=format:"%H|%h|%an|%ae|%ai|%s|%b" ${hash}`,
        { cwd: projectPath }
      );

      const [fullHash, shortHash, author, email, date, subject, ...bodyParts] = metaData.split('|');
      const body = bodyParts.join('|').trim();

      // Get file changes with stats
      const { stdout: diffOutput } = await execAsync(
        `git show --numstat --pretty=format:"" ${hash}`,
        { cwd: projectPath }
      );

      const filesChanged: FileChange[] = [];
      let totalInsertions = 0;
      let totalDeletions = 0;

      const lines = diffOutput.split('\n').filter(line => line.trim());

      for (const line of lines) {
        const parts = line.split('\t');
        if (parts.length >= 3) {
          const insertions = parseInt(parts[0]) || 0;
          const deletions = parseInt(parts[1]) || 0;
          const filePath = parts[2];

          totalInsertions += insertions;
          totalDeletions += deletions;

          // Detect renamed files
          let status: FileChange['status'] = 'modified';
          let oldPath: string | undefined;

          if (filePath.includes('{')) {
            // Renamed file in format: path/{old => new}
            status = 'renamed';
            const match = filePath.match(/(.*)\/\{(.*) => (.*)\}/);
            if (match) {
              oldPath = `${match[1]}/${match[2]}`;
            }
          } else if (insertions > 0 && deletions === 0) {
            status = 'added';
          } else if (insertions === 0 && deletions > 0) {
            status = 'deleted';
          }

          filesChanged.push({
            path: filePath,
            oldPath,
            status,
            insertions,
            deletions,
          });
        }
      }

      return {
        hash: fullHash.trim(),
        shortHash: shortHash.trim(),
        message: subject.trim(),
        body: body || undefined,
        author: {
          name: author.trim(),
          email: email.trim(),
        },
        date: date.trim(),
        filesChanged,
        stats: {
          insertions: totalInsertions,
          deletions: totalDeletions,
          filesChanged: filesChanged.length,
        },
      };
    } catch (error) {
      console.error('Error getting commit details:', error);
      return null;
    }
  }

  /**
   * Search commits by query
   * HU-068: Search commits by message, author, or files
   */
  async searchCommits(
    projectPath: string,
    query: string,
    options?: {
      author?: string;
      since?: string;
      until?: string;
      limit?: number;
    }
  ): Promise<GitCommit[]> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return [];
      }

      let gitCommand = `git log --pretty=format:"%H|%an|%ae|%ai|%s"`;

      // Add search query
      if (query) {
        gitCommand += ` --grep="${query.replace(/"/g, '\\"')}"`;
      }

      // Add author filter
      if (options?.author) {
        gitCommand += ` --author="${options.author.replace(/"/g, '\\"')}"`;
      }

      // Add date filters
      if (options?.since) {
        gitCommand += ` --since="${options.since}"`;
      }

      if (options?.until) {
        gitCommand += ` --until="${options.until}"`;
      }

      // Add limit
      const limit = options?.limit || 50;
      gitCommand += ` -n ${limit}`;

      const { stdout } = await execAsync(gitCommand, { cwd: projectPath });

      const commits: GitCommit[] = stdout
        .split('\n')
        .filter(line => line.trim())
        .map(line => {
          const [hash, author, email, date, message] = line.split('|');
          return {
            hash: hash.trim(),
            author: author.trim(),
            email: email.trim(),
            date: date.trim(),
            message: message.trim(),
          };
        });

      return commits;
    } catch (error) {
      console.error('Error searching commits:', error);
      return [];
    }
  }

  /**
   * Get commit diff
   * HU-068: Get diff for a commit
   */
  async getCommitDiff(projectPath: string, hash: string): Promise<string> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return '';
      }

      const { stdout } = await execAsync(
        `git show ${hash}`,
        { cwd: projectPath }
      );

      return stdout;
    } catch (error) {
      console.error('Error getting commit diff:', error);
      return '';
    }
  }

  /**
   * Checkout a commit
   * HU-068: Checkout a specific commit
   */
  async checkoutCommit(
    projectPath: string,
    hash: string
  ): Promise<{ success: boolean; error?: string; detachedHead?: boolean }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      await execAsync(`git checkout ${hash}`, { cwd: projectPath });

      // Check if we're in detached HEAD state
      try {
        await execAsync('git symbolic-ref HEAD', { cwd: projectPath });
        return { success: true, detachedHead: false };
      } catch {
        return { success: true, detachedHead: true };
      }
    } catch (error) {
      console.error('Error checking out commit:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Revert a commit
   * HU-068: Revert a commit (creates new commit that undoes changes)
   */
  async revertCommit(
    projectPath: string,
    hash: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      await execAsync(`git revert --no-edit ${hash}`, { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error reverting commit:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Cherry-pick a commit
   * HU-068: Apply changes from a specific commit to current branch
   */
  async cherryPickCommit(
    projectPath: string,
    hash: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      await execAsync(`git cherry-pick ${hash}`, { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error cherry-picking commit:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Get repository statistics
   * HU-068: Get commit statistics
   */
  async getCommitStats(projectPath: string): Promise<CommitStats> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return {
          totalCommits: 0,
          authorStats: [],
          activityByMonth: [],
          mostChangedFiles: [],
        };
      }

      // Get total commits
      const { stdout: totalCommitsStr } = await execAsync(
        'git rev-list --count HEAD',
        { cwd: projectPath }
      );
      const totalCommits = parseInt(totalCommitsStr.trim()) || 0;

      // Get author statistics
      const { stdout: authorStatsStr } = await execAsync(
        'git shortlog -sne --all',
        { cwd: projectPath }
      );

      const authorStats = authorStatsStr
        .split('\n')
        .filter(line => line.trim())
        .map(line => {
          const match = line.trim().match(/(\d+)\s+(.+)\s+<(.+)>/);
          if (match) {
            return {
              commits: parseInt(match[1]),
              author: match[2].trim(),
              email: match[3].trim(),
            };
          }
          return null;
        })
        .filter((stat): stat is { author: string; email: string; commits: number } => stat !== null);

      // Get activity by month (last 12 months)
      const { stdout: activityStr } = await execAsync(
        'git log --format="%ai" --since="12 months ago"',
        { cwd: projectPath }
      );

      const activityByMonth: { [key: string]: number } = {};
      activityStr.split('\n').forEach(dateStr => {
        if (dateStr.trim()) {
          const date = new Date(dateStr);
          const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          activityByMonth[monthKey] = (activityByMonth[monthKey] || 0) + 1;
        }
      });

      const activityByMonthArray = Object.entries(activityByMonth).map(([month, commits]) => ({
        month,
        commits,
      }));

      // Get most changed files
      const { stdout: filesStr } = await execAsync(
        'git log --pretty=format: --name-only --all | sort | uniq -c | sort -rg | head -10',
        { cwd: projectPath, shell: '/bin/bash' }
      );

      const mostChangedFiles = filesStr
        .split('\n')
        .filter(line => line.trim())
        .map(line => {
          const match = line.trim().match(/(\d+)\s+(.+)/);
          if (match) {
            return {
              changes: parseInt(match[1]),
              path: match[2].trim(),
            };
          }
          return null;
        })
        .filter((file): file is { path: string; changes: number } => file !== null);

      return {
        totalCommits,
        authorStats,
        activityByMonth: activityByMonthArray,
        mostChangedFiles,
      };
    } catch (error) {
      console.error('Error getting commit stats:', error);
      return {
        totalCommits: 0,
        authorStats: [],
        activityByMonth: [],
        mostChangedFiles: [],
      };
    }
  }

  /**
   * Create a new branch from a commit
   * HU-068: Create branch from specific commit
   */
  async createBranchFromCommit(
    projectPath: string,
    branchName: string,
    hash: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      await execAsync(`git branch ${branchName} ${hash}`, { cwd: projectPath });
      await execAsync(`git checkout ${branchName}`, { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error creating branch from commit:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  // ============================================================================
  // HU-069: Branch Management Methods
  // ============================================================================

  /**
   * Validate branch name according to Git naming conventions
   */
  validateBranchName(name: string): BranchValidation {
    // Cannot be empty
    if (!name || name.trim().length === 0) {
      return { valid: false, error: 'Branch name cannot be empty' };
    }

    // Cannot contain spaces
    if (/\s/.test(name)) {
      return { valid: false, error: 'Branch name cannot contain spaces' };
    }

    // Cannot start with hyphen or dot
    if (/^[-.]/.test(name)) {
      return { valid: false, error: 'Branch name cannot start with hyphen or dot' };
    }

    // Cannot end with .lock
    if (name.endsWith('.lock')) {
      return { valid: false, error: 'Branch name cannot end with .lock' };
    }

    // Can only contain alphanumeric, hyphen, underscore, slash
    if (!/^[a-zA-Z0-9/_-]+$/.test(name)) {
      return {
        valid: false,
        error: 'Branch name can only contain letters, numbers, hyphens, underscores, and slashes',
        suggestion: 'Try: feature/, bugfix/, or experimental/'
      };
    }

    // Cannot have consecutive dots
    if (/\.\./.test(name)) {
      return { valid: false, error: 'Branch name cannot contain consecutive dots' };
    }

    return { valid: true };
  }

  /**
   * List all branches (local and remote)
   * HU-069: List branches
   */
  async listBranches(
    projectPath: string,
    includeRemote: boolean = true
  ): Promise<{ success: boolean; data?: GitBranch[]; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      const branches: GitBranch[] = [];

      // Get local branches with details
      const { stdout: branchOutput } = await execAsync(
        'git branch -vv --format="%(refname:short)|%(HEAD)|%(upstream:short)|%(upstream:track)"',
        { cwd: projectPath }
      );

      const branchLines = branchOutput.trim().split('\n').filter(line => line);

      for (const line of branchLines) {
        const [name, isHead, upstream, track] = line.split('|');
        const current = isHead === '*';

        // Parse ahead/behind from track info
        let ahead = 0;
        let behind = 0;
        if (track) {
          const aheadMatch = track.match(/ahead (\d+)/);
          const behindMatch = track.match(/behind (\d+)/);
          if (aheadMatch) ahead = parseInt(aheadMatch[1]);
          if (behindMatch) behind = parseInt(behindMatch[1]);
        }

        // Get last commit for this branch
        let lastCommit: GitCommit | undefined;
        try {
          const { stdout: commitOutput } = await execAsync(
            `git log ${name} -1 --format="%H|%an|%ae|%aI|%s"`,
            { cwd: projectPath }
          );
          if (commitOutput.trim()) {
            const [hash, author, email, date, message] = commitOutput.trim().split('|');
            lastCommit = { hash, author, email, date, message };
          }
        } catch {
          // Branch might not have commits yet
        }

        branches.push({
          name,
          current,
          upstream: upstream || undefined,
          ahead,
          behind,
          lastCommit,
        });
      }

      // Get remote branches if requested
      if (includeRemote) {
        try {
          const { stdout: remoteOutput } = await execAsync(
            'git branch -r --format="%(refname:short)"',
            { cwd: projectPath }
          );

          const remoteLines = remoteOutput.trim().split('\n').filter(line => line && !line.includes('HEAD'));

          for (const remoteBranch of remoteLines) {
            // Skip if we already have this as a local branch's upstream
            const alreadyExists = branches.some(b => b.upstream === remoteBranch);
            if (!alreadyExists) {
              // Get last commit for remote branch
              let lastCommit: GitCommit | undefined;
              try {
                const { stdout: commitOutput } = await execAsync(
                  `git log ${remoteBranch} -1 --format="%H|%an|%ae|%aI|%s"`,
                  { cwd: projectPath }
                );
                if (commitOutput.trim()) {
                  const [hash, author, email, date, message] = commitOutput.trim().split('|');
                  lastCommit = { hash, author, email, date, message };
                }
              } catch {
                // Remote branch might not be accessible
              }

              branches.push({
                name: remoteBranch,
                current: false,
                remote: remoteBranch.split('/')[0],
                lastCommit,
              });
            }
          }
        } catch {
          // No remote branches or not connected
        }
      }

      return { success: true, data: branches };
    } catch (error) {
      console.error('Error listing branches:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Check if there are uncommitted changes
   * HU-069: Check for uncommitted changes
   */
  async hasUncommittedChanges(projectPath: string): Promise<{ success: boolean; data?: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      const { stdout } = await execAsync('git status --porcelain', { cwd: projectPath });
      const hasChanges = stdout.trim().length > 0;

      return { success: true, data: hasChanges };
    } catch (error) {
      console.error('Error checking uncommitted changes:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Create a new branch
   * HU-069: Create new branch
   */
  async createBranch(
    projectPath: string,
    options: CreateBranchOptions
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      // Validate branch name
      const validation = this.validateBranchName(options.name);
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      // Check if branch already exists
      const branchesResult = await this.listBranches(projectPath, false);
      if (branchesResult.success && branchesResult.data) {
        const exists = branchesResult.data.some(b => b.name === options.name);
        if (exists) {
          return { success: false, error: `Branch '${options.name}' already exists` };
        }
      }

      // Create branch
      const fromRef = options.from || 'HEAD';
      await execAsync(`git branch "${options.name}" ${fromRef}`, { cwd: projectPath });

      // Checkout if requested
      if (options.checkout) {
        await execAsync(`git checkout "${options.name}"`, { cwd: projectPath });
      }

      return { success: true };
    } catch (error) {
      console.error('Error creating branch:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Stash uncommitted changes
   * HU-069: Stash changes
   */
  async stashChanges(
    projectPath: string,
    message?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      const stashMsg = message ? `"${message}"` : '';
      await execAsync(`git stash push ${stashMsg}`, { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error stashing changes:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Apply stashed changes
   * HU-069: Apply stash
   */
  async applyStash(projectPath: string): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      await execAsync('git stash pop', { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error applying stash:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Switch to a different branch
   * HU-069: Switch branch
   */
  async switchBranch(
    projectPath: string,
    options: SwitchBranchOptions
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      // Check for uncommitted changes
      const hasChangesResult = await this.hasUncommittedChanges(projectPath);
      if (hasChangesResult.success && hasChangesResult.data && !options.force) {
        if (options.stash) {
          // Stash changes before switching
          const stashResult = await this.stashChanges(projectPath, `Auto-stash before switching to ${options.branchName}`);
          if (!stashResult.success) {
            return { success: false, error: 'Failed to stash changes: ' + stashResult.error };
          }
        } else {
          return {
            success: false,
            error: 'You have uncommitted changes. Please commit, stash, or discard them first.'
          };
        }
      }

      // Switch branch
      const forceFlag = options.force ? '-f' : '';
      await execAsync(`git checkout ${forceFlag} "${options.branchName}"`, { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error switching branch:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Merge a branch
   * HU-069: Merge branch
   */
  async mergeBranch(
    projectPath: string,
    options: MergeBranchOptions
  ): Promise<{ success: boolean; data?: MergeResult; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      // Switch to target branch first
      await execAsync(`git checkout "${options.to}"`, { cwd: projectPath });

      // Build merge command based on strategy
      let mergeCmd = 'git merge';
      if (options.strategy === 'squash') {
        mergeCmd += ' --squash';
      } else if (options.strategy === 'rebase') {
        mergeCmd = `git rebase "${options.from}"`;
      }

      if (options.message && options.strategy !== 'rebase') {
        mergeCmd += ` -m "${options.message}"`;
      }

      if (options.strategy !== 'rebase') {
        mergeCmd += ` "${options.from}"`;
      }

      try {
        await execAsync(mergeCmd, { cwd: projectPath });

        return {
          success: true,
          data: {
            success: true,
            message: `Successfully merged ${options.from} into ${options.to}`
          }
        };
      } catch (error) {
        // Check if there are merge conflicts
        const { stdout: statusOutput } = await execAsync('git status --porcelain', { cwd: projectPath });
        const conflicts = statusOutput
          .split('\n')
          .filter(line => line.startsWith('UU') || line.startsWith('AA'))
          .map(line => line.substring(3).trim());

        if (conflicts.length > 0) {
          return {
            success: true,
            data: {
              success: false,
              conflicts,
              message: 'Merge conflicts detected. Please resolve them manually.'
            }
          };
        }

        throw error;
      }
    } catch (error) {
      console.error('Error merging branch:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Delete a branch
   * HU-069: Delete branch
   */
  async deleteBranch(
    projectPath: string,
    options: DeleteBranchOptions
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      // Check if trying to delete current branch
      const status = await this.getStatus(projectPath);
      if (status.branch === options.branchName) {
        return { success: false, error: 'Cannot delete the current branch. Switch to another branch first.' };
      }

      // Check if it's the main/master branch
      const protectedBranches = ['main', 'master', 'develop'];
      if (protectedBranches.includes(options.branchName) && !options.force) {
        return {
          success: false,
          error: `Cannot delete protected branch '${options.branchName}'. Use force delete if you're sure.`
        };
      }

      // Delete branch
      const deleteFlag = options.force ? '-D' : '-d';
      const remoteFlag = options.remote ? '-r' : '';
      await execAsync(`git branch ${deleteFlag} ${remoteFlag} "${options.branchName}"`, { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error deleting branch:', error);
      const errorMsg = (error as Error).message;

      // Provide helpful error messages
      if (errorMsg.includes('not fully merged')) {
        return {
          success: false,
          error: 'This branch contains unmerged commits. Use force delete to proceed anyway.'
        };
      }

      return { success: false, error: errorMsg };
    }
  }

  /**
   * Get commits that are ahead/behind between two branches
   * HU-069: Compare branches
   */
  async compareBranches(
    projectPath: string,
    branch1: string,
    branch2: string
  ): Promise<{ success: boolean; data?: { ahead: number; behind: number }; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      // Get commits ahead
      const { stdout: aheadOutput } = await execAsync(
        `git rev-list --count ${branch2}..${branch1}`,
        { cwd: projectPath }
      );
      const ahead = parseInt(aheadOutput.trim()) || 0;

      // Get commits behind
      const { stdout: behindOutput } = await execAsync(
        `git rev-list --count ${branch1}..${branch2}`,
        { cwd: projectPath }
      );
      const behind = parseInt(behindOutput.trim()) || 0;

      return { success: true, data: { ahead, behind } };
    } catch (error) {
      console.error('Error comparing branches:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  // ========================================
  // HU-070: Merge Conflict Resolution
  // ========================================

  /**
   * Check if there's a merge in progress
   * HU-070: Detect merge state
   */
  async isMergeInProgress(projectPath: string): Promise<boolean> {
    try {
      const mergeHeadPath = path.join(projectPath, '.git', 'MERGE_HEAD');
      return await fs.pathExists(mergeHeadPath);
    } catch {
      return false;
    }
  }

  /**
   * Parse conflict markers in a file
   * HU-070: Parse conflict markers
   */
  private parseConflictMarkers(content: string, filePath: string): ConflictMarker[] {
    const lines = content.split('\n');
    const markers: ConflictMarker[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Look for conflict start marker: <<<<<<< HEAD or <<<<<<< branch-name
      if (line.startsWith('<<<<<<<')) {
        const currentBranch = line.substring(8).trim() || 'HEAD';
        const startLine = i;
        let separatorLine = -1;
        let endLine = -1;
        let incomingBranch = '';

        // Find separator =======
        for (let j = i + 1; j < lines.length; j++) {
          if (lines[j].startsWith('=======')) {
            separatorLine = j;
            break;
          }
        }

        // Find end marker >>>>>>> branch-name
        if (separatorLine !== -1) {
          for (let j = separatorLine + 1; j < lines.length; j++) {
            if (lines[j].startsWith('>>>>>>>')) {
              endLine = j;
              incomingBranch = lines[j].substring(8).trim();
              break;
            }
          }
        }

        if (startLine !== -1 && separatorLine !== -1 && endLine !== -1) {
          // Extract content between markers
          const currentContent = lines.slice(startLine + 1, separatorLine).join('\n');
          const incomingContent = lines.slice(separatorLine + 1, endLine).join('\n');

          markers.push({
            startLine,
            separatorLine,
            endLine,
            currentContent,
            incomingContent,
            currentBranch,
            incomingBranch
          });

          i = endLine + 1;
        } else {
          i++;
        }
      } else {
        i++;
      }
    }

    return markers;
  }

  /**
   * Get merge status with conflict details
   * HU-070: Get merge conflict status
   */
  async getMergeStatus(
    projectPath: string
  ): Promise<{ success: boolean; data?: MergeStatus; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      const inProgress = await this.isMergeInProgress(projectPath);

      if (!inProgress) {
        return {
          success: true,
          data: {
            inProgress: false,
            conflictFiles: [],
            currentBranch: '',
            mergingBranch: '',
            resolvedCount: 0,
            totalConflicts: 0
          }
        };
      }

      // Get current branch
      const { stdout: currentBranchOutput } = await execAsync('git branch --show-current', { cwd: projectPath });
      const currentBranch = currentBranchOutput.trim();

      // Get merging branch from MERGE_HEAD
      let mergingBranch = '';
      try {
        const mergeHeadPath = path.join(projectPath, '.git', 'MERGE_HEAD');
        const mergeHead = await fs.readFile(mergeHeadPath, 'utf-8');
        const mergeHash = mergeHead.trim();

        // Try to find branch name from commit hash
        try {
          const { stdout: branchOutput } = await execAsync(
            `git branch --contains ${mergeHash}`,
            { cwd: projectPath }
          );
          const branches = branchOutput.split('\n').filter(b => b.trim() && !b.includes('*'));
          mergingBranch = branches[0]?.trim().replace(/^\*\s*/, '') || mergeHash.substring(0, 7);
        } catch {
          mergingBranch = mergeHash.substring(0, 7);
        }
      } catch {
        mergingBranch = 'unknown';
      }

      // Get conflicted files
      const { stdout: statusOutput } = await execAsync('git status --porcelain', { cwd: projectPath });
      const conflictedFilePaths = statusOutput
        .split('\n')
        .filter(line => line.startsWith('UU') || line.startsWith('AA') || line.startsWith('DD'))
        .map(line => line.substring(3).trim());

      // Parse each conflicted file
      const conflictFiles: ConflictFile[] = [];
      for (const filePath of conflictedFilePaths) {
        try {
          const fullPath = path.join(projectPath, filePath);
          const content = await fs.readFile(fullPath, 'utf-8');
          const markers = this.parseConflictMarkers(content, filePath);

          conflictFiles.push({
            path: filePath,
            conflictMarkers: markers,
            fullContent: content,
            resolved: markers.length === 0
          });
        } catch (error) {
          console.error(`Error reading conflict file ${filePath}:`, error);
        }
      }

      const totalConflicts = conflictFiles.reduce((sum, file) => sum + file.conflictMarkers.length, 0);
      const resolvedCount = conflictFiles.filter(f => f.resolved).length;

      return {
        success: true,
        data: {
          inProgress,
          conflictFiles,
          currentBranch,
          mergingBranch,
          resolvedCount,
          totalConflicts
        }
      };
    } catch (error) {
      console.error('Error getting merge status:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Resolve a conflict in a file
   * HU-070: Resolve individual conflict
   */
  async resolveConflict(
    projectPath: string,
    options: ResolveConflictOptions
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      const filePath = path.join(projectPath, options.filePath);
      const content = await fs.readFile(filePath, 'utf-8');
      const markers = this.parseConflictMarkers(content, options.filePath);

      if (options.conflictIndex >= markers.length) {
        return { success: false, error: 'Invalid conflict index' };
      }

      const conflict = markers[options.conflictIndex];
      let resolvedContent = '';

      // Determine resolution content
      switch (options.resolution) {
        case 'current':
          resolvedContent = conflict.currentContent;
          break;
        case 'incoming':
          resolvedContent = conflict.incomingContent;
          break;
        case 'both':
          resolvedContent = conflict.currentContent + '\n' + conflict.incomingContent;
          break;
        case 'manual':
          resolvedContent = options.manualContent || '';
          break;
      }

      // Replace the conflict markers with resolved content
      const lines = content.split('\n');
      const newLines = [
        ...lines.slice(0, conflict.startLine),
        resolvedContent,
        ...lines.slice(conflict.endLine + 1)
      ];

      await fs.writeFile(filePath, newLines.join('\n'), 'utf-8');

      return { success: true };
    } catch (error) {
      console.error('Error resolving conflict:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Mark a file as resolved by staging it
   * HU-070: Stage resolved file
   */
  async markConflictResolved(
    projectPath: string,
    filePath: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      await execAsync(`git add "${filePath}"`, { cwd: projectPath });
      return { success: true };
    } catch (error) {
      console.error('Error marking conflict as resolved:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Complete the merge after all conflicts are resolved
   * HU-070: Complete merge
   */
  async completeMerge(
    projectPath: string,
    message?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      // Check if there are still unresolved conflicts
      const { stdout: statusOutput } = await execAsync('git status --porcelain', { cwd: projectPath });
      const unresolvedConflicts = statusOutput
        .split('\n')
        .filter(line => line.startsWith('UU') || line.startsWith('AA') || line.startsWith('DD'));

      if (unresolvedConflicts.length > 0) {
        return { success: false, error: 'There are still unresolved conflicts' };
      }

      // Complete the merge
      const commitMessage = message || 'Merge completed';
      await execAsync(`git commit -m "${commitMessage}"`, { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error completing merge:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Abort the current merge
   * HU-070: Abort merge
   */
  async abortMerge(projectPath: string): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      await execAsync('git merge --abort', { cwd: projectPath });
      return { success: true };
    } catch (error) {
      console.error('Error aborting merge:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  // ========================================
  // HU-071: Remote Repository Synchronization
  // ========================================

  /**
   * Get list of remotes
   * HU-071: List remotes
   */
  async getRemotes(
    projectPath: string
  ): Promise<{ success: boolean; data?: RemoteInfo[]; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      const { stdout } = await execAsync('git remote -v', { cwd: projectPath });
      const lines = stdout.split('\n').filter(line => line.trim());

      const remotesMap = new Map<string, RemoteInfo>();

      for (const line of lines) {
        const match = line.match(/^(\S+)\s+(\S+)\s+\((fetch|push)\)$/);
        if (match) {
          const [, name, url, type] = match;

          if (!remotesMap.has(name)) {
            remotesMap.set(name, { name, url });
          }

          const remote = remotesMap.get(name)!;
          if (type === 'fetch') {
            remote.fetchUrl = url;
          } else if (type === 'push') {
            remote.pushUrl = url;
          }

          // Determine auth type from URL
          if (url.startsWith('git@') || url.startsWith('ssh://')) {
            remote.authType = 'ssh';
          } else if (url.startsWith('http://') || url.startsWith('https://')) {
            remote.authType = 'https';
          } else {
            remote.authType = 'none';
          }
        }
      }

      return { success: true, data: Array.from(remotesMap.values()) };
    } catch (error) {
      console.error('Error getting remotes:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Add a remote repository
   * HU-071: Add remote
   */
  async addRemote(
    projectPath: string,
    name: string,
    url: string,
    auth?: RemoteAuth
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      // Add the remote
      await execAsync(`git remote add "${name}" "${url}"`, { cwd: projectPath });

      // Configure authentication if provided
      if (auth) {
        if (auth.type === 'https' && auth.username && auth.token) {
          // Store credentials using git credential helper
          if (auth.saveCredentials) {
            // Configure credential helper to store credentials
            await execAsync('git config credential.helper store', { cwd: projectPath });
          }

          // Note: For security, we don't store the token in git config
          // The user will need to provide it when prompted or use credential helper
        }
        // SSH authentication is handled by the system's SSH keys
      }

      return { success: true };
    } catch (error) {
      console.error('Error adding remote:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Remove a remote repository
   * HU-071: Remove remote
   */
  async removeRemote(
    projectPath: string,
    name: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      await execAsync(`git remote remove "${name}"`, { cwd: projectPath });
      return { success: true };
    } catch (error) {
      console.error('Error removing remote:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Fetch from remote
   * HU-071: Fetch from remote
   */
  async fetch(
    projectPath: string,
    remote: string = 'origin',
    maxRetries: number = 4
  ): Promise<{ success: boolean; error?: string }> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (!await this.isGitRepo(projectPath)) {
          return { success: false, error: 'Not a git repository' };
        }

        await execAsync(`git fetch "${remote}"`, { cwd: projectPath, timeout: 30000 });
        return { success: true };
      } catch (error) {
        lastError = error as Error;
        const errorMsg = lastError.message.toLowerCase();

        // Check if it's a network error that we should retry
        if (errorMsg.includes('network') ||
            errorMsg.includes('timeout') ||
            errorMsg.includes('connection') ||
            errorMsg.includes('could not resolve host')) {

          if (attempt < maxRetries) {
            // Exponential backoff: 2s, 4s, 8s, 16s
            const delay = Math.pow(2, attempt + 1) * 1000;
            console.log(`Fetch attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }
        }

        // For non-network errors or if we've exhausted retries, fail immediately
        break;
      }
    }

    console.error('Error fetching from remote:', lastError);
    return { success: false, error: lastError?.message || 'Unknown error' };
  }

  /**
   * Get sync status with remote
   * HU-071: Get sync status
   */
  async getSyncStatus(
    projectPath: string,
    remote: string = 'origin'
  ): Promise<{ success: boolean; data?: SyncStatus; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      // Fetch latest from remote
      await this.fetch(projectPath, remote);

      // Get current branch
      const { stdout: branchOutput } = await execAsync('git branch --show-current', { cwd: projectPath });
      const currentBranch = branchOutput.trim();

      let ahead = 0;
      let behind = 0;
      let diverged = false;

      try {
        // Get ahead/behind count
        const { stdout: aheadBehind } = await execAsync(
          `git rev-list --left-right --count HEAD...${remote}/${currentBranch}`,
          { cwd: projectPath }
        );
        const [aheadStr, behindStr] = aheadBehind.trim().split('\t');
        ahead = parseInt(aheadStr) || 0;
        behind = parseInt(behindStr) || 0;
        diverged = ahead > 0 && behind > 0;
      } catch {
        // No upstream configured or no remote branch
        ahead = 0;
        behind = 0;
      }

      return {
        success: true,
        data: {
          ahead,
          behind,
          canPush: ahead > 0,
          canPull: behind > 0,
          diverged,
          lastSync: new Date()
        }
      };
    } catch (error) {
      console.error('Error getting sync status:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Push to remote
   * HU-071: Push to remote
   */
  async push(
    projectPath: string,
    options: PushPullOptions = {},
    maxRetries: number = 4
  ): Promise<{ success: boolean; data?: PushPullResult; error?: string }> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (!await this.isGitRepo(projectPath)) {
          return { success: false, error: 'Not a git repository' };
        }

        const remote = options.remote || 'origin';
        const branch = options.branch || (await execAsync('git branch --show-current', { cwd: projectPath })).stdout.trim();

        // Build push command
        let pushCmd = `git push`;
        if (options.setUpstream) {
          pushCmd += ` -u`;
        }
        if (options.force) {
          pushCmd += ` --force`;
        }
        pushCmd += ` "${remote}" "${branch}"`;

        await execAsync(pushCmd, { cwd: projectPath, timeout: 60000 });

        return {
          success: true,
          data: {
            success: true,
            message: `Successfully pushed to ${remote}/${branch}`
          }
        };
      } catch (error) {
        lastError = error as Error;
        const errorMsg = lastError.message.toLowerCase();

        // Check if it's a network error that we should retry
        if (errorMsg.includes('network') ||
            errorMsg.includes('timeout') ||
            errorMsg.includes('connection') ||
            errorMsg.includes('could not resolve host')) {

          if (attempt < maxRetries) {
            // Exponential backoff: 2s, 4s, 8s, 16s
            const delay = Math.pow(2, attempt + 1) * 1000;
            console.log(`Push attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }
        }

        // Check for specific error conditions
        if (errorMsg.includes('rejected') || errorMsg.includes('non-fast-forward')) {
          return {
            success: false,
            error: 'Push rejected. Pull the latest changes first or use force push.'
          };
        }

        if (errorMsg.includes('403') || errorMsg.includes('authentication') || errorMsg.includes('permission denied')) {
          return {
            success: false,
            error: 'Authentication failed. Please check your credentials.'
          };
        }

        break;
      }
    }

    console.error('Error pushing to remote:', lastError);
    return { success: false, error: lastError?.message || 'Unknown error' };
  }

  /**
   * Pull from remote
   * HU-071: Pull from remote
   */
  async pull(
    projectPath: string,
    options: PushPullOptions = {},
    maxRetries: number = 4
  ): Promise<{ success: boolean; data?: PushPullResult; error?: string }> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (!await this.isGitRepo(projectPath)) {
          return { success: false, error: 'Not a git repository' };
        }

        const remote = options.remote || 'origin';
        const branch = options.branch || (await execAsync('git branch --show-current', { cwd: projectPath })).stdout.trim();

        // Check for uncommitted changes
        const { stdout: statusOutput } = await execAsync('git status --porcelain', { cwd: projectPath });
        const hasChanges = statusOutput.trim().length > 0;
        let stashed = false;

        if (hasChanges && options.stash) {
          // Stash changes
          await execAsync('git stash push -m "Auto-stash before pull"', { cwd: projectPath });
          stashed = true;
        } else if (hasChanges) {
          return {
            success: false,
            error: 'You have uncommitted changes. Please commit or stash them before pulling.'
          };
        }

        try {
          // Pull from remote
          await execAsync(`git pull "${remote}" "${branch}"`, { cwd: projectPath, timeout: 60000 });

          // Pop stash if we stashed
          if (stashed) {
            try {
              await execAsync('git stash pop', { cwd: projectPath });
            } catch (stashError) {
              return {
                success: true,
                data: {
                  success: true,
                  message: 'Pull successful, but failed to apply stashed changes. Please apply stash manually.',
                  stashed: true
                }
              };
            }
          }

          return {
            success: true,
            data: {
              success: true,
              message: `Successfully pulled from ${remote}/${branch}`,
              stashed
            }
          };
        } catch (pullError) {
          // Check if there are merge conflicts
          const { stdout: conflictStatus } = await execAsync('git status --porcelain', { cwd: projectPath });
          const conflicts = conflictStatus
            .split('\n')
            .filter(line => line.startsWith('UU') || line.startsWith('AA'))
            .map(line => line.substring(3).trim());

          if (conflicts.length > 0) {
            return {
              success: true,
              data: {
                success: false,
                message: 'Pull completed but there are merge conflicts',
                conflicts,
                stashed
              }
            };
          }

          throw pullError;
        }
      } catch (error) {
        lastError = error as Error;
        const errorMsg = lastError.message.toLowerCase();

        // Check if it's a network error that we should retry
        if (errorMsg.includes('network') ||
            errorMsg.includes('timeout') ||
            errorMsg.includes('connection') ||
            errorMsg.includes('could not resolve host')) {

          if (attempt < maxRetries) {
            // Exponential backoff: 2s, 4s, 8s, 16s
            const delay = Math.pow(2, attempt + 1) * 1000;
            console.log(`Pull attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }
        }

        break;
      }
    }

    console.error('Error pulling from remote:', lastError);
    return { success: false, error: lastError?.message || 'Unknown error' };
  }

  /**
   * Sync with remote (pull + push)
   * HU-071: Sync with remote
   */
  async sync(
    projectPath: string,
    options: PushPullOptions = {}
  ): Promise<{ success: boolean; data?: PushPullResult; error?: string }> {
    try {
      // First pull
      const pullResult = await this.pull(projectPath, { ...options, stash: true });
      if (!pullResult.success) {
        return pullResult;
      }

      // Check if there are conflicts
      if (pullResult.data?.conflicts && pullResult.data.conflicts.length > 0) {
        return pullResult; // Return with conflict info
      }

      // Then push
      const pushResult = await this.push(projectPath, options);
      return pushResult;
    } catch (error) {
      console.error('Error syncing with remote:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Get list of stashes
   * HU-071: List stashes
   */
  async getStashes(
    projectPath: string
  ): Promise<{ success: boolean; data?: StashEntry[]; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      const { stdout } = await execAsync('git stash list', { cwd: projectPath });
      const lines = stdout.split('\n').filter(line => line.trim());

      const stashes: StashEntry[] = lines.map((line, index) => {
        // Format: stash@{0}: WIP on main: abc1234 commit message
        const match = line.match(/stash@\{(\d+)\}:\s+(.+?):\s+(.+)/);
        if (match) {
          const [, indexStr, branch, message] = match;
          return {
            index: parseInt(indexStr),
            message,
            branch,
            timestamp: new Date() // Git stash doesn't provide timestamp in list
          };
        }
        return {
          index,
          message: line,
          branch: '',
          timestamp: new Date()
        };
      });

      return { success: true, data: stashes };
    } catch (error) {
      console.error('Error getting stashes:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * HU-072: Set user identity for a specific project
   */
  async setUserIdentity(
    projectPath: string,
    name: string,
    email: string,
    useGlobal: boolean = false
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      if (useGlobal) {
        // Clear local config if using global
        try {
          await execAsync('git config --local --unset user.name', { cwd: projectPath });
        } catch { /* ignore if not set */ }
        try {
          await execAsync('git config --local --unset user.email', { cwd: projectPath });
        } catch { /* ignore if not set */ }
      } else {
        // Set local config
        await execAsync(`git config --local user.name "${name}"`, { cwd: projectPath });
        await execAsync(`git config --local user.email "${email}"`, { cwd: projectPath });
      }

      return { success: true };
    } catch (error) {
      console.error('Error setting user identity:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * HU-072: Write .gitignore file
   */
  async writeGitignore(
    projectPath: string,
    patterns: string[]
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      const gitignorePath = path.join(projectPath, '.gitignore');
      const content = patterns.join('\n') + '\n';
      await fs.writeFile(gitignorePath, content, 'utf-8');

      return { success: true };
    } catch (error) {
      console.error('Error writing .gitignore:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * HU-072: Read .gitignore file
   */
  async readGitignore(
    projectPath: string
  ): Promise<{ success: boolean; data?: string[]; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      const gitignorePath = path.join(projectPath, '.gitignore');
      if (!await fs.pathExists(gitignorePath)) {
        return { success: true, data: [] };
      }

      const content = await fs.readFile(gitignorePath, 'utf-8');
      const patterns = content.split('\n').filter(line => line.trim());

      return { success: true, data: patterns };
    } catch (error) {
      console.error('Error reading .gitignore:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * HU-072: Get current local user identity
   */
  async getUserIdentity(
    projectPath: string
  ): Promise<{ success: boolean; data?: { name: string; email: string }; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      let name = '';
      let email = '';

      try {
        const { stdout: nameOut } = await execAsync('git config --local user.name', { cwd: projectPath });
        name = nameOut.trim();
      } catch { /* ignore if not set */ }

      try {
        const { stdout: emailOut } = await execAsync('git config --local user.email', { cwd: projectPath });
        email = emailOut.trim();
      } catch { /* ignore if not set */ }

      return { success: true, data: { name, email } };
    } catch (error) {
      console.error('Error getting user identity:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * HU-072: Check if a branch is protected
   */
  isProtectedBranch(branchName: string, protectedBranches: string[]): boolean {
    return protectedBranches.includes(branchName);
  }

  /**
   * HU-072: Validate commit message
   */
  validateCommitMessage(message: string): { valid: boolean; error?: string } {
    if (!message || message.trim().length === 0) {
      return { valid: false, error: 'Commit message is required' };
    }
    if (message.trim().length < 3) {
      return { valid: false, error: 'Commit message must be at least 3 characters' };
    }
    return { valid: true };
  }

  // ========================================
  // HU-091: Discard Changes (Git Reset/Checkout)
  // ========================================

  /**
   * Discard changes in specific files or all files
   * HU-091: Discard changes
   */
  async discardChanges(
    projectPath: string,
    files?: string[]
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      if (files && files.length > 0) {
        // Discard specific files
        for (const file of files) {
          try {
            // Use checkout to discard changes in working directory
            await execAsync(`git checkout -- "${file}"`, { cwd: projectPath });
          } catch (error) {
            console.error(`Error discarding changes in ${file}:`, error);
            // Continue with other files even if one fails
          }
        }
      } else {
        // Discard all changes
        // First, unstage all changes
        await execAsync('git reset HEAD', { cwd: projectPath });
        // Then, discard all changes in working directory
        await execAsync('git checkout -- .', { cwd: projectPath });
        // Clean untracked files
        await execAsync('git clean -fd', { cwd: projectPath });
      }

      return { success: true };
    } catch (error) {
      console.error('Error discarding changes:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Get list of files with changes (for discard UI)
   * HU-091: Get detailed file list
   */
  async getChangedFiles(
    projectPath: string
  ): Promise<{ success: boolean; data?: Array<{
    path: string;
    status: 'modified' | 'added' | 'deleted' | 'renamed' | 'untracked';
    staged: boolean;
  }>; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      const { stdout } = await execAsync('git status --porcelain', { cwd: projectPath });
      const lines = stdout.split('\n').filter(line => line.trim());

      const files = lines.map(line => {
        const statusCode = line.substring(0, 2);
        const filePath = line.substring(3).trim();

        let status: 'modified' | 'added' | 'deleted' | 'renamed' | 'untracked' = 'modified';
        let staged = false;

        // Parse status code (XY format where X=staged, Y=unstaged)
        const stagedStatus = statusCode[0];
        const unstagedStatus = statusCode[1];

        // Determine if staged
        staged = stagedStatus !== ' ' && stagedStatus !== '?';

        // Determine file status
        if (statusCode === '??') {
          status = 'untracked';
        } else if (statusCode.startsWith('R')) {
          status = 'renamed';
        } else if (stagedStatus === 'A' || unstagedStatus === 'A') {
          status = 'added';
        } else if (stagedStatus === 'D' || unstagedStatus === 'D') {
          status = 'deleted';
        } else if (stagedStatus === 'M' || unstagedStatus === 'M') {
          status = 'modified';
        }

        return {
          path: filePath,
          status,
          staged
        };
      });

      return { success: true, data: files };
    } catch (error) {
      console.error('Error getting changed files:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  // ========================================
  // HU-094: Branch Comparison (Enhanced)
  // ========================================

  /**
   * Compare two branches with detailed diff information
   * HU-094: Enhanced branch comparison
   */
  async compareBranchesDetailed(
    projectPath: string,
    base: string,
    compare: string
  ): Promise<{
    success: boolean;
    data?: {
      ahead: number;
      behind: number;
      diff: string;
      filesChanged: Array<{
        path: string;
        insertions: number;
        deletions: number;
      }>;
    };
    error?: string;
  }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      // Get commits ahead
      const { stdout: aheadOutput } = await execAsync(
        `git rev-list --count ${base}..${compare}`,
        { cwd: projectPath }
      );
      const ahead = parseInt(aheadOutput.trim()) || 0;

      // Get commits behind
      const { stdout: behindOutput } = await execAsync(
        `git rev-list --count ${compare}..${base}`,
        { cwd: projectPath }
      );
      const behind = parseInt(behindOutput.trim()) || 0;

      // Get diff statistics
      const { stdout: diffStat } = await execAsync(
        `git diff ${base}...${compare} --stat`,
        { cwd: projectPath }
      );

      // Get detailed file changes
      const { stdout: diffNumstat } = await execAsync(
        `git diff ${base}...${compare} --numstat`,
        { cwd: projectPath }
      );

      const filesChanged = diffNumstat
        .split('\n')
        .filter(line => line.trim())
        .map(line => {
          const [insertions, deletions, path] = line.split('\t');
          return {
            path: path.trim(),
            insertions: parseInt(insertions) || 0,
            deletions: parseInt(deletions) || 0
          };
        });

      return {
        success: true,
        data: {
          ahead,
          behind,
          diff: diffStat,
          filesChanged
        }
      };
    } catch (error) {
      console.error('Error comparing branches:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Apply a stash
   * HU-095: Apply stash (with or without removing)
   */
  async applyStashByIndex(
    projectPath: string,
    index: number,
    pop: boolean = false
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      const command = pop ? `git stash pop stash@{${index}}` : `git stash apply stash@{${index}}`;
      await execAsync(command, { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error applying stash:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Drop (delete) a stash
   * HU-095: Drop stash
   */
  async dropStash(
    projectPath: string,
    index: number
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      await execAsync(`git stash drop stash@{${index}}`, { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error dropping stash:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Create a stash with a message
   * HU-095: Create stash
   */
  async createStash(
    projectPath: string,
    message: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!await this.isGitRepo(projectPath)) {
        return { success: false, error: 'Not a git repository' };
      }

      await execAsync(`git stash push -m "${message.replace(/"/g, '\\"')}"`, { cwd: projectPath });

      return { success: true };
    } catch (error) {
      console.error('Error creating stash:', error);
      return { success: false, error: (error as Error).message };
    }
  }
}
