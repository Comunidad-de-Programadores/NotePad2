import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/Button';
import { FolderOpen, HardDrive } from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceProvider';

export const WorkspaceSetupModal: React.FC = () => {
  const { isInitialized, fileSystemEnabled, initializeWorkspace, selectWorkspaceFolder } = useWorkspace();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);

  // Get default path based on platform
  const getDefaultPath = () => {
    const platform = window.electronAPI?.platform || 'linux';
    const userHome = '~'; // Placeholder, will be replaced by actual path

    switch (platform) {
      case 'win32':
        return 'C:\\Users\\{usuario}\\Documents\\Bloc de Notas 2';
      case 'darwin':
        return `${userHome}/Documents/Bloc de Notas 2`;
      default:
        return `${userHome}/Documents/Bloc de Notas 2`;
    }
  };

  const handleUseDefaultPath = async () => {
    setIsLoading(true);
    try {
      await initializeWorkspace();
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectCustomPath = async () => {
    const path = await selectWorkspaceFolder();
    if (path) {
      setSelectedPath(path);
    }
  };

  const handleUseCustomPath = async () => {
    if (!selectedPath) return;

    setIsLoading(true);
    try {
      await initializeWorkspace(selectedPath);
    } finally {
      setIsLoading(false);
    }
  };

  // Don't show modal if file system is not enabled or if already initialized
  if (!fileSystemEnabled || isInitialized) {
    return null;
  }

  return (
    <Dialog open={!isInitialized}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl">Bienvenido a Bloc de Notas 2</DialogTitle>
          <DialogDescription>
            Elige dónde deseas guardar tus notas. Tus archivos se almacenarán como Markdown para
            que puedas editarlos con otras herramientas.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Default Location Option */}
          <div className="border rounded-lg p-6 hover:border-blue-500 transition-colors">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <HardDrive className="w-6 h-6 text-blue-600 dark:text-blue-300" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-2">Ubicación recomendada</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Usar la ubicación predeterminada en tu carpeta de Documentos:
                </p>
                <code className="text-xs bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded block mb-4">
                  {getDefaultPath()}
                </code>
                <Button onClick={handleUseDefaultPath} disabled={isLoading} className="w-full">
                  {isLoading ? 'Creando workspace...' : 'Usar ubicación recomendada'}
                </Button>
              </div>
            </div>
          </div>

          {/* Custom Location Option */}
          <div className="border rounded-lg p-6 hover:border-green-500 transition-colors">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                <FolderOpen className="w-6 h-6 text-green-600 dark:text-green-300" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-2">Ubicación personalizada</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Elige una carpeta diferente para guardar tus notas:
                </p>
                {selectedPath && (
                  <code className="text-xs bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded block mb-3">
                    {selectedPath}
                  </code>
                )}
                <div className="flex gap-2">
                  <Button
                    onClick={handleSelectCustomPath}
                    disabled={isLoading}
                    variant="outline"
                    className="flex-1"
                  >
                    <FolderOpen className="w-4 h-4 mr-2" />
                    Seleccionar carpeta
                  </Button>
                  {selectedPath && (
                    <Button
                      onClick={handleUseCustomPath}
                      disabled={isLoading}
                      className="flex-1"
                    >
                      {isLoading ? 'Creando workspace...' : 'Usar esta ubicación'}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <span>ℹ️</span>
              ¿Qué se creará?
            </h4>
            <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-1 ml-6">
              <li>📁 Proyectos/ - Tus proyectos y páginas</li>
              <li>📁 Templates/ - Plantillas personalizadas</li>
              <li>📁 Archivados/ - Notas archivadas</li>
              <li>⚙️ .blocnotas/ - Configuración de la app</li>
            </ul>
          </div>

          {/* Compatibility Info */}
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            <p>✅ Compatible con Obsidian, VSCode, Typora y cualquier editor de Markdown</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
