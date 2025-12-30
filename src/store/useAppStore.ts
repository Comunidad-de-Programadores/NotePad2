import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { configSyncMiddleware } from './configSyncMiddleware'
import type {
  AppearanceSettings,
  BackupSettings,
  KeyboardShortcut,
  DonationSettings,
  AssetSettings,
} from '@/types/settings'
import {
  DEFAULT_APPEARANCE_SETTINGS,
  DEFAULT_BACKUP_SETTINGS,
  DEFAULT_KEYBOARD_SHORTCUTS,
  DEFAULT_DONATION_SETTINGS,
  DEFAULT_ASSET_SETTINGS,
} from '@/types/settings'
import type { GitPanelTab } from '@/types/git'

interface AppState {
  // UI State
  sidebarOpen: boolean
  theme: 'light' | 'dark' | 'system'
  language: string

  // Tutorial state
  showTutorial: boolean
  tutorialStep: number

  // Feature tour state (HU-106)
  tourActive: boolean

  // Project modal state
  showCreateProjectModal: boolean
  showEditProjectModal: boolean
  showDeleteProjectModal: boolean
  editingProjectId: string | null
  deletingProjectId: string | null
  newlyCreatedProjectId: string | null

  // Page modal state
  showCreatePageModal: boolean

  // Project expansion state
  expandedProjectIds: string[]

  // Sidebar search state
  sidebarSearchOpen: boolean
  sidebarSearchQuery: string

  // Search panel state (HU-025, HU-026)
  searchPanelOpen: boolean
  searchPanelMode: 'find' | 'replace'

  // Command palette state (HU-027)
  commandPaletteOpen: boolean

  // Variables panel state (HU-028 to HU-031)
  variablesPanelOpen: boolean
  editingVariableId: string | null
  showVariableModal: boolean

  // Settings modal state (HU-035)
  showSettingsModal: boolean
  settingsActiveTab: string

  // Settings (HU-036 to HU-038)
  appearance: AppearanceSettings
  keyboardShortcuts: Record<string, KeyboardShortcut>
  backup: BackupSettings

  // Donation modal state (HU-039, HU-040)
  showDonationModal: boolean
  donation: DonationSettings

  // Asset settings (HU-099)
  assets: AssetSettings

  // Version history modal state (HU-042)
  showVersionHistoryModal: boolean
  selectedVersionId: string | null

  // Table of Contents state (HU-041)
  tocPanelOpen: boolean
  showTocSettings: boolean

  // Comments panel state (HU-047)
  commentsPanelOpen: boolean

  // Focus mode state (HU-048)
  focusModeEnabled: boolean

  // Git panel state (HU-067)
  gitPanelOpen: boolean
  gitPanelActiveTab: GitPanelTab

  // Favorites view state
  favoritesViewActive: boolean

  // Editor state
  recentBlocks: string[]

  // Actions
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setTheme: (theme: 'light' | 'dark' | 'system') => void
  setLanguage: (language: string) => void
  setShowTutorial: (show: boolean) => void
  setTutorialStep: (step: number) => void
  resetTutorial: () => void
  setTourActive: (active: boolean) => void
  setShowCreateProjectModal: (show: boolean) => void
  setShowEditProjectModal: (show: boolean) => void
  setShowDeleteProjectModal: (show: boolean) => void
  setEditingProjectId: (id: string | null) => void
  setDeletingProjectId: (id: string | null) => void
  setNewlyCreatedProjectId: (id: string | null) => void
  setSidebarSearchOpen: (open: boolean) => void
  setSidebarSearchQuery: (query: string) => void
  setShowCreatePageModal: (show: boolean) => void
  toggleProjectExpansion: (projectId: string) => void
  expandProject: (projectId: string) => void
  collapseProject: (projectId: string) => void
  setSearchPanelOpen: (open: boolean) => void
  setSearchPanelMode: (mode: 'find' | 'replace') => void
  setCommandPaletteOpen: (open: boolean) => void
  setVariablesPanelOpen: (open: boolean) => void
  setEditingVariableId: (id: string | null) => void
  setShowVariableModal: (show: boolean) => void
  setShowSettingsModal: (show: boolean) => void
  setSettingsActiveTab: (tab: string) => void
  updateAppearance: (appearance: Partial<AppearanceSettings>) => void
  resetKeyboardShortcuts: () => void
  updateBackup: (backup: Partial<BackupSettings>) => void
  resetAllSettings: () => void
  exportSettings: () => string
  importSettings: (json: string) => void
  addRecentBlock: (blockId: string) => void
  setShowDonationModal: (show: boolean) => void
  updateDonation: (donation: Partial<DonationSettings>) => void
  updateAssets: (assets: Partial<AssetSettings>) => void
  setShowVersionHistoryModal: (show: boolean) => void
  setSelectedVersionId: (id: string | null) => void
  setTocPanelOpen: (open: boolean) => void
  setShowTocSettings: (show: boolean) => void
  setCommentsPanelOpen: (open: boolean) => void
  setFocusModeEnabled: (enabled: boolean) => void
  toggleFocusMode: () => void
  setGitPanelOpen: (open: boolean) => void
  setGitPanelActiveTab: (tab: GitPanelTab) => void
  toggleGitPanel: () => void
  setFavoritesViewActive: (active: boolean) => void
}

