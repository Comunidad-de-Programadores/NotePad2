import type { Note } from '@/types/note'

export function createWelcomeProject(
  addProject: (project: any) => string,
  addNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => void
): string {
  // Create the welcome project
  const projectId = addProject({
    name: 'Bienvenido',
    description: 'Tu primer proyecto - Ejemplos y guía rápida',
    color: '#3B82F6',
    icon: '👋',
  })

  // Create welcome page with examples
  addNote({
    title: 'Bienvenida a Bloc de Notas 2',
    content: `<h1>¡Bienvenido a Bloc de Notas 2! 👋</h1>
<p>Esta es tu primera página. Aquí encontrarás ejemplos de lo que puedes hacer.</p>

<h2>Formato de texto</h2>
<p>Puedes usar <strong>negrita</strong>, <em>cursiva</em>, <u>subrayado</u> y <s>tachado</s>.</p>

<h2>Listas</h2>
<ul>
  <li>Elemento de lista 1</li>
  <li>Elemento de lista 2</li>
  <li>Elemento de lista 3</li>
</ul>

<ol>
  <li>Primera cosa</li>
  <li>Segunda cosa</li>
  <li>Tercera cosa</li>
</ol>

<h2>Lista de tareas</h2>
<ul data-type="taskList">
  <li data-type="taskItem" data-checked="true">Crear mi primer proyecto ✓</li>
  <li data-type="taskItem" data-checked="true">Crear mi primera página ✓</li>
  <li data-type="taskItem" data-checked="false">Explorar más funcionalidades</li>
</ul>

<h2>Citas</h2>
<blockquote>
  <p>"La creatividad es la inteligencia divirtiéndose." - Albert Einstein</p>
</blockquote>

<h2>Código</h2>
<p>Puedes agregar código en línea como <code>const variable = "valor"</code> o bloques de código:</p>
<pre><code class="language-javascript">function saludar(nombre) {
  console.log(\`¡Hola, \${nombre}!\`)
}

saludar("Mundo")</code></pre>

<h2>¿Qué sigue?</h2>
<p>Ahora que conoces lo básico, puedes:</p>
<ul>
  <li>Crear más proyectos para organizar tus notas</li>
  <li>Agregar páginas anidadas para crear jerarquías</li>
  <li>Usar el comando <code>/</code> para insertar bloques rápidamente</li>
  <li>Explorar las variables para contenido dinámico</li>
  <li>Personalizar la apariencia en Configuración</li>
</ul>

<p>¡Disfruta organizando tus ideas! 🚀</p>`,
    projectId,
    parentId: null,
    order: 0,
    tags: ['bienvenida', 'tutorial'],
    isFavorite: true,
    isArchived: false,
    icon: '📖',
    relatedLinks: [],
    customProperties: [],
  })

  // Create a second example page about keyboard shortcuts
  addNote({
    title: 'Atajos de teclado útiles',
    content: `<h1>Atajos de teclado ⌨️</h1>
<p>Acelera tu flujo de trabajo con estos atajos útiles:</p>

<h2>Navegación</h2>
<ul>
  <li><code>Ctrl/Cmd + K</code> - Abrir paleta de comandos</li>
  <li><code>Ctrl/Cmd + ,</code> - Abrir configuración</li>
  <li><code>Ctrl/Cmd + E</code> - Editar proyecto actual</li>
</ul>

<h2>Creación</h2>
<ul>
  <li><code>Ctrl/Cmd + Shift + N</code> - Nuevo proyecto</li>
  <li><code>Ctrl/Cmd + N</code> - Nueva página</li>
  <li><code>/</code> - Menú de bloques</li>
</ul>

<h2>Formato de texto</h2>
<ul>
  <li><code>Ctrl/Cmd + B</code> - Negrita</li>
  <li><code>Ctrl/Cmd + I</code> - Cursiva</li>
  <li><code>Ctrl/Cmd + U</code> - Subrayado</li>
</ul>

<h2>Búsqueda</h2>
<ul>
  <li><code>Ctrl/Cmd + F</code> - Buscar en página</li>
  <li><code>Ctrl/Cmd + Shift + F</code> - Modo de enfoque</li>
</ul>

<p>💡 <em>Consejo: Visita Configuración → Atajos de teclado para ver la lista completa y personalizarlos.</em></p>`,
    projectId,
    parentId: null,
    order: 1,
    tags: ['atajos', 'referencia'],
    isFavorite: false,
    isArchived: false,
    icon: '⚡',
    relatedLinks: [],
    customProperties: [],
  })

  return projectId
}

export interface TutorialStep {
  id: string
  targetElement?: string
  position?: {
    top?: string
    left?: string
    right?: string
    bottom?: string
  }
  arrowPosition?: 'top' | 'bottom' | 'left' | 'right'
  action?: 'wait' | 'auto' | 'create-project' | 'create-page'
  requiresAction?: boolean
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    position: { top: '50%', left: '50%' },
    action: 'auto',
  },
  {
    id: 'create-project',
    targetElement: '[data-tutorial="new-project-button"]',
    position: { top: '20%', left: '300px' },
    arrowPosition: 'left',
    action: 'create-project',
    requiresAction: true,
  },
  {
    id: 'create-page',
    targetElement: '[data-tutorial="new-page-button"]',
    position: { top: '30%', left: '300px' },
    arrowPosition: 'left',
    action: 'create-page',
    requiresAction: true,
  },
  {
    id: 'add-blocks',
    targetElement: '[data-tutorial="editor"]',
    position: { top: '20%', left: '50%' },
    arrowPosition: 'top',
    action: 'wait',
  },
  {
    id: 'format-text',
    targetElement: '[data-tutorial="editor-toolbar"]',
    position: { top: '15%', left: '50%' },
    arrowPosition: 'top',
    action: 'wait',
  },
  {
    id: 'create-variable',
    targetElement: '[data-tutorial="variables-button"]',
    position: { top: '20%', right: '300px' },
    arrowPosition: 'right',
    action: 'wait',
  },
  {
    id: 'explore-settings',
    targetElement: '[data-tutorial="settings-button"]',
    position: { bottom: '100px', left: '300px' },
    arrowPosition: 'left',
    action: 'wait',
  },
  {
    id: 'finish',
    position: { top: '50%', left: '50%' },
    action: 'auto',
  },
]
