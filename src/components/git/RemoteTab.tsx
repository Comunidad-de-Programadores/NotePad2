/**
 * HU-071: Remote Repository Synchronization Tab
 * Manage remote repositories and sync operations
 */

import { useState, useEffect } from 'react';
import {
  Cloud,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Plus,
  Trash2,
  AlertCircle,
  Check,
  Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useGit } from '@/hooks/useGit';
import toast from 'react-hot-toast';
import type { RemoteInfo, SyncStatus } from '@/types/git';

export function RemoteTab() {
  const git = useGit();
  const [remotes, setRemotes] = useState<RemoteInfo[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showAddRemote, setShowAddRemote] = useState(false);
  const [newRemoteName, setNewRemoteName] = useState('origin');
  const [newRemoteUrl, setNewRemoteUrl] = useState('');
  const [selectedRemote, setSelectedRemote] = useState('origin');

  useEffect(() => {
    loadRemotes();
    loadSyncStatus();
  }, []);

  const loadRemotes = async () => {
    try {
      const remotesData = await git.getRemotes();
      setRemotes(remotesData);
      if (remotesData.length > 0 && !selectedRemote) {
        setSelectedRemote(remotesData[0].name);
      }
    } catch (error) {
      console.error('Error loading remotes:', error);
    }
  };

  const loadSyncStatus = async () => {
    if (!selectedRemote) return;

    try {
      const status = await git.getSyncStatus(selectedRemote);
      if (status) {
        setSyncStatus(status);
      }
    } catch (error) {
      console.error('Error loading sync status:', error);
    }
  };

  const handleAddRemote = async () => {
    if (!newRemoteName || !newRemoteUrl) {
      toast.error('Por favor completa todos los campos');
      return;
    }

    setIsLoading(true);
    try {
      await git.addRemoteFull(newRemoteName, newRemoteUrl);
      toast.success(`Remote '${newRemoteName}' agregado exitosamente`);
      setNewRemoteName('origin');
      setNewRemoteUrl('');
      setShowAddRemote(false);
      await loadRemotes();
    } catch (error) {
      console.error('Error adding remote:', error);
      toast.error('Error al agregar remote');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveRemote = async (name: string) => {
    if (!confirm(`¿Estás seguro de eliminar el remote '${name}'?`)) {
      return;
    }

    setIsLoading(true);
    try {
      await git.removeRemote(name);
      toast.success(`Remote '${name}' eliminado`);
      await loadRemotes();
    } catch (error) {
      console.error('Error removing remote:', error);
      toast.error('Error al eliminar remote');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFetch = async () => {
    setIsLoading(true);
    try {
      await git.fetch(selectedRemote);
      toast.success('Fetch completado');
      await loadSyncStatus();
    } catch (error) {
      console.error('Error fetching:', error);
      toast.error('Error al hacer fetch');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePush = async () => {
    setIsLoading(true);
    try {
      const result = await git.push({ remote: selectedRemote });
      if (result?.data?.success) {
        toast.success('Push completado exitosamente');
        await loadSyncStatus();
      }
    } catch (error: any) {
      console.error('Error pushing:', error);
      toast.error(error.message || 'Error al hacer push');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePull = async () => {
    setIsLoading(true);
    try {
      const result = await git.pull({ remote: selectedRemote, stash: true });
      if (result?.data?.conflicts && result.data.conflicts.length > 0) {
        toast.error('Conflictos detectados. Por favor resuélvelos manualmente.');
      } else if (result?.data?.success) {
        toast.success('Pull completado exitosamente');
        await loadSyncStatus();
      }
    } catch (error: any) {
      console.error('Error pulling:', error);
      toast.error(error.message || 'Error al hacer pull');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSync = async () => {
    setIsLoading(true);
    try {
      const result = await git.sync({ remote: selectedRemote });
      if (result?.data?.conflicts && result.data.conflicts.length > 0) {
        toast.error('Conflictos detectados. Por favor resuélvelos manualmente.');
      } else if (result?.data?.success) {
        toast.success('Sync completado exitosamente');
        await loadSyncStatus();
      }
    } catch (error: any) {
      console.error('Error syncing:', error);
      toast.error(error.message || 'Error al sincronizar');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cloud className="w-5 h-5 text-blue-500" />
          <h3 className="font-semibold text-gray-900 dark:text-white">
            Sincronización Remota
          </h3>
        </div>
        <button
          onClick={() => setShowAddRemote(!showAddRemote)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Remote
        </button>
      </div>

      {/* Add Remote Form */}
      {showAddRemote && (
        <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg space-y-3 border dark:border-gray-700">
          <h4 className="font-medium text-sm text-gray-900 dark:text-white">
            Add Remote Repository
          </h4>
          <div className="space-y-2">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Name:
              </label>
              <input
                type="text"
                value={newRemoteName}
                onChange={(e) => setNewRemoteName(e.target.value)}
                placeholder="origin"
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                URL:
              </label>
              <input
                type="text"
                value={newRemoteUrl}
                onChange={(e) => setNewRemoteUrl(e.target.value)}
                placeholder="https://github.com/user/repo.git"
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleAddRemote}
                disabled={isLoading}
                className="flex-1 px-3 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
              >
                Add
              </button>
              <button
                onClick={() => setShowAddRemote(false)}
                className="flex-1 px-3 py-2 text-sm bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remotes List */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Remotes configurados:
        </h4>
        {remotes.length === 0 ? (
          <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg text-center">
            <Cloud className="w-8 h-8 mx-auto text-gray-400 mb-2" />
            <p className="text-sm text-gray-600 dark:text-gray-400">
              No hay remotes configurados
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
              Agrega un remote para sincronizar con GitHub/GitLab
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {remotes.map((remote) => (
              <div
                key={remote.name}
                className={cn(
                  'p-3 rounded-lg border transition-colors cursor-pointer',
                  selectedRemote === remote.name
                    ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
                    : 'bg-gray-50 dark:bg-gray-900/50 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                )}
                onClick={() => {
                  setSelectedRemote(remote.name);
                  loadSyncStatus();
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-gray-900 dark:text-white">
                        {remote.name}
                      </span>
                      <span className={cn(
                        'px-2 py-0.5 text-xs rounded',
                        remote.authType === 'ssh'
                          ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                          : remote.authType === 'https'
                          ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                      )}>
                        {remote.authType?.toUpperCase() || 'NONE'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 truncate">
                      {remote.url}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveRemote(remote.name);
                    }}
                    className="p-1.5 hover:bg-red-100 dark:hover:bg-red-900/30 rounded transition-colors"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sync Status */}
      {syncStatus && selectedRemote && (
        <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-sm text-gray-900 dark:text-white">
              🌐 Remote: {selectedRemote}
            </h4>
            <button
              onClick={handleFetch}
              disabled={isLoading}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50"
            >
              <RefreshCw className={cn('w-3 h-3 inline', isLoading && 'animate-spin')} />
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-700 dark:text-gray-300">Status:</span>
              <div className="flex items-center gap-2">
                {syncStatus.ahead > 0 && (
                  <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                    <ArrowUp className="w-3 h-3" />
                    {syncStatus.ahead} ahead
                  </span>
                )}
                {syncStatus.behind > 0 && (
                  <span className="flex items-center gap-1 text-orange-600 dark:text-orange-400">
                    <ArrowDown className="w-3 h-3" />
                    {syncStatus.behind} behind
                  </span>
                )}
                {syncStatus.ahead === 0 && syncStatus.behind === 0 && (
                  <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                    <Check className="w-3 h-3" />
                    Up to date
                  </span>
                )}
              </div>
            </div>

            {syncStatus.diverged && (
              <div className="flex items-start gap-2 p-2 bg-orange-100 dark:bg-orange-900/30 rounded text-xs text-orange-700 dark:text-orange-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>Las ramas han divergido. Necesitas pull antes de push.</span>
              </div>
            )}

            {syncStatus.lastSync && (
              <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                <Clock className="w-3 h-3" />
                Last sync: {new Date(syncStatus.lastSync).toLocaleString()}
              </div>
            )}
          </div>

          {/* Sync Actions */}
          <div className="grid grid-cols-3 gap-2 mt-4">
            <button
              onClick={handlePull}
              disabled={isLoading || !syncStatus.canPull}
              className="flex items-center justify-center gap-2 px-3 py-2 text-sm bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowDown className="w-4 h-4" />
              Pull
            </button>
            <button
              onClick={handlePush}
              disabled={isLoading || !syncStatus.canPush}
              className="flex items-center justify-center gap-2 px-3 py-2 text-sm bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowUp className="w-4 h-4" />
              Push
            </button>
            <button
              onClick={handleSync}
              disabled={isLoading}
              className="flex items-center justify-center gap-2 px-3 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
              Sync
            </button>
          </div>
        </div>
      )}

      {/* Help Text */}
      <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-xs text-blue-700 dark:text-blue-300">
        <p className="font-medium mb-1">💡 Tips:</p>
        <ul className="list-disc list-inside space-y-1 text-blue-600 dark:text-blue-400">
          <li><strong>Pull:</strong> Descarga cambios del remoto</li>
          <li><strong>Push:</strong> Sube tus commits al remoto</li>
          <li><strong>Sync:</strong> Pull + Push en un solo paso</li>
        </ul>
      </div>
    </div>
  );
}
