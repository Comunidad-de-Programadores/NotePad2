# Contribuir a Bloc de Notas 2

Primero, ¡gracias por considerar contribuir a Bloc de Notas 2! Son personas como tú las que hacen este proyecto genial.

**[Read in English](./CONTRIBUTING.md)**

## Tabla de Contenidos

- [Código de Conducta](#código-de-conducta)
- [¿Cómo Puedo Contribuir?](#cómo-puedo-contribuir)
  - [Reportar Bugs](#reportar-bugs)
  - [Sugerir Características](#sugerir-características)
  - [Tu Primera Contribución de Código](#tu-primera-contribución-de-código)
  - [Pull Requests](#pull-requests)
- [Configuración de Desarrollo](#configuración-de-desarrollo)
- [Guías de Estilo](#guías-de-estilo)
- [Mensajes de Commit](#mensajes-de-commit)
- [Nombres de Ramas](#nombres-de-ramas)
- [Testing](#testing)
- [Documentación](#documentación)
- [Comunidad](#comunidad)

## Código de Conducta

Este proyecto y todos los que participan en él se rigen por nuestro [Código de Conducta](CODE_OF_CONDUCT_ES.md). Al participar, se espera que respetes este código.

## ¿Cómo Puedo Contribuir?

### Reportar Bugs

Antes de crear reportes de bugs, por favor revisa los [issues existentes](https://github.com/Tech-Code1/blocnotas2/issues) ya que podrías encontrar que no necesitas crear uno nuevo.

Cuando estés creando un reporte de bug, por favor incluye tantos detalles como sea posible:

**Usa la plantilla de reporte de bug** que incluye:

- **Título claro** que describa el problema
- **Pasos para reproducir** el comportamiento
- **Comportamiento esperado** vs **comportamiento actual**
- **Capturas de pantalla** si aplica
- **Info del entorno**: SO, versión de la app, navegador (para PWA)
- **Contexto adicional** o logs de error

### Sugerir Características

Las sugerencias de características se rastrean en [GitHub Discussions](https://github.com/Tech-Code1/blocnotas2/discussions).

Cuando sugieras una característica:

- **Usa un título claro** que resuma la idea
- **Describe el problema** que intentas resolver
- **Explica tu solución propuesta** en detalle
- **Considera alternativas** que hayas pensado
- **Agrega mockups o ejemplos** si es posible

### Tu Primera Contribución de Código

¿No sabes por dónde empezar? Busca estas etiquetas:

- **`good first issue`** - Issues simples perfectos para principiantes
- **`help wanted`** - Issues que necesitan ayuda de la comunidad
- **`documentation`** - Mejoras a la documentación (¡genial para principiantes!)
- **`bug`** - Bugs confirmados que necesitan arreglarse

#### Configuración Inicial

1. **Haz fork del repositorio** en GitHub
2. **Clona tu fork** localmente:
   ```bash
   git clone https://github.com/TU_USUARIO/blocnotas2.git
   cd blocnotas2
   ```
3. **Agrega el remoto upstream**:
   ```bash
   git remote add upstream https://github.com/Tech-Code1/blocnotas2.git
   ```
4. **Instala las dependencias**:
   ```bash
   npm install
   ```
5. **Crea una rama** para tu trabajo:
   ```bash
   git checkout -b feature/nombre-de-tu-caracteristica
   ```

### Pull Requests

1. **Sincroniza con upstream** antes de empezar:
   ```bash
   git fetch upstream
   git checkout main
   git merge upstream/main
   ```

2. **Crea tu rama** desde `main`:
   ```bash
   git checkout -b feature/caracteristica-increible
   ```

3. **Haz tus cambios** siguiendo nuestras [guías de estilo](#guías-de-estilo)

4. **Prueba tus cambios**:
   ```bash
   npm run lint
   npm run test
   ```

5. **Haz commit de tus cambios** usando [commits convencionales](#mensajes-de-commit)

6. **Push a tu fork**:
   ```bash
   git push origin feature/caracteristica-increible
   ```

7. **Abre un Pull Request** a través de GitHub

#### Requisitos del PR

- [ ] El código sigue las guías de estilo del proyecto
- [ ] Auto-revisión completada
- [ ] Comentarios agregados para código complejo
- [ ] Documentación actualizada si es necesario
- [ ] Tests agregados para nuevas características
- [ ] Todos los tests pasan
- [ ] Sin errores de linting
- [ ] Enlazado al issue relacionado (si aplica)

## Configuración de Desarrollo

### Prerrequisitos

- **Node.js** 18.0.0 o superior
- **npm** 9.0.0 o superior
- **Git** 2.30.0 o superior
- **Editor de código** (VS Code recomendado)

### Extensiones de VS Code Recomendadas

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

### Inicio Rápido

```bash
# Clona tu fork
git clone https://github.com/TU_USUARIO/blocnotas2.git
cd blocnotas2

# Instala dependencias
npm install

# Inicia servidor de desarrollo (web)
npm run dev

# O inicia la app Electron
npm run dev:electron
```

### Scripts del Proyecto

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Inicia servidor dev Vite en puerto 5173 |
| `npm run dev:electron` | Inicia Electron en modo desarrollo |
| `npm run build` | Build para producción (web) |
| `npm run build:electron` | Build de app Electron con instaladores |
| `npm run lint` | Verifica código con ESLint |
| `npm run lint:fix` | Auto-corrige problemas de ESLint |
| `npm run format` | Formatea código con Prettier |
| `npm run format:check` | Verifica formato del código |
| `npm run test` | Ejecuta tests con Vitest |
| `npm run test:ui` | Ejecuta tests con dashboard UI |
| `npm run test:coverage` | Genera reporte de cobertura |

## Guías de Estilo

### TypeScript

- Usa **modo estricto de TypeScript** - no uses `any` sin justificación
- Define interfaces/tipos en `src/types/`
- Usa **componentes funcionales** con hooks
- Prefiere **exportaciones nombradas** sobre exportaciones por defecto

```typescript
// Bien
export interface UserData {
  id: string
  name: string
  email: string
}

export function UserCard({ user }: { user: UserData }) {
  return <div>{user.name}</div>
}

// Evitar
export default function UserCard(props: any) {
  return <div>{props.user.name}</div>
}
```

### Componentes React

- Un componente por archivo
- Usa nombres descriptivos: `UserProfileCard.tsx`, no `Card.tsx`
- Mantén los componentes pequeños (< 200 líneas idealmente)
- Extrae lógica compleja a hooks personalizados

```typescript
// Estructura del componente
import { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import type { ComponentProps } from '@/types'

interface Props {
  // Definición de props
}

export function ComponentName({ prop1, prop2 }: Props) {
  // Hooks primero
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

- Usa clases de **Tailwind CSS**
- Para estilos complejos, usa la utilidad `cn()` de `@/lib/utils`
- Sigue diseño responsive mobile-first
- Usa tokens de color semánticos (variables CSS)

```tsx
// Bien
<div className={cn(
  'flex items-center gap-2 p-4',
  'bg-surface text-primary',
  isActive && 'bg-accent'
)}>

// Evita estilos inline
<div style={{ display: 'flex', padding: '16px' }}>
```

### Nombres de Archivos

- Componentes: `PascalCase.tsx` (ej., `UserCard.tsx`)
- Hooks: `camelCase.ts` con prefijo `use` (ej., `useAutoSave.ts`)
- Utils/helpers: `camelCase.ts` (ej., `formatDate.ts`)
- Tipos: `camelCase.ts` (ej., `note.ts`)
- Constantes: `SCREAMING_SNAKE_CASE`

## Mensajes de Commit

Usamos [Conventional Commits](https://www.conventionalcommits.org/):

```
<tipo>(<alcance>): <asunto>

[cuerpo opcional]

[pie opcional]
```

### Tipos

| Tipo | Descripción |
|------|-------------|
| `feat` | Nueva característica |
| `fix` | Corrección de bug |
| `docs` | Solo documentación |
| `style` | Formato, sin cambio de código |
| `refactor` | Cambio de código que no corrige ni agrega |
| `perf` | Mejora de rendimiento |
| `test` | Agregar o corregir tests |
| `chore` | Tareas de mantenimiento |
| `ci` | Cambios de CI/CD |

### Ejemplos

```bash
feat(editor): agregar resaltado de sintaxis en bloques de código

fix(git): resolver bug de detección de conflictos de merge

docs(readme): actualizar instrucciones de instalación

refactor(store): migrar de Redux a Zustand

test(hooks): agregar tests para hook useAutoSave
```

### Alcance (opcional)

Alcances comunes: `editor`, `git`, `ui`, `store`, `hooks`, `i18n`, `electron`, `build`

## Nombres de Ramas

Formato: `<tipo>/<descripcion-corta>`

Ejemplos:
- `feature/agregar-modo-oscuro`
- `fix/problema-scroll-sidebar`
- `docs/actualizar-readme`
- `refactor/limpiar-utils`

## Testing

### Ejecutar Tests

```bash
# Ejecutar todos los tests
npm run test

# Ejecutar con UI
npm run test:ui

# Ejecutar con cobertura
npm run test:coverage

# Ejecutar archivo específico
npm run test -- src/hooks/useAutoSave.test.ts
```

### Escribir Tests

- Coloca archivos de test junto al código: `Component.tsx` → `Component.test.tsx`
- Usa nombres de test descriptivos
- Sigue el patrón Arrange-Act-Assert

```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('renderiza con el texto correcto', () => {
    // Arrange (Preparar)
    render(<Button>Haz clic</Button>)

    // Act & Assert (Actuar y Afirmar)
    expect(screen.getByText('Haz clic')).toBeInTheDocument()
  })

  it('llama onClick cuando se hace clic', () => {
    // Arrange
    const handleClick = vi.fn()
    render(<Button onClick={handleClick}>Clic</Button>)

    // Act
    fireEvent.click(screen.getByText('Clic'))

    // Assert
    expect(handleClick).toHaveBeenCalledTimes(1)
  })
})
```

## Documentación

Cuando agregues nuevas características:

1. **Actualiza el README** si afecta instalación o uso
2. **Agrega comentarios JSDoc** para funciones/componentes exportados
3. **Actualiza las definiciones de tipo** en `src/types/`
4. **Agrega ejemplos de uso** en docs si aplica

```typescript
/**
 * Hook personalizado para auto-guardar contenido en el sistema de archivos.
 *
 * @param content - El contenido a guardar
 * @param delay - Delay de debounce en milisegundos (default: 1000)
 * @returns Objeto con estado de guardado y función de guardado manual
 *
 * @example
 * const { isSaving, saveNow } = useAutoSave(content, 2000)
 */
export function useAutoSave(content: string, delay = 1000) {
  // ...
}
```

## Comunidad

### Obtener Ayuda

- **Discord**: [Únete a nuestro servidor](https://discord.gg/blocnotas2)
- **Discussions**: [GitHub Discussions](https://github.com/Tech-Code1/blocnotas2/discussions)
- **Twitter**: [@TechCode1](https://twitter.com/TechCode1)

### Reconocimiento

Los contribuidores son reconocidos en:
- [CONTRIBUTORS.md](CONTRIBUTORS.md)
- Notas de release
- README del proyecto

---

## ¡Gracias!

Tus contribuciones hacen que Bloc de Notas 2 sea mejor para todos. ¡Apreciamos tu tiempo y esfuerzo!

<div align="center">

**¡Feliz Codificación!**

</div>
