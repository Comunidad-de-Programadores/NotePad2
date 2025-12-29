import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { useToast } from './ToastProvider';
import { detectPlatform } from '@/utils/platformDetection';
import { createMobileFileSystemService, isMobileFileSystemAvailable } from '@/services/MobileFileSystemService';
import type { PlatformType } from '@/types/platform';
import { useNotesStore } from '@/store/useNotesStore';
import { useAppStore } from '@/store/useAppStore';
import { loadAllFromFileSystem } from '@/utils/fileSystemSync';
import { needsMigration, type MigrationResult } from '@/utils/migration';
import { LoadingWorkspace } from '@/components/workspace/LoadingWorkspace';
import { MigrationModal } from '@/components/migration/MigrationModal';

interface WorkspaceContextType {
  workspacePath: string | null;
  isInitialized: boolean;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  setSaveStatus: (status: 'idle' | 'saving' | 'saved' | 'error') => void;
  initializeWorkspace: (customPath?: string) => Promise<boolean>;
  selectWorkspaceFolder: () => Promise<string | null>;
  fileSystemEnabled: boolean;
  platformType: PlatformType;
  isMobilePlatform: boolean;
}

const WorkspaceContext = createContext<WorkspaceContextType | null>(null);

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within WorkspaceProvider');
  }
  return context;
};

interface WorkspaceProviderProps {
  children: ReactNode;
}

