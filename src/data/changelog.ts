export interface ChangelogEntry {
  version: string
  date: string
  type: 'major' | 'minor' | 'patch'
  sections: {
    added?: string[]
    improved?: string[]
    fixed?: string[]
    changed?: string[]
    removed?: string[]
  }
}

export const changelog: ChangelogEntry[] = [
  {
    version: '0.1.0',
    date: '2025-01-15',
    type: 'major',
    sections: {
      added: [
        'changelog.v0_1_0.added.onboarding',
        'changelog.v0_1_0.added.helpDocumentation',
        'changelog.v0_1_0.added.richTextEditor',
        'changelog.v0_1_0.added.projectManagement',
        'changelog.v0_1_0.added.variablesSystem',
        'changelog.v0_1_0.added.searchReplace',
        'changelog.v0_1_0.added.commandPalette',
        'changelog.v0_1_0.added.exportImport',
        'changelog.v0_1_0.added.templates',
        'changelog.v0_1_0.added.darkMode',
        'changelog.v0_1_0.added.i18n',
        'changelog.v0_1_0.added.pwaSupport',
        'changelog.v0_1_0.added.comments',
      ],
      improved: [
        'changelog.v0_1_0.improved.responsiveDesign',
        'changelog.v0_1_0.improved.keyboardShortcuts',
        'changelog.v0_1_0.improved.accessibility',
      ],
    },
  },
]
