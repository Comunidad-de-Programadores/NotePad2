// HU-074: Git not available on mobile dialog
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/Button'
import { Info, Cloud, HardDrive } from 'lucide-react'

interface GitNotAvailableDialogProps {
  open: boolean
  onClose: () => void
  hasSyncOption?: boolean
}

export function GitNotAvailableDialog({
  open,
  onClose,
  hasSyncOption = false,
}: GitNotAvailableDialogProps) {

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Info className="w-5 h-5 text-blue-500" />
            <DialogTitle>Este proyecto usa Git</DialogTitle>
          </div>
          <DialogDescription className="text-left space-y-3 pt-2">
            <p className="text-sm text-muted-foreground">
              El control de versiones Git no está disponible en móvil debido a la complejidad
              técnica de implementación.
            </p>

            <div className="bg-surface-accent rounded-lg p-3 space-y-2">
              <p className="text-sm font-medium flex items-center gap-2">
                <HardDrive className="w-4 h-4" />
                Tus cambios se guardarán normalmente
              </p>
              <p className="text-xs text-muted-foreground">
                Todas tus notas y modificaciones se guardan localmente en tu dispositivo.
              </p>
            </div>

            {hasSyncOption && (
              <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 space-y-2">
                <p className="text-sm font-medium flex items-center gap-2 text-blue-700 dark:text-blue-400">
                  <Cloud className="w-4 h-4" />
                  Opción recomendada
                </p>
                <p className="text-xs text-blue-600 dark:text-blue-300">
                  Puedes usar Dropbox o Google Drive para sincronizar tu carpeta de notas. Estos
                  servicios mantendrán automáticamente los commits de Git cuando sincronices desde
                  tu computadora.
                </p>
              </div>
            )}

            <div className="text-xs text-muted-foreground pt-2 border-t">
              <p className="font-medium mb-1">Recomendaciones:</p>
              <ul className="list-disc list-inside space-y-1 pl-2">
                <li>Edita y guarda tus notas normalmente</li>
                <li>Usa Git desde tu computadora de escritorio</li>
                <li>Sincroniza con servicios en la nube para acceso multiplataforma</li>
              </ul>
            </div>
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button onClick={onClose} variant="default" className="w-full">
            Entendido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