export const useAppStore = create<AppState>()(
  persist(
    configSyncMiddleware(
      (set, get) => ({
      // Initial state
      sidebarOpen: true,
      theme: 'system',
      language: 'es',
      showTutorial: true,
      tutorialStep: 0,
      tourActive: false,
      showCreateProjectModal: false,
      showEditProjectModal: false,
      showDeleteProjectModal: false,
      editingProjectId: null,
      deletingProjectId: null,
      newlyCreatedProjectId: null,
      showCreatePageModal: false,
      expandedProjectIds: [] as string[],
      sidebarSearchOpen: false,
      sidebarSearchQuery: '',
      searchPanelOpen: false,
      searchPanelMode: 'find',
      commandPaletteOpen: false,
      variablesPanelOpen: false,
      editingVariableId: null,
      showVariableModal: false,
      showSettingsModal: false,
      settingsActiveTab: 'appearance',
      appearance: DEFAULT_APPEARANCE_SETTINGS,
      keyboardShortcuts: DEFAULT_KEYBOARD_SHORTCUTS,
      backup: DEFAULT_BACKUP_SETTINGS,
      showDonationModal: false,
      donation: DEFAULT_DONATION_SETTINGS,
      assets: DEFAULT_ASSET_SETTINGS,
      showVersionHistoryModal: false,
      selectedVersionId: null,
      tocPanelOpen: false,
      showTocSettings: false,
      commentsPanelOpen: false,
      focusModeEnabled: false,
      gitPanelOpen: false,
      gitPanelActiveTab: 'changes',
      favoritesViewActive: false,
      recentBlocks: [],

      // Actions
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setTheme: (theme) => set({ theme, appearance: { ...get().appearance, theme } }),
      setLanguage: (language) => set({ language }),
      setShowTutorial: (show) => set({ showTutorial: show }),
      setTutorialStep: (step) => set({ tutorialStep: step }),
      resetTutorial: () => set({ showTutorial: true, tutorialStep: 0 }),
      setTourActive: (active: boolean) => set({ tourActive: active }),
      setShowCreateProjectModal: (show) => set({ showCreateProjectModal: show }),
      setShowEditProjectModal: (show) => set({ showEditProjectModal: show }),
      setShowDeleteProjectModal: (show) => set({ showDeleteProjectModal: show }),
      setEditingProjectId: (id) => set({ editingProjectId: id }),
      setDeletingProjectId: (id) => set({ deletingProjectId: id }),
      setNewlyCreatedProjectId: (id) => set({ newlyCreatedProjectId: id }),
      setSidebarSearchOpen: (open) => set({ sidebarSearchOpen: open }),
      setSidebarSearchQuery: (query) => set({ sidebarSearchQuery: query }),
      setShowCreatePageModal: (show) => set({ showCreatePageModal: show }),
      toggleProjectExpansion: (projectId: string) => set((state) => ({
        expandedProjectIds: state.expandedProjectIds.includes(projectId)
          ? state.expandedProjectIds.filter(id => id !== projectId)
          : [...state.expandedProjectIds, projectId]
      })),
      expandProject: (projectId: string) => set((state) => ({
        expandedProjectIds: state.expandedProjectIds.includes(projectId)
          ? state.expandedProjectIds
          : [...state.expandedProjectIds, projectId]
      })),
      collapseProject: (projectId: string) => set((state) => ({
        expandedProjectIds: state.expandedProjectIds.filter(id => id !== projectId)
      })),
      setSearchPanelOpen: (open) => set({ searchPanelOpen: open }),
      setSearchPanelMode: (mode) => set({ searchPanelMode: mode }),
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
      setVariablesPanelOpen: (open) => set({ variablesPanelOpen: open }),
      setEditingVariableId: (id) => set({ editingVariableId: id }),
      setShowVariableModal: (show) => set({ showVariableModal: show }),
      setShowSettingsModal: (show) => set({ showSettingsModal: show }),
      setSettingsActiveTab: (tab) => set({ settingsActiveTab: tab }),
      updateAppearance: (appearance) => {
        // Validate fontSize
        const validFontSizes = [14, 16, 18, 20]
        if (appearance.fontSize !== undefined && !validFontSizes.includes(appearance.fontSize)) {
          console.warn('Invalid fontSize:', appearance.fontSize, '- must be one of', validFontSizes)
          return
        }

        // Validate pageWidth
        const validPageWidths = ['normal', 'wide', 'full']
        if (appearance.pageWidth !== undefined && !validPageWidths.includes(appearance.pageWidth)) {
          console.warn('Invalid pageWidth:', appearance.pageWidth, '- must be one of', validPageWidths)
          return
        }

        // Validate lineHeight
        const validLineHeights = ['compact', 'normal', 'relaxed']
        if (appearance.lineHeight !== undefined && !validLineHeights.includes(appearance.lineHeight)) {
          console.warn('Invalid lineHeight:', appearance.lineHeight, '- must be one of', validLineHeights)
          return
        }

        // Validate editorFont
        const validEditorFonts = ['sans', 'serif', 'mono']
        if (appearance.editorFont !== undefined && !validEditorFonts.includes(appearance.editorFont)) {
          console.warn('Invalid editorFont:', appearance.editorFont, '- must be one of', validEditorFonts)
          return
        }

        // Validate accentColor
        const validAccentColors = ['blue', 'purple', 'green', 'orange', 'pink', 'red', 'teal', 'yellow']
        if (appearance.accentColor !== undefined && !validAccentColors.includes(appearance.accentColor)) {
          console.warn('Invalid accentColor:', appearance.accentColor, '- must be one of', validAccentColors)
          return
        }

        set((state) => ({
          appearance: { ...state.appearance, ...appearance },
          theme: appearance.theme !== undefined ? appearance.theme : state.theme,
        }))
      },
      resetKeyboardShortcuts: () => set({ keyboardShortcuts: DEFAULT_KEYBOARD_SHORTCUTS }),
      updateBackup: (backup) =>
        set((state) => ({
          backup: { ...state.backup, ...backup },
        })),
      resetAllSettings: () =>
        set({
          appearance: DEFAULT_APPEARANCE_SETTINGS,
          keyboardShortcuts: DEFAULT_KEYBOARD_SHORTCUTS,
          backup: DEFAULT_BACKUP_SETTINGS,
          assets: DEFAULT_ASSET_SETTINGS,
        }),
      exportSettings: () => {
        const state = get()
        return JSON.stringify(
          {
            appearance: state.appearance,
            language: state.language,
            keyboardShortcuts: state.keyboardShortcuts,
            backup: state.backup,
            assets: state.assets,
          },
          null,
          2
        )
      },
      importSettings: (json) => {
        try {
          const settings = JSON.parse(json)
          set({
            appearance: settings.appearance || DEFAULT_APPEARANCE_SETTINGS,
            language: settings.language || 'es',
            keyboardShortcuts: settings.keyboardShortcuts || DEFAULT_KEYBOARD_SHORTCUTS,
            backup: settings.backup || DEFAULT_BACKUP_SETTINGS,
            assets: settings.assets || DEFAULT_ASSET_SETTINGS,
            theme: settings.appearance?.theme || 'system',
          })
        } catch (error) {
          console.error('Failed to import settings:', error)
        }
      },
      addRecentBlock: (blockId) =>
        set((state) => {
          // Remove if already exists and add to beginning
          const filtered = state.recentBlocks.filter((id) => id !== blockId)
          return {
            recentBlocks: [blockId, ...filtered].slice(0, 10), // Keep max 10 recent blocks
          }
        }),
      setShowDonationModal: (show) => set({ showDonationModal: show }),
      updateDonation: (donation) =>
        set((state) => ({
          donation: { ...state.donation, ...donation },
        })),
      updateAssets: (assets) =>
        set((state) => ({
          assets: { ...state.assets, ...assets },
        })),
      setShowVersionHistoryModal: (show) => set({ showVersionHistoryModal: show }),
      setSelectedVersionId: (id) => set({ selectedVersionId: id }),
      setTocPanelOpen: (open) => set({ tocPanelOpen: open }),
      setShowTocSettings: (show) => set({ showTocSettings: show }),
      setCommentsPanelOpen: (open) => set({ commentsPanelOpen: open }),
      setFocusModeEnabled: (enabled) => set({ focusModeEnabled: enabled }),
      toggleFocusMode: () => set((state) => ({ focusModeEnabled: !state.focusModeEnabled })),
      setGitPanelOpen: (open) => set({ gitPanelOpen: open }),
      setGitPanelActiveTab: (tab) => set({ gitPanelActiveTab: tab }),
      toggleGitPanel: () => set((state) => ({ gitPanelOpen: !state.gitPanelOpen })),
      setFavoritesViewActive: (active) => set({ favoritesViewActive: active }),
      })
    ),
    {
      name: 'app-storage',
    }
  )
)