export const WorkspaceProvider: React.FC<WorkspaceProviderProps> = ({ children }) => {
  const [workspacePath, setWorkspacePath] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [fileSystemEnabled, setFileSystemEnabled] = useState(false);
  const [platformType, setPlatformType] = useState<PlatformType>('web');
  const [isMobilePlatform, setIsMobilePlatform] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingMessage, setLoadingMessage] = useState('Cargando workspace...');
  const [showMigrationModal, setShowMigrationModal] = useState(false);
  const { addToast } = useToast();
  const { importProjects, importNotes } = useNotesStore();
  const appStore = useAppStore();

  // Check platform and initialize
  useEffect(() => {
    console.log('[WorkspaceProvider] useEffect starting...');

    const platform = detectPlatform();
    console.log('[WorkspaceProvider] Platform detected:', platform.type);
    setPlatformType(platform.type);
    setIsMobilePlatform(platform.type === 'android' || platform.type === 'ios');

    const isElectron = window.electronAPI !== undefined;
    const isMobile = isMobileFileSystemAvailable();
    console.log('[WorkspaceProvider] isElectron:', isElectron, 'isMobile:', isMobile);

    setFileSystemEnabled(isElectron || isMobile);

    // TEMPORARY FIX: Skip all workspace loading to prevent memory leaks
    // We'll enable this gradually once the basic app is working
    console.log('[WorkspaceProvider] SKIPPING workspace loading for debugging');
    console.log('[WorkspaceProvider] Setting isInitialized to true immediately');
    setIsInitialized(true);

    /* COMMENTED OUT FOR DEBUGGING - ENABLE GRADUALLY
    if (isElectron) {
      checkWorkspace();
    } else if (isMobile) {
      checkMobileWorkspace();
    } else {
      // Running in browser, use localStorage mode
      setIsInitialized(true);
    }
    */
  }, []);

  // Check if workspace exists and load it
  const checkWorkspace = async () => {
    try {
      setIsLoading(true);
      setLoadingMessage('Verificando workspace...');
      setLoadingProgress(10);

      const defaultPath = await window.electronAPI.fileSystem.getWorkspacePath();
      const exists = await window.electronAPI.fileSystem.workspaceExists(defaultPath);

      if (exists) {
        setLoadingMessage('Workspace encontrado...');
        setLoadingProgress(20);

        // Check if migration is needed
        const needsDataMigration = await needsMigration();

        if (needsDataMigration) {
          setIsLoading(false);
          setShowMigrationModal(true);
          return;
        }

        // Workspace exists, initialize and load data
        setLoadingMessage('Inicializando workspace...');
        setLoadingProgress(30);

        const result = await window.electronAPI.fileSystem.initializeWorkspace();
        if (result.success) {
          setWorkspacePath(result.workspacePath || defaultPath);

          // Load all data from filesystem
          await loadDataFromFileSystem();
        }
      } else {
        // Workspace doesn't exist
        setIsLoading(false);
        setIsInitialized(false);
      }
    } catch (error) {
      console.error('Error checking workspace:', error);
      setIsLoading(false);
      addToast({
        title: 'Error',
        description: 'No se pudo verificar el workspace',
        type: 'error',
      });
    }
  };

  // Load data from filesystem (HU-076)
  const loadDataFromFileSystem = async () => {
    try {
      // HU-078: Load app config
      setLoadingMessage('Cargando configuración...');
      setLoadingProgress(30);

      try {
        const configResult = await window.electronAPI.fileSystem.loadAppConfig();
        if (configResult.success && configResult.config) {
          // Apply loaded config to app store
          appStore.updateAppearance(configResult.config.appearance || {});
          if (configResult.config.language) appStore.setLanguage(configResult.config.language);
          if (configResult.config.keyboardShortcuts) {
            Object.entries(configResult.config.keyboardShortcuts).forEach(([id, shortcut]) => {
              appStore.updateKeyboardShortcut(id, shortcut as any);
            });
          }
          if (configResult.config.backup) appStore.updateBackup(configResult.config.backup);
          if (configResult.config.donation) appStore.updateDonation(configResult.config.donation);
          if (configResult.config.showTutorial !== undefined) appStore.setShowTutorial(configResult.config.showTutorial);
          if (configResult.config.tutorialStep !== undefined) appStore.setTutorialStep(configResult.config.tutorialStep);
          if (configResult.config.sidebarOpen !== undefined) appStore.setSidebarOpen(configResult.config.sidebarOpen);
        }
      } catch (error) {
        console.warn('Could not load app config, using defaults:', error);
      }

      setLoadingMessage('Cargando proyectos...');
      setLoadingProgress(40);

      const { projects, notes } = await loadAllFromFileSystem();

      setLoadingMessage('Cargando notas...');
      setLoadingProgress(60);

      // Import data into store
      if (projects.length > 0) {
        importProjects(projects);
      }

      setLoadingProgress(80);

      if (notes.length > 0) {
        importNotes(notes);
      }

      // HU-079: Load custom templates
      setLoadingMessage('Cargando plantillas...');
      setLoadingProgress(90);

      try {
        const templatesResult = await window.electronAPI.fileSystem.loadTemplates();
        if (templatesResult.success && templatesResult.templates && templatesResult.templates.length > 0) {
          // Import templates into notes store
          useNotesStore.setState({ customTemplates: templatesResult.templates });
        }
      } catch (error) {
        console.warn('Could not load templates:', error);
      }

      setLoadingMessage('Finalizando...');
      setLoadingProgress(100);

      // Small delay to show completion
      await new Promise(resolve => setTimeout(resolve, 500));

      setIsInitialized(true);
      setIsLoading(false);

      if (projects.length > 0 || notes.length > 0) {
        addToast({
          title: 'Workspace cargado',
          description: `${projects.length} proyectos y ${notes.length} notas cargadas`,
          type: 'success',
        });
      }
    } catch (error) {
      console.error('Error loading data from filesystem:', error);
      setIsLoading(false);
      setIsInitialized(true); // Still initialize, but with empty state
      addToast({
        title: 'Advertencia',
        description: 'No se pudieron cargar algunos datos. Usando caché local.',
        type: 'warning',
      });
    }
  };

  // Handle migration completion (HU-077)
  const handleMigrationComplete = async (result: MigrationResult) => {
    setShowMigrationModal(false);

    if (result.success) {
      // Reload data from filesystem after migration
      setIsLoading(true);
      await loadDataFromFileSystem();

      addToast({
        title: 'Migración completada',
        description: `${result.stats.projectsMigrated} proyectos y ${result.stats.notesMigrated} notas migradas`,
        type: 'success',
      });
    } else {
      // Migration failed, continue with localStorage
      setIsInitialized(true);
      addToast({
        title: 'Error en migración',
        description: 'Se continuará usando el almacenamiento local',
        type: 'error',
      });
    }
  };

  // Check mobile workspace
  const checkMobileWorkspace = async () => {
    try {
      const service = createMobileFileSystemService();
      if (!service) {
        setIsInitialized(true);
        return;
      }

      // Request permissions first
      const permission = await service.requestPermissions();

      if (permission.granted) {
        const success = await service.initializeWorkspace();
        if (success) {
          setWorkspacePath(service.getWorkspacePath());
          setIsInitialized(true);
        } else {
          setIsInitialized(false);
        }
      } else {
        setIsInitialized(false);
      }
    } catch (error) {
      console.error('Error checking mobile workspace:', error);
      addToast({
        title: 'Error',
        description: 'No se pudo verificar el workspace móvil',
        type: 'error',
      });
    }
  };

  // Initialize workspace
  const initializeWorkspace = async (customPath?: string): Promise<boolean> => {
    // Check if mobile platform
    if (isMobilePlatform && isMobileFileSystemAvailable()) {
      try {
        const service = createMobileFileSystemService();
        if (!service) {
          return false;
        }

        const success = await service.initializeWorkspace();
        if (success) {
          setWorkspacePath(service.getWorkspacePath());
          setIsInitialized(true);
          addToast({
            title: 'Workspace inicializado',
            description: `Ubicación: ${service.getWorkspacePath()}`,
            type: 'success',
          });
          return true;
        } else {
          addToast({
            title: 'Error',
            description: 'No se pudo inicializar el workspace móvil',
            type: 'error',
          });
          return false;
        }
      } catch (error) {
        console.error('Error initializing mobile workspace:', error);
        addToast({
          title: 'Error',
          description: 'No se pudo inicializar el workspace móvil',
          type: 'error',
        });
        return false;
      }
    }

    // Electron platform
    try {
      const result = await window.electronAPI.fileSystem.initializeWorkspace(customPath);

      if (result.success) {
        setWorkspacePath(result.workspacePath || customPath || null);
        setIsInitialized(true);
        addToast({
          title: 'Workspace inicializado',
          description: `Ubicación: ${result.workspacePath}`,
          type: 'success',
        });
        return true;
      } else {
        addToast({
          title: 'Error',
          description: result.error || 'No se pudo inicializar el workspace',
          type: 'error',
        });
        return false;
      }
    } catch (error) {
      console.error('Error initializing workspace:', error);
      addToast({
        title: 'Error',
        description: 'No se pudo inicializar el workspace',
        type: 'error',
      });
      return false;
    }
  };

  // Select workspace folder
  const selectWorkspaceFolder = async (): Promise<string | null> => {
    try {
      const selectedPath = await window.electronAPI.fileSystem.selectWorkspaceFolder();
      return selectedPath;
    } catch (error) {
      console.error('Error selecting workspace folder:', error);
      addToast({
        title: 'Error',
        description: 'No se pudo seleccionar la carpeta',
        type: 'error',
      });
      return null;
    }
  };

  const value: WorkspaceContextType = {
    workspacePath,
    isInitialized,
    saveStatus,
    setSaveStatus,
    initializeWorkspace,
    selectWorkspaceFolder,
    fileSystemEnabled,
    platformType,
    isMobilePlatform,
  };

  return (
    <WorkspaceContext.Provider value={value}>
      {isLoading && (
        <LoadingWorkspace
          progress={loadingProgress}
          message={loadingMessage}
        />
      )}
      {showMigrationModal && (
        <MigrationModal
          onComplete={handleMigrationComplete}
        />
      )}
      {!isLoading && !showMigrationModal && children}
    </WorkspaceContext.Provider>
  );
};
