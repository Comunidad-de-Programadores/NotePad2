import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import { Button } from '@/components/ui/Button'
import {
  ImageIcon,
  Video,
  File,
  Trash2,
  Archive,
  Search,
  HardDrive,
  Settings,
  CheckSquare,
  Square,
  AlertCircle,
} from 'lucide-react'

interface Asset {
  id: string
  originalName: string
  storedName: string
  path: string
  relativePath: string
  type: 'image' | 'video' | 'audio' | 'file'
  size: number
  mimeType: string
  addedAt: Date
  usedIn: string[]
}

type AssetFilter = 'all' | 'used' | 'unused'

export function AssetsTab() {
  const { t } = useTranslation()
  const { assets: assetSettings, updateAssets } = useAppStore()
  const { selectedProjectId } = useNotesStore()
  const [scanning, setScanning] = useState(false)
  const [assets, setAssets] = useState<Asset[]>([])
  const [filter, setFilter] = useState<AssetFilter>('all')
  const [selectedAssets, setSelectedAssets] = useState<Set<string>>(new Set())
  const [deleting, setDeleting] = useState(false)
  const [archiving, setArchiving] = useState(false)

  // Scan for assets
  const handleScan = async () => {
    if (!selectedProjectId) {
      alert(t('settings.assets.noProjectSelected'))
      return
    }

    try {
      setScanning(true)
      const result = await window.electronAPI?.assets.findOrphaned(selectedProjectId)
      if (result && result.success && result.assets) {
        setAssets(result.assets)
      }
    } catch (error) {
      console.error('Error scanning assets:', error)
      alert(t('settings.assets.scanError'))
    } finally {
      setScanning(false)
    }
  }

  // Filter assets
  const filteredAssets = assets.filter((asset) => {
    if (filter === 'used') return asset.usedIn.length > 0
    if (filter === 'unused') return asset.usedIn.length === 0
    return true
  })

  // Toggle asset selection
  const toggleAsset = (assetPath: string) => {
    const newSelection = new Set(selectedAssets)
    if (newSelection.has(assetPath)) {
      newSelection.delete(assetPath)
    } else {
      newSelection.add(assetPath)
    }
    setSelectedAssets(newSelection)
  }

  // Select all visible assets
  const toggleSelectAll = () => {
    if (selectedAssets.size === filteredAssets.length) {
      setSelectedAssets(new Set())
    } else {
      setSelectedAssets(new Set(filteredAssets.map((a) => a.path)))
    }
  }

  // Delete selected assets
  const handleDelete = async () => {
    if (selectedAssets.size === 0) return

    const confirmed = confirm(
      t('settings.assets.deleteConfirm', { count: selectedAssets.size })
    )
    if (!confirmed) return

    try {
      setDeleting(true)
      await window.electronAPI?.assets.delete(Array.from(selectedAssets))
      // Remove deleted assets from list
      setAssets(assets.filter((a) => !selectedAssets.has(a.path)))
      setSelectedAssets(new Set())
    } catch (error) {
      console.error('Error deleting assets:', error)
      alert(t('settings.assets.deleteError'))
    } finally {
      setDeleting(false)
    }
  }

  // Archive selected assets
  const handleArchive = async () => {
    if (selectedAssets.size === 0 || !selectedProjectId) return

    try {
      setArchiving(true)
      await window.electronAPI?.assets.archive(selectedProjectId, Array.from(selectedAssets))
      // Remove archived assets from list
      setAssets(assets.filter((a) => !selectedAssets.has(a.path)))
      setSelectedAssets(new Set())
    } catch (error) {
      console.error('Error archiving assets:', error)
      alert(t('settings.assets.archiveError'))
    } finally {
      setArchiving(false)
    }
  }

  // Format file size
  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  // Get asset icon
  const getAssetIcon = (type: string) => {
    switch (type) {
      case 'image':
        return <ImageIcon className="h-4 w-4" />
      case 'video':
        return <Video className="h-4 w-4" />
      default:
        return <File className="h-4 w-4" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Compression Settings Section */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Settings className="h-5 w-5 text-muted-foreground" />
          <h3 className="text-lg font-semibold">{t('settings.assets.compression')}</h3>
        </div>

        <div className="space-y-4 rounded-lg border border-border bg-background/50 p-4">
          {/* Auto-compress toggle */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium">
                {t('settings.assets.autoCompress')}
              </label>
              <p className="text-xs text-muted-foreground">
                {t('settings.assets.autoCompressDesc')}
              </p>
            </div>
            <input
              type="checkbox"
              checked={assetSettings.compressImagesAutomatically}
              onChange={(e) =>
                updateAssets({ compressImagesAutomatically: e.target.checked })
              }
              className="h-4 w-4 rounded border-gray-300"
            />
          </div>

          {/* Quality slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">
                {t('settings.assets.quality')}
              </label>
              <span className="text-sm text-muted-foreground">
                {assetSettings.compressionQuality}%
              </span>
            </div>
            <input
              type="range"
              min="50"
              max="100"
              value={assetSettings.compressionQuality}
              onChange={(e) =>
                updateAssets({ compressionQuality: parseInt(e.target.value) })
              }
              disabled={!assetSettings.compressImagesAutomatically}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>{t('settings.assets.lowerQuality')}</span>
              <span>{t('settings.assets.higherQuality')}</span>
            </div>
          </div>

          {/* Resize toggle */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium">
                {t('settings.assets.resizeLarge')}
              </label>
              <p className="text-xs text-muted-foreground">
                {t('settings.assets.resizeLargeDesc')}
              </p>
            </div>
            <input
              type="checkbox"
              checked={assetSettings.resizeLargeImages}
              onChange={(e) => updateAssets({ resizeLargeImages: e.target.checked })}
              disabled={!assetSettings.compressImagesAutomatically}
              className="h-4 w-4 rounded border-gray-300"
            />
          </div>
        </div>
      </div>

      {/* Assets Cleanup Section */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <HardDrive className="h-5 w-5 text-muted-foreground" />
          <h3 className="text-lg font-semibold">{t('settings.assets.cleanup')}</h3>
        </div>

        {/* Scan button and filters */}
        <div className="flex items-center gap-2 mb-4">
          <Button
            onClick={handleScan}
            disabled={scanning || !selectedProjectId}
            variant="outline"
            className="gap-2"
          >
            <Search className="h-4 w-4" />
            {scanning ? t('settings.assets.scanning') : t('settings.assets.scanUnused')}
          </Button>

          {assets.length > 0 && (
            <>
              <div className="flex gap-1 ml-auto">
                <Button
                  variant={filter === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilter('all')}
                >
                  {t('settings.assets.all')} ({assets.length})
                </Button>
                <Button
                  variant={filter === 'used' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilter('used')}
                >
                  {t('settings.assets.used')} (
                  {assets.filter((a) => a.usedIn.length > 0).length})
                </Button>
                <Button
                  variant={filter === 'unused' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilter('unused')}
                >
                  {t('settings.assets.unused')} (
                  {assets.filter((a) => a.usedIn.length === 0).length})
                </Button>
              </div>
            </>
          )}
        </div>

        {/* Bulk actions */}
        {filteredAssets.length > 0 && (
          <div className="flex items-center gap-2 mb-4 p-3 rounded-lg bg-muted/50">
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-2 text-sm font-medium"
            >
              {selectedAssets.size === filteredAssets.length ? (
                <CheckSquare className="h-4 w-4" />
              ) : (
                <Square className="h-4 w-4" />
              )}
              {selectedAssets.size > 0
                ? t('settings.assets.selectedCount', { count: selectedAssets.size })
                : t('settings.assets.selectAll')}
            </button>

            {selectedAssets.size > 0 && (
              <div className="flex gap-2 ml-auto">
                <Button
                  onClick={handleArchive}
                  disabled={archiving}
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  <Archive className="h-4 w-4" />
                  {t('settings.assets.archive')}
                </Button>
                <Button
                  onClick={handleDelete}
                  disabled={deleting}
                  variant="destructive"
                  size="sm"
                  className="gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  {t('settings.assets.delete')}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Assets list */}
        <div className="space-y-2">
          {filteredAssets.length === 0 && assets.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <AlertCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>{t('settings.assets.noAssets')}</p>
              {!selectedProjectId && (
                <p className="text-sm mt-1">{t('settings.assets.selectProjectFirst')}</p>
              )}
            </div>
          )}

          {filteredAssets.length === 0 && assets.length > 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <p>{t('settings.assets.noFilteredAssets')}</p>
            </div>
          )}

          {filteredAssets.map((asset) => (
            <div
              key={asset.path}
              className={`flex items-center gap-3 p-3 rounded-lg border ${
                selectedAssets.has(asset.path)
                  ? 'border-primary bg-primary/5'
                  : 'border-border bg-background/50'
              } hover:bg-muted/30 cursor-pointer transition-colors`}
              onClick={() => toggleAsset(asset.path)}
            >
              <input
                type="checkbox"
                checked={selectedAssets.has(asset.path)}
                onChange={() => toggleAsset(asset.path)}
                className="h-4 w-4 rounded border-gray-300"
                onClick={(e) => e.stopPropagation()}
              />

              <div className="flex items-center gap-2 flex-1 min-w-0">
                {getAssetIcon(asset.type)}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{asset.storedName}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{asset.type}</span>
                    <span>•</span>
                    <span>{formatSize(asset.size)}</span>
                    <span>•</span>
                    <span>
                      {asset.usedIn.length > 0
                        ? t('settings.assets.usedInPages', { count: asset.usedIn.length })
                        : t('settings.assets.notUsed')}
                    </span>
                  </div>
                </div>
              </div>

              {asset.usedIn.length === 0 && (
                <span className="text-xs bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 px-2 py-1 rounded">
                  {t('settings.assets.orphaned')}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
