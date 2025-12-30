/**
 * HU-072: Git Project Configuration Modal
 * Modal for configuring Git settings per project
 */

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/Checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/RadioGroup';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@radix-ui/react-tabs';
import { ScrollArea } from '@radix-ui/react-scroll-area';
import {
  DEFAULT_GIT_CONFIG,
  GITIGNORE_TEMPLATES,
  getGitIgnoreTemplate,
  isValidEmail,
  isValidBranchName,
  exportGitConfig,
  importGitConfig,
  mergeWithDefaults,
} from '@/utils/gitConfigUtils';
import {
  Settings,
  User,
  Clock,
  FileText,
  GitBranch,
  Shield,
  Download,
  Upload,
  RotateCcw,
  Save,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastProvider';
import type { GitIgnoreTemplate, GitProjectConfig } from '@/types/git';

interface GitSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  projectName: string;
  currentConfig?: GitProjectConfig;
  onSave: (config: GitProjectConfig) => void;
}

export default function GitSettingsModal({
  open,
  onOpenChange,
  projectId,
  projectName,
  currentConfig,
  onSave,
}: GitSettingsModalProps) {
  const { success, error } = useToast();
  const [config, setConfig] = useState<GitProjectConfig>(
    currentConfig ? mergeWithDefaults(currentConfig) : DEFAULT_GIT_CONFIG
  );
  const [gitignoreContent, setGitignoreContent] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<GitIgnoreTemplate>('Custom');
  const [newBranch, setNewBranch] = useState('');
  const [hasChanges, setHasChanges] = useState(false);

  // Load current .gitignore content when modal opens
  useEffect(() => {
    const loadGitConfig = async () => {
      if (!open) return;

      // Load .gitignore from file system
      if (window.electronAPI?.git) {
        try {
          const projectPath = await window.electronAPI.fileSystem.getProjectPath(projectId);
          if (projectPath.success && projectPath.path) {
            const gitignoreResult = await window.electronAPI.git.readGitignore(projectPath.path);
            if (gitignoreResult.success && gitignoreResult.data) {
              setGitignoreContent(gitignoreResult.data.join('\n'));
            }
          }
        } catch (error) {
          console.error('Error loading .gitignore:', error);
        }
      }

      if (currentConfig) {
        setConfig(mergeWithDefaults(currentConfig));
        // If ignorePatterns exist in config but not loaded from file, use them
        if (!gitignoreContent && currentConfig.ignorePatterns.length > 0) {
          setGitignoreContent(currentConfig.ignorePatterns.join('\n'));
        }
      }
      setHasChanges(false);
    };

    loadGitConfig();
  }, [open, currentConfig, projectId]);

  const handleSave = async () => {
    // Validate user identity if not using global
    if (!config.userIdentity.useGlobal) {
      if (!config.userIdentity.name || config.userIdentity.name.trim() === '') {
        error('Validation Error', 'Please enter a name for custom user identity.');
        return;
      }
      if (!isValidEmail(config.userIdentity.email)) {
        error('Validation Error', 'Please enter a valid email address.');
        return;
      }
    }

    // Validate auto-commit interval if enabled
    if (
      config.autoCommit.enabled &&
      config.autoCommit.triggers.interval !== undefined &&
      (config.autoCommit.triggers.interval < 1 || config.autoCommit.triggers.interval > 60)
    ) {
      error('Validation Error', 'Auto-commit interval must be between 1 and 60 minutes.');
      return;
    }

    // Parse .gitignore content into patterns
    const patterns = gitignoreContent
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'));

    const finalConfig: GitProjectConfig = {
      ...config,
      ignorePatterns: patterns,
    };

    // Apply configuration to Git repository
    if (window.electronAPI?.git) {
      try {
        const projectPath = await window.electronAPI.fileSystem.getProjectPath(projectId);
        if (projectPath.success && projectPath.path) {
          // Apply user identity
          const identityResult = await window.electronAPI.git.setUserIdentity(
            projectPath.path,
            config.userIdentity.name,
            config.userIdentity.email,
            config.userIdentity.useGlobal
          );

          if (!identityResult.success) {
            error('Error', `Failed to set user identity: ${identityResult.error}`);
            return;
          }

          // Write .gitignore
          const gitignoreResult = await window.electronAPI.git.writeGitignore(
            projectPath.path,
            patterns
          );

          if (!gitignoreResult.success) {
            error('Error', `Failed to write .gitignore: ${gitignoreResult.error}`);
            return;
          }
        }
      } catch (err) {
        console.error('Error applying Git config:', err);
        error('Error', 'Failed to apply Git configuration.');
        return;
      }
    }

    onSave(finalConfig);
    setHasChanges(false);
    success('Settings Saved', 'Git configuration has been updated successfully.');
    onOpenChange(false);
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset all settings to defaults?')) {
      setConfig(DEFAULT_GIT_CONFIG);
      setGitignoreContent('');
      setSelectedTemplate('Custom');
      setHasChanges(true);
      success('Settings Reset', 'All settings have been reset to defaults.');
    }
  };

  const handleExport = () => {
    const json = exportGitConfig(config);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `git-config-${projectName}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    success('Configuration Exported', 'Git configuration has been exported successfully.');
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const json = event.target?.result as string;
        const imported = importGitConfig(json);
        if (imported) {
          setConfig(imported);
          setGitignoreContent(imported.ignorePatterns.join('\n'));
          setHasChanges(true);
          success('Configuration Imported', 'Git configuration has been imported successfully.');
        } else {
          error('Import Failed', 'Invalid configuration file.');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleTemplateChange = (value: string) => {
    const template = value as GitIgnoreTemplate;
    setSelectedTemplate(template);
    const content = getGitIgnoreTemplate(template);
    setGitignoreContent(content);
    setHasChanges(true);
  };

  const handleAddProtectedBranch = () => {
    if (!newBranch.trim()) return;

    if (!isValidBranchName(newBranch)) {
      error('Invalid Branch Name', 'Please enter a valid branch name.');
      return;
    }

    if (config.protectedBranches.includes(newBranch)) {
      error('Branch Already Protected', 'This branch is already in the protected list.');
      return;
    }

    setConfig({
      ...config,
      protectedBranches: [...config.protectedBranches, newBranch],
    });
    setNewBranch('');
    setHasChanges(true);
  };

  const handleRemoveProtectedBranch = (branch: string) => {
    setConfig({
      ...config,
      protectedBranches: config.protectedBranches.filter((b) => b !== branch),
    });
    setHasChanges(true);
  };

  const updateConfig = (updates: Partial<GitProjectConfig>) => {
    setConfig({ ...config, ...updates });
    setHasChanges(true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Git Settings - {projectName}
          </DialogTitle>
          <DialogDescription>
            Configure Git settings specifically for this project
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="identity" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="identity" className="flex items-center gap-1">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">Identity</span>
            </TabsTrigger>
            <TabsTrigger value="auto-commit" className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              <span className="hidden sm:inline">Auto-commit</span>
            </TabsTrigger>
            <TabsTrigger value="ignore" className="flex items-center gap-1">
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">Ignore</span>
            </TabsTrigger>
            <TabsTrigger value="hooks" className="flex items-center gap-1">
              <GitBranch className="w-4 h-4" />
              <span className="hidden sm:inline">Hooks</span>
            </TabsTrigger>
            <TabsTrigger value="protection" className="flex items-center gap-1">
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Protection</span>
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[500px] mt-4">
            {/* User Identity Tab */}
            <TabsContent value="identity" className="space-y-4 p-4">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Author Information</h3>

                <RadioGroup
                  value={config.userIdentity.useGlobal ? 'global' : 'custom'}
                  onValueChange={(value) => {
                    updateConfig({
                      userIdentity: {
                        ...config.userIdentity,
                        useGlobal: value === 'global',
                      },
                    });
                  }}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="global" id="global" />
                    <Label htmlFor="global">Use global Git config</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="custom" id="custom" />
                    <Label htmlFor="custom">Use custom for this project</Label>
                  </div>
                </RadioGroup>

                {!config.userIdentity.useGlobal && (
                  <div className="space-y-4 ml-6 mt-4">
                    <div>
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        placeholder="Juan Pérez"
                        value={config.userIdentity.name}
                        onChange={(e) => {
                          updateConfig({
                            userIdentity: {
                              ...config.userIdentity,
                              name: e.target.value,
                            },
                          });
                        }}
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="juan@example.com"
                        value={config.userIdentity.email}
                        onChange={(e) => {
                          updateConfig({
                            userIdentity: {
                              ...config.userIdentity,
                              email: e.target.value,
                            },
                          });
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Auto-commit Tab */}
            <TabsContent value="auto-commit" className="space-y-4 p-4">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Auto-commit Settings</h3>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="enable-auto-commit"
                    checked={config.autoCommit.enabled}
                    onCheckedChange={(checked) => {
                      updateConfig({
                        autoCommit: {
                          ...config.autoCommit,
                          enabled: checked as boolean,
                        },
                      });
                    }}
                  />
                  <Label htmlFor="enable-auto-commit">Enable auto-commit</Label>
                </div>

                {config.autoCommit.enabled && (
                  <div className="space-y-4 ml-6">
                    <h4 className="font-medium">Triggers</h4>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="after-save"
                        checked={config.autoCommit.triggers.afterSave}
                        onCheckedChange={(checked) => {
                          updateConfig({
                            autoCommit: {
                              ...config.autoCommit,
                              triggers: {
                                ...config.autoCommit.triggers,
                                afterSave: checked as boolean,
                              },
                            },
                          });
                        }}
                      />
                      <Label htmlFor="after-save">After every save</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="interval"
                        checked={config.autoCommit.triggers.interval !== undefined}
                        onCheckedChange={(checked) => {
                          updateConfig({
                            autoCommit: {
                              ...config.autoCommit,
                              triggers: {
                                ...config.autoCommit.triggers,
                                interval: checked ? 5 : undefined,
                              },
                            },
                          });
                        }}
                      />
                      <Label htmlFor="interval">Every X minutes:</Label>
                      {config.autoCommit.triggers.interval !== undefined && (
                        <Input
                          type="number"
                          min="1"
                          max="60"
                          className="w-20"
                          value={config.autoCommit.triggers.interval}
                          onChange={(e) => {
                            updateConfig({
                              autoCommit: {
                                ...config.autoCommit,
                                triggers: {
                                  ...config.autoCommit.triggers,
                                  interval: parseInt(e.target.value) || 5,
                                },
                              },
                            });
                          }}
                        />
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="on-close"
                        checked={config.autoCommit.triggers.onClose}
                        onCheckedChange={(checked) => {
                          updateConfig({
                            autoCommit: {
                              ...config.autoCommit,
                              triggers: {
                                ...config.autoCommit.triggers,
                                onClose: checked as boolean,
                              },
                            },
                          });
                        }}
                      />
                      <Label htmlFor="on-close">When closing app</Label>
                    </div>

                    <div className="mt-4">
                      <Label htmlFor="message-template">Message template</Label>
                      <Input
                        id="message-template"
                        placeholder="Auto-save: {timestamp}"
                        value={config.autoCommit.messageTemplate}
                        onChange={(e) => {
                          updateConfig({
                            autoCommit: {
                              ...config.autoCommit,
                              messageTemplate: e.target.value,
                            },
                          });
                        }}
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Available placeholders: {'{timestamp}'}, {'{date}'}, {'{time}'}, {'{iso}'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* .gitignore Tab */}
            <TabsContent value="ignore" className="space-y-4 p-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">.gitignore</h3>
                  <Select value={selectedTemplate} onValueChange={handleTemplateChange}>
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="Select template" />
                    </SelectTrigger>
                    <SelectContent>
                      {GITIGNORE_TEMPLATES.map((template) => (
                        <SelectItem key={template.name} value={template.name}>
                          {template.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="gitignore-content">
                    Patterns to ignore (one per line)
                  </Label>
                  <Textarea
                    id="gitignore-content"
                    className="font-mono text-sm h-[350px]"
                    placeholder="# Add patterns to ignore&#10;*.tmp&#10;.DS_Store&#10;Assets/videos/*.mp4"
                    value={gitignoreContent}
                    onChange={(e) => {
                      setGitignoreContent(e.target.value);
                      setHasChanges(true);
                    }}
                  />
                </div>
              </div>
            </TabsContent>

            {/* Git Hooks Tab */}
            <TabsContent value="hooks" className="space-y-4 p-4">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Git Hooks (Advanced)</h3>
                <p className="text-sm text-muted-foreground">
                  Configure automated actions that run before or after commits
                </p>

                {/* Disclaimer */}
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 p-3 rounded-lg">
                  <p className="text-sm text-yellow-800 dark:text-yellow-300">
                    <strong>Note:</strong> Git hooks UI is available but automation is not yet implemented.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Pre-commit</h4>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="spell-check"
                          checked={config.hooks.preCommit?.includes('spell-check')}
                          onCheckedChange={(checked) => {
                            const preCommit = config.hooks.preCommit || [];
                            updateConfig({
                              hooks: {
                                ...config.hooks,
                                preCommit: checked
                                  ? [...preCommit, 'spell-check']
                                  : preCommit.filter((h) => h !== 'spell-check'),
                              },
                            });
                          }}
                        />
                        <Label htmlFor="spell-check">Run spell check</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="validate-markdown"
                          checked={config.hooks.preCommit?.includes('validate-markdown')}
                          onCheckedChange={(checked) => {
                            const preCommit = config.hooks.preCommit || [];
                            updateConfig({
                              hooks: {
                                ...config.hooks,
                                preCommit: checked
                                  ? [...preCommit, 'validate-markdown']
                                  : preCommit.filter((h) => h !== 'validate-markdown'),
                              },
                            });
                          }}
                        />
                        <Label htmlFor="validate-markdown">Validate Markdown</Label>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Post-commit</h4>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="backup"
                          checked={config.hooks.postCommit?.includes('backup')}
                          onCheckedChange={(checked) => {
                            const postCommit = config.hooks.postCommit || [];
                            updateConfig({
                              hooks: {
                                ...config.hooks,
                                postCommit: checked
                                  ? [...postCommit, 'backup']
                                  : postCommit.filter((h) => h !== 'backup'),
                              },
                            });
                          }}
                        />
                        <Label htmlFor="backup">Backup to external drive</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="notification"
                          checked={config.hooks.postCommit?.includes('notification')}
                          onCheckedChange={(checked) => {
                            const postCommit = config.hooks.postCommit || [];
                            updateConfig({
                              hooks: {
                                ...config.hooks,
                                postCommit: checked
                                  ? [...postCommit, 'notification']
                                  : postCommit.filter((h) => h !== 'notification'),
                              },
                            });
                          }}
                        />
                        <Label htmlFor="notification">Send notification</Label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Branch Protection Tab */}
            <TabsContent value="protection" className="space-y-4 p-4">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Branch Protection</h3>

                <div>
                  <Label htmlFor="new-branch">Protected branches</Label>
                  <div className="flex gap-2 mt-2">
                    <Input
                      id="new-branch"
                      placeholder="main"
                      value={newBranch}
                      onChange={(e) => setNewBranch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleAddProtectedBranch();
                        }
                      }}
                    />
                    <Button onClick={handleAddProtectedBranch}>Add</Button>
                  </div>
                </div>

                {config.protectedBranches.length > 0 && (
                  <div className="space-y-2">
                    {config.protectedBranches.map((branch) => (
                      <div
                        key={branch}
                        className="flex items-center justify-between p-2 bg-muted rounded"
                      >
                        <span className="font-mono text-sm">{branch}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveProtectedBranch(branch)}
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2 mt-4">
                  <h4 className="font-medium">Rules</h4>
                  <p className="text-xs text-muted-foreground">
                    Note: Branch protection rules will be enforced when committing or pushing
                  </p>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="require-message" defaultChecked disabled />
                    <Label htmlFor="require-message">Require commit message</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="prevent-force" defaultChecked disabled />
                    <Label htmlFor="prevent-force">Prevent force push</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="linear-history" disabled />
                    <Label htmlFor="linear-history">Require linear history</Label>
                  </div>
                </div>
              </div>
            </TabsContent>
          </ScrollArea>
        </Tabs>

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Button variant="outline" size="sm" onClick={handleImport}>
              <Upload className="w-4 h-4 mr-2" />
              Import
            </Button>
            <Button variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!hasChanges}>
              <Save className="w-4 h-4 mr-2" />
              Save Settings
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
