import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/Button';
import { FolderOpen, HardDrive, Check, ChevronRight, ChevronLeft, FileText } from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceProvider';
import { useNotesStore } from '../../store/useNotesStore';
import { motion, AnimatePresence } from 'framer-motion';

interface WizardStep {
  id: number;
  title: string;
  description: string;
}

const steps: WizardStep[] = [
  {
    id: 1,
    title: '¡Bienvenido a Bloc de Notas 2!',
    description: 'Configuremos tu espacio de trabajo',
  },
  {
    id: 2,
    title: 'Ubicación del Workspace',
    description: 'Elige dónde guardar tus archivos',
  },
  {
    id: 3,
    title: 'Confirmación',
    description: 'Verifica tu configuración',
  },
];

export const WorkspaceSetupWizard: React.FC = () => {
  const { isInitialized, fileSystemEnabled, initializeWorkspace, selectWorkspaceFolder } =
    useWorkspace();
  const { addProject, addNote } = useNotesStore();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [useDefaultPath, setUseDefaultPath] = useState(true);
  const [createExampleProject, setCreateExampleProject] = useState(false);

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

  const handleSelectCustomPath = async () => {
    const path = await selectWorkspaceFolder();
    if (path) {
      setSelectedPath(path);
      setUseDefaultPath(false);
    }
  };

  const handleFinish = async () => {
    setIsLoading(true);
    try {
      const pathToUse = useDefaultPath ? undefined : selectedPath || undefined;
      await initializeWorkspace(pathToUse);

      // HU-105: Create example project using Zustand store (no Electron API needed)
      if (createExampleProject) {
        const projectId = addProject({
          name: 'Proyecto de Ejemplo',
          icon: '📝',
          color: '#0066ff',
          description: 'Un proyecto de ejemplo para explorar Bloc de Notas 2',
        });
        addNote({
          title: 'Bienvenido a Bloc de Notas 2',
          content: '<h1>¡Bienvenido!</h1><p>Esta es tu primera nota. Puedes editar el título y el contenido usando el editor enriquecido.</p><p>Prueba el menú slash (<strong>/</strong>) para insertar bloques como encabezados, listas, código y más.</p>',
          icon: '👋',
          projectId,
          parentId: null,
          tags: [],
          isFavorite: false,
          isPinned: false,
          isArchived: false,
          order: 0,
          customProperties: [],
          wordCount: 0,
          characterCount: 0,
          comments: [],
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    } else {
      handleFinish();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const canProceed = () => {
    if (currentStep === 2) {
      return useDefaultPath || selectedPath !== null;
    }
    return true;
  };

  // Don't show modal if file system is not enabled or if already initialized
  if (!fileSystemEnabled || isInitialized) {
    return null;
  }

  return (
    <Dialog open={!isInitialized}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        {/* Progress Bar */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            {steps.map((step, index) => (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                      currentStep >= step.id
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-gray-100 border-gray-300 text-gray-400 dark:bg-gray-800 dark:border-gray-600'
                    }`}
                  >
                    {currentStep > step.id ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <span className="font-semibold">{step.id}</span>
                    )}
                  </div>
                  <span className="text-xs mt-1 text-gray-600 dark:text-gray-400">
                    Paso {step.id}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-2 ${
                      currentStep > step.id
                        ? 'bg-blue-600'
                        : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        <DialogHeader>
          <DialogTitle className="text-2xl">{steps[currentStep - 1].title}</DialogTitle>
          <DialogDescription>{steps[currentStep - 1].description}</DialogDescription>
        </DialogHeader>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="py-6"
          >
            {/* Step 1: Welcome */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 rounded-lg p-6">
                  <h3 className="text-xl font-bold mb-3">📝 Sistema de Archivos</h3>
                  <p className="text-gray-700 dark:text-gray-300 mb-4">
                    Bloc de Notas 2 guarda tus notas como archivos Markdown en tu computadora.
                    Esto significa que:
                  </p>
                  <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                    <li className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>
                        Tienes control total sobre tus datos (no están en la nube)
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>
                        Puedes editar tus notas con cualquier editor de Markdown (Obsidian,
                        VSCode, Typora, etc.)
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>
                        Puedes versionar tus notas con Git o sincronizarlas con Dropbox,
                        Google Drive, etc.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>Tus datos son portables y no quedan atrapados en un formato propietario</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Estructura que se creará:
                  </h4>
                  <pre className="text-xs bg-white dark:bg-gray-900 p-3 rounded border overflow-x-auto">
{`Bloc de Notas 2/
├── Proyectos/        # Tus proyectos y páginas
├── Templates/        # Plantillas personalizadas
├── Archivados/       # Notas archivadas
├── .bloc/            # Configuración (oculta)
│   ├── config.json
│   ├── cache/
│   ├── backups/
│   └── logs/
└── README.md         # Guía del workspace`}
                  </pre>
                </div>
              </div>
            )}

            {/* Step 2: Location Selection */}
            {currentStep === 2 && (
              <div className="space-y-6">
                {/* Default Location Option */}
                <div
                  onClick={() => setUseDefaultPath(true)}
                  className={`border-2 rounded-lg p-6 cursor-pointer transition-all ${
                    useDefaultPath
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                      : 'border-gray-200 dark:border-gray-700 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
                      <HardDrive className="w-6 h-6 text-blue-600 dark:text-blue-300" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-lg">Ubicación recomendada</h3>
                        {useDefaultPath && (
                          <Check className="w-5 h-5 text-blue-600" />
                        )}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                        Usar la ubicación predeterminada en tu carpeta de Documentos:
                      </p>
                      <code className="text-xs bg-white dark:bg-gray-900 px-3 py-2 rounded block">
                        {getDefaultPath()}
                      </code>
                    </div>
                  </div>
                </div>

                {/* Custom Location Option */}
                <div
                  className={`border-2 rounded-lg p-6 transition-all ${
                    !useDefaultPath
                      ? 'border-green-500 bg-green-50 dark:bg-green-950'
                      : 'border-gray-200 dark:border-gray-700 hover:border-green-300'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                      <FolderOpen className="w-6 h-6 text-green-600 dark:text-green-300" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-lg">Ubicación personalizada</h3>
                        {!useDefaultPath && selectedPath && (
                          <Check className="w-5 h-5 text-green-600" />
                        )}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                        Elige una carpeta diferente para guardar tus notas:
                      </p>
                      {selectedPath && (
                        <code className="text-xs bg-white dark:bg-gray-900 px-3 py-2 rounded block mb-3">
                          {selectedPath}
                        </code>
                      )}
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectCustomPath();
                        }}
                        variant="outline"
                        className="w-full"
                      >
                        <FolderOpen className="w-4 h-4 mr-2" />
                        {selectedPath ? 'Cambiar carpeta' : 'Seleccionar carpeta'}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Confirmation */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-600" />
                    Todo listo para comenzar
                  </h3>

                  <div className="space-y-3">
                    <div>
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Ubicación del workspace:
                      </p>
                      <code className="text-xs bg-white dark:bg-gray-900 px-3 py-2 rounded block">
                        {useDefaultPath ? getDefaultPath() : selectedPath}
                      </code>
                    </div>

                    <div className="pt-4 border-t border-green-200 dark:border-green-800">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={createExampleProject}
                          onChange={(e) => setCreateExampleProject(e.target.checked)}
                          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <div>
                          <p className="text-sm font-medium">Crear proyecto de ejemplo</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            Te ayudará a familiarizarte con las funciones de la aplicación
                          </p>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    💡 <strong>Consejo:</strong> Después de crear tu workspace, puedes
                    abrirlo en el explorador de archivos en cualquier momento desde Configuración.
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-6 border-t">
          <Button
            onClick={handleBack}
            variant="outline"
            disabled={currentStep === 1 || isLoading}
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Atrás
          </Button>

          <div className="text-sm text-gray-500">
            Paso {currentStep} de {steps.length}
          </div>

          <Button onClick={handleNext} disabled={!canProceed() || isLoading}>
            {currentStep === 3 ? (
              <>
                {isLoading ? 'Creando workspace...' : 'Finalizar'}
                {!isLoading && <Check className="w-4 h-4 ml-2" />}
              </>
            ) : (
              <>
                Siguiente
                <ChevronRight className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
