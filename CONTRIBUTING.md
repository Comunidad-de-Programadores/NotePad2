# Contributing to Bloc de Notas 2

First off, thank you for considering contributing to Bloc de Notas 2! It's people like you that make this project great.

**[Leer en Español](./CONTRIBUTING_ES.md)**

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [How Can I Contribute?](#how-can-i-contribute)
  - [Reporting Bugs](#reporting-bugs)
  - [Suggesting Features](#suggesting-features)
  - [Your First Code Contribution](#your-first-code-contribution)
  - [Pull Requests](#pull-requests)
- [Development Setup](#development-setup)
- [Style Guidelines](#style-guidelines)
- [Commit Messages](#commit-messages)
- [Branch Naming](#branch-naming)
- [Testing](#testing)
- [Documentation](#documentation)
- [Community](#community)

## Code of Conduct

This project and everyone participating in it is governed by our [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check the [existing issues](https://github.com/Tech-Code1/blocnotas2/issues) as you might find out that you don't need to create one.

When you are creating a bug report, please include as many details as possible:

**Use the bug report template** which includes:

- **Clear title** describing the issue
- **Steps to reproduce** the behavior
- **Expected behavior** vs **actual behavior**
- **Screenshots** if applicable
- **Environment info**: OS, app version, browser (for PWA)
- **Additional context** or error logs

### Suggesting Features

Feature suggestions are tracked as [GitHub Discussions](https://github.com/Tech-Code1/blocnotas2/discussions).

When suggesting a feature:

- **Use a clear title** that summarizes the idea
- **Describe the problem** you're trying to solve
- **Explain your proposed solution** in detail
- **Consider alternatives** you've thought about
- **Add mockups or examples** if possible

### Your First Code Contribution

Unsure where to begin? Look for these labels:

- **`good first issue`** - Simple issues perfect for beginners
- **`help wanted`** - Issues that need community help
- **`documentation`** - Improvements to docs (great for first-timers!)
- **`bug`** - Confirmed bugs that need fixing

#### First-Time Setup

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/blocnotas2.git
   cd blocnotas2
   ```
3. **Add upstream remote**:
   ```bash
   git remote add upstream https://github.com/Tech-Code1/blocnotas2.git
   ```
4. **Install dependencies**:
   ```bash
   npm install
   ```
5. **Create a branch** for your work:
   ```bash
   git checkout -b feature/your-feature-name
   ```

### Pull Requests

1. **Sync with upstream** before starting:
   ```bash
   git fetch upstream
   git checkout main
   git merge upstream/main
   ```

2. **Create your branch** from `main`:
   ```bash
   git checkout -b feature/amazing-feature
   ```

3. **Make your changes** following our [style guidelines](#style-guidelines)

4. **Test your changes**:
   ```bash
   npm run lint
   npm run test
   ```

5. **Commit your changes** using [conventional commits](#commit-messages)

6. **Push to your fork**:
   ```bash
   git push origin feature/amazing-feature
   ```

7. **Open a Pull Request** through GitHub

#### PR Requirements

- [ ] Code follows the project's style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex code
- [ ] Documentation updated if needed
- [ ] Tests added for new features
- [ ] All tests pass
- [ ] No linting errors
- [ ] Linked to related issue (if applicable)

## Development Setup

### Prerequisites

- **Node.js** 18.0.0 or higher
- **npm** 9.0.0 or higher
- **Git** 2.30.0 or higher
- **Code editor** (VS Code recommended)

### Recommended VS Code Extensions

```json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "bradlc.vscode-tailwindcss",
    "ms-vscode.vscode-typescript-next",
    "formulahendry.auto-rename-tag",
    "dsznajder.es7-react-js-snippets"
  ]
}
```

### Quick Start

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/blocnotas2.git
cd blocnotas2

# Install dependencies
npm install

# Start development server (web)
npm run dev

# OR start Electron app
npm run dev:electron
```

### Project Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server on port 5173 |
| `npm run dev:electron` | Start Electron in development mode |
| `npm run build` | Build for production (web) |
| `npm run build:electron` | Build Electron app with installers |
| `npm run lint` | Check code with ESLint |
| `npm run lint:fix` | Auto-fix ESLint issues |
| `npm run format` | Format code with Prettier |
| `npm run format:check` | Check code formatting |
| `npm run test` | Run tests with Vitest |
| `npm run test:ui` | Run tests with UI dashboard |
| `npm run test:coverage` | Generate coverage report |

## Style Guidelines

### TypeScript

- Use **TypeScript strict mode** - no `any` types without justification
- Define interfaces/types in `src/types/`
- Use **functional components** with hooks
- Prefer **named exports** over default exports

```typescript
// Good
export interface UserData {
  id: string
  name: string
  email: string
}

export function UserCard({ user }: { user: UserData }) {
  return <div>{user.name}</div>
}

// Avoid
export default function UserCard(props: any) {
  return <div>{props.user.name}</div>
}
```

### React Components

- One component per file
- Use descriptive names: `UserProfileCard.tsx`, not `Card.tsx`
- Keep components small (< 200 lines ideally)
- Extract complex logic to custom hooks

```typescript
// Component structure
import { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import type { ComponentProps } from '@/types'

interface Props {
  // Props definition
}

export function ComponentName({ prop1, prop2 }: Props) {
  // Hooks first
  const [state, setState] = useState()

  // Effects
  useEffect(() => {
    // ...
  }, [])

  // Handlers
  const handleClick = () => {
    // ...
  }

  // Render
  return (
    <div>
      {/* JSX */}
    </div>
  )
}
```

### CSS/Tailwind

- Use **Tailwind CSS** classes
- For complex styles, use `cn()` utility from `@/lib/utils`
- Follow mobile-first responsive design
- Use semantic color tokens (CSS variables)

```tsx
// Good
<div className={cn(
  'flex items-center gap-2 p-4',
  'bg-surface text-primary',
  isActive && 'bg-accent'
)}>

// Avoid inline styles
<div style={{ display: 'flex', padding: '16px' }}>
```

### File Naming

- Components: `PascalCase.tsx` (e.g., `UserCard.tsx`)
- Hooks: `camelCase.ts` with `use` prefix (e.g., `useAutoSave.ts`)
- Utils/helpers: `camelCase.ts` (e.g., `formatDate.ts`)
- Types: `camelCase.ts` (e.g., `note.ts`)
- Constants: `SCREAMING_SNAKE_CASE`

## Commit Messages

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

[optional body]

[optional footer]
```

### Types

| Type | Description |
|------|-------------|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation only |
| `style` | Formatting, no code change |
| `refactor` | Code change that neither fixes nor adds |
| `perf` | Performance improvement |
| `test` | Adding or fixing tests |
| `chore` | Maintenance tasks |
| `ci` | CI/CD changes |

### Examples

```bash
feat(editor): add code block syntax highlighting

fix(git): resolve merge conflict detection bug

docs(readme): update installation instructions

refactor(store): migrate from Redux to Zustand

test(hooks): add tests for useAutoSave hook
```

### Scope (optional)

Common scopes: `editor`, `git`, `ui`, `store`, `hooks`, `i18n`, `electron`, `build`

## Branch Naming

Format: `<type>/<short-description>`

Examples:
- `feature/add-dark-mode`
- `fix/sidebar-scroll-issue`
- `docs/update-readme`
- `refactor/cleanup-utils`

## Testing

### Running Tests

```bash
# Run all tests
npm run test

# Run with UI
npm run test:ui

# Run with coverage
npm run test:coverage

# Run specific file
npm run test -- src/hooks/useAutoSave.test.ts
```

### Writing Tests

- Place test files next to source: `Component.tsx` → `Component.test.tsx`
- Use descriptive test names
- Follow Arrange-Act-Assert pattern

```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('renders with correct text', () => {
    // Arrange
    render(<Button>Click me</Button>)

    // Act & Assert
    expect(screen.getByText('Click me')).toBeInTheDocument()
  })

  it('calls onClick when clicked', () => {
    // Arrange
    const handleClick = vi.fn()
    render(<Button onClick={handleClick}>Click</Button>)

    // Act
    fireEvent.click(screen.getByText('Click'))

    // Assert
    expect(handleClick).toHaveBeenCalledTimes(1)
  })
})
```

## Documentation

When adding new features:

1. **Update README** if it affects installation or usage
2. **Add JSDoc comments** for exported functions/components
3. **Update type definitions** in `src/types/`
4. **Add usage examples** in docs if applicable

```typescript
/**
 * Custom hook for auto-saving content to the file system.
 *
 * @param content - The content to save
 * @param delay - Debounce delay in milliseconds (default: 1000)
 * @returns Object with save status and manual save function
 *
 * @example
 * const { isSaving, saveNow } = useAutoSave(content, 2000)
 */
export function useAutoSave(content: string, delay = 1000) {
  // ...
}
```

## Community

### Getting Help

- **Discord**: [Join our server](https://discord.gg/blocnotas2)
- **Discussions**: [GitHub Discussions](https://github.com/Tech-Code1/blocnotas2/discussions)
- **Twitter**: [@TechCode1](https://twitter.com/TechCode1)

### Recognition

Contributors are recognized in:
- [CONTRIBUTORS.md](CONTRIBUTORS.md)
- Release notes
- Project README

---

## Thank You!

Your contributions make Bloc de Notas 2 better for everyone. We appreciate your time and effort!

<div align="center">

**Happy Coding!**

</div>
