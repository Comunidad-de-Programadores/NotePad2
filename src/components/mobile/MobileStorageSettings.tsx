// HU-074: Mobile storage settings component
import { useState, useEffect } from 'react'
import { Smartphone, FolderOpen, Cloud, CheckCircle, AlertCircle, Info } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { usePlatform } from '@/hooks/usePlatform'
import {
  createMobileFileSystemService,
  isMobileFileSystemAvailable,
} from '@/services/MobileFileSystemService'
import type { MobileStorageConfig } from '@/services/MobileFileSystemService'
import type { StoragePermission, SyncServiceInfo } from '@/types/platform'

export function MobileStorageSettings() {
  const platform = usePlatform()
  const [permission, setPermission] = useState<StoragePermission | null>(null)
  const [config, setConfig] = useState<MobileStorageConfig | null>(null)
  const [syncInfo, setSyncInfo] = useState<SyncServiceInfo | null>(null)
  const [loading, setLoading] = useState(false)

  // Check if mobile platform
  const isMobile = platform.type === 'android' || platform.type === 'ios'

  useEffect(() => {
    if (isMobile && isMobileFileSystemAvailable()) {
      loadMobileConfig()
    }
  }, [isMobile])

  const loadMobileConfig = async () => {
    const service = createMobileFileSystemService()
    if (!service) return

    const mobileConfig = service.getMobileConfig()
    setConfig(mobileConfig)

    // Check permissions
    const perm = await service.requestPermissions()
    setPermission(perm)

    // Detect sync service
    const sync = await service.detectSyncService()
    setSyncInfo(sync)
  }

  const requestPermissions = async () => {
    setLoading(true)
    try {
      const service = createMobileFileSystemService()
      if (!service) return

      const perm = await service.requestPermissions()
      setPermission(perm)
    } finally {
      setLoading(false)
    }
  }

  const initializeWorkspace = async () => {
    setLoading(true)
    try {
      const service = createMobileFileSystemService()
      if (!service) return

      const success = await service.initializeWorkspace()
      if (success) {
        // Reload config
        await loadMobileConfig()
      }
    } finally {
      setLoading(false)
    }
  }

  // Don't show on desktop
  if (!isMobile) {
    return null
  }

  return (
    <div className="space-y-6">
      {/* Platform Info */}
      <div className="flex items-start gap-3 p-4 bg-surface-accent rounded-lg">
        <Smartphone className="w-5 h-5 mt-0.5 text-primary" />
        <div className="flex-1 space-y-1">
          <h3 className="font-medium">Almacenamiento Móvil</h3>
          <p className="text-sm text-muted-foreground">
            Plataforma: {platform.type === 'ios' ? 'iOS' : 'Android'}
          </p>
        </div>
      </div>

      {/* Storage Location */}
      {config && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <FolderOpen className="w-4 h-4" />
            Ubicación de archivos
          </h4>

          <div className="p-3 bg-surface border border-border rounded-lg space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <p className="text-sm font-mono break-all">{config.defaultPath}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {platform.type === 'android'
                    ? 'Visible en la app "Files" de Android'
                    : 'Accesible desde la app "Archivos" de iOS'}
                </p>
              </div>
            </div>

            {/* Platform-specific features */}
            <div className="flex flex-wrap gap-2 pt-2 border-t">
              {config.supportsFilesApp && (
                <div className="flex items-center gap-1.5 text-xs bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 px-2 py-1 rounded">
                  <CheckCircle className="w-3 h-3" />
                  <span>Visible en Files app</span>
                </div>
              )}

              {platform.type === 'android' && config.usesSAF && (
                <div className="flex items-center gap-1.5 text-xs bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 px-2 py-1 rounded">
                  <Info className="w-3 h-3" />
                  <span>Storage Access Framework</span>
                </div>
              )}

              {platform.type === 'ios' && config.supportsICloud && (
                <div className="flex items-center gap-1.5 text-xs bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 px-2 py-1 rounded">
                  <Cloud className="w-3 h-3" />
                  <span>Compatible con iCloud</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Permissions */}
      {permission && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Permisos de almacenamiento</h4>

          <div
            className={`p-3 rounded-lg border ${
              permission.granted
                ? 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800'
                : 'bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800'
            }`}
          >
            <div className="flex items-start gap-3">
              {permission.granted ? (
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
              )}

              <div className="flex-1 space-y-2">
                <p className="text-sm font-medium">
                  {permission.granted ? 'Permisos concedidos' : 'Permisos requeridos'}
                </p>

                {permission.message && (
                  <p className="text-xs text-muted-foreground">{permission.message}</p>
                )}

                {!permission.granted && permission.canRequest && (
                  <Button
                    size="sm"
                    onClick={requestPermissions}
                    disabled={loading}
                    className="mt-2"
                  >
                    Solicitar permisos
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sync Service Detection */}
      {syncInfo && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <Cloud className="w-4 h-4" />
            Sincronización en la nube
          </h4>

          <div className="p-3 bg-surface border border-border rounded-lg space-y-2">
            {syncInfo.detected ? (
              <div className="flex items-start gap-2">
                <Cloud className="w-4 h-4 text-blue-500 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium capitalize">
                    Synced with {syncInfo.name}
                  </p>
                  {syncInfo.path && (
                    <p className="text-xs text-muted-foreground font-mono mt-1">{syncInfo.path}</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  No se detectó sincronización automática
                </p>
                <p className="text-xs text-muted-foreground">
                  Puedes usar Dropbox, Google Drive o iCloud Drive para sincronizar tus notas entre
                  dispositivos.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Initialize Workspace Button */}
      {permission?.granted && (
        <Button onClick={initializeWorkspace} disabled={loading} variant="outline" className="w-full">
          {loading ? 'Inicializando...' : 'Inicializar Workspace'}
        </Button>
      )}

      {/* Help Text */}
      <div className="text-xs text-muted-foreground space-y-2 p-3 bg-surface-accent rounded-lg">
        <p className="font-medium">Información importante:</p>
        <ul className="list-disc list-inside space-y-1 pl-2">
          {platform.type === 'android' && (
            <>
              <li>
                Los archivos se guardan en: <span className="font-mono">/storage/emulated/0/Documents/Bloc de Notas 2</span>
              </li>
              <li>Compatible con Google Drive auto-backup</li>
            </>
          )}

          {platform.type === 'ios' && (
            <>
              <li>Los archivos se guardan en el directorio de documentos de la app</li>
              <li>Accesible desde la app "Archivos" de iOS</li>
              <li>Opción de guardar en iCloud Drive disponible</li>
            </>
          )}

          <li>Git no está disponible en móvil (usa tu computadora para commits)</li>
        </ul>
      </div>
    </div>
  )
}
