import mammoth from 'mammoth';
import DOMPurify from 'dompurify';
import type { ImportOptions, PageExportData } from '../types/export';
import type { Note } from '../types/note';

/**
 * Import utilities for converting various formats to notes
 */

/**
 * Import from Markdown (.md)
 */
export async function importFromMarkdown(
  fileContent: string,
  options: ImportOptions
): Promise<{ content: string; title: string; metadata?: any }> {
  // Parse front matter if exists
  let title = 'Untitled';
  let metadata: any = {};
  let content = fileContent;

  // Check for YAML front matter
  const frontMatterMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (frontMatterMatch) {
    const frontMatter = frontMatterMatch[1];
    content = frontMatterMatch[2];

    // Parse simple key-value pairs
    frontMatter.split('\n').forEach(line => {
      const match = line.match(/^(\w+):\s*(.+)$/);
      if (match) {
        const key = match[1].toLowerCase();
        const value = match[2];
        if (key === 'title') {
          title = value;
        } else {
          metadata[key] = value;
        }
      }
    });
  }

  // Extract title from first heading if not in front matter
  const firstHeadingMatch = content.match(/^#\s+(.+)$/m);
  if (firstHeadingMatch && title === 'Untitled') {
    title = firstHeadingMatch[1];
    // Remove the first heading from content
    content = content.replace(/^#\s+.+$/m, '').trim();
  }

  // Convert Markdown to HTML
  const html = markdownToHTML(content, options.preserveFormatting);

  return {
    content: html,
    title,
    metadata,
  };
}

/**
 * Import from HTML (.html)
 */
export async function importFromHTML(
  fileContent: string,
  options: ImportOptions
): Promise<{ content: string; title: string; metadata?: any }> {
  const parser = new DOMParser();
  const doc = parser.parseFromString(fileContent, 'text/html');

  // Extract title
  let title = 'Untitled';
  const titleElement = doc.querySelector('title');
  if (titleElement) {
    title = titleElement.textContent || 'Untitled';
  } else {
    const h1 = doc.querySelector('h1');
    if (h1) {
      title = h1.textContent || 'Untitled';
    }
  }

  // Extract metadata
  const metadata: any = {};
  const metaTags = doc.querySelectorAll('meta');
  metaTags.forEach(meta => {
    const name = meta.getAttribute('name') || meta.getAttribute('property');
    const content = meta.getAttribute('content');
    if (name && content) {
      metadata[name] = content;
    }
  });

  // Get body content
  let content = doc.body.innerHTML || fileContent;

  // Clean HTML if requested
  if (options.cleanHtml) {
    content = cleanHTML(content);
  }

  // Sanitize HTML
  content = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: [
      'p', 'br', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'strong', 'em', 'u', 's', 'mark', 'code', 'pre',
      'a', 'img', 'video',
      'ul', 'ol', 'li',
      'blockquote', 'hr',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'div', 'span',
    ],
    ALLOWED_ATTR: [
      'href', 'src', 'alt', 'title',
      'class', 'id',
      'style', // For colors and highlights
      'width', 'height',
      'colspan', 'rowspan',
    ],
  });

  return {
    content,
    title,
    metadata,
  };
}

/**
 * Import from Word (.docx)
 */
export async function importFromDocx(
  file: File,
  _options: ImportOptions
): Promise<{ content: string; title: string; metadata?: any }> {
  const arrayBuffer = await file.arrayBuffer();

  const result = await mammoth.convertToHtml(
    { arrayBuffer },
    {
      convertImage: mammoth.images.imgElement((image) => {
        return image.read('base64').then((imageBuffer) => {
          return {
            src: `data:${image.contentType};base64,${imageBuffer}`,
          };
        });
      }),
    }
  );

  let content = result.value;
  const warnings = result.messages;

  // Sanitize the HTML
  content = DOMPurify.sanitize(content);

  // Extract title from first heading
  const parser = new DOMParser();
  const doc = parser.parseFromString(content, 'text/html');
  let title = 'Untitled';
  const h1 = doc.querySelector('h1');
  if (h1) {
    title = h1.textContent || 'Untitled';
  }

  const metadata = {
    warnings: warnings.length > 0 ? warnings : undefined,
  };

  return {
    content,
    title,
    metadata,
  };
}

/**
 * Import from plain text (.txt)
 */
export async function importFromText(
  fileContent: string,
  _options: ImportOptions
): Promise<{ content: string; title: string }> {
  // Extract title from first line
  const lines = fileContent.split('\n');
  let title = 'Untitled';
  let contentLines = lines;

  if (lines.length > 0 && lines[0].trim()) {
    title = lines[0].trim();
    contentLines = lines.slice(1);
  }

  // Convert paragraphs to HTML
  const paragraphs = contentLines
    .join('\n')
    .split(/\n\n+/)
    .filter(p => p.trim())
    .map(p => `<p>${escapeHTML(p.trim())}</p>`)
    .join('\n');

  return {
    content: paragraphs,
    title,
  };
}

/**
 * Import from JSON (.json)
 */
export async function importFromJSON(
  fileContent: string,
  _options: ImportOptions
): Promise<{ content: string; title: string; data: PageExportData }> {
  const data: PageExportData = JSON.parse(fileContent);

  // Validate structure
  if (!data.title || !data.content) {
    throw new Error('Invalid JSON structure: missing required fields (title, content)');
  }

  return {
    content: data.content,
    title: data.title,
    data,
  };
}

/**
 * Process imported content and create Note structure
 */
export function createNoteFromImport(
  importedData: { content: string; title: string; metadata?: any; data?: PageExportData },
  projectId: string,
  parentId?: string | null
): Partial<Note> {
  const now = new Date();

  const note: Partial<Note> = {
    title: importedData.title,
    content: importedData.content,
    projectId,
    parentId: parentId || null,
    createdAt: now,
    updatedAt: now,
    tags: [],
    isFavorite: false,
    isArchived: false,
    icon: '📄',
    relatedLinks: [],
    customProperties: [],
  };

  // Restore additional data if from JSON export
  if (importedData.data) {
    const data = importedData.data;
    note.icon = data.icon || '📄';
    note.tags = data.tags || [];
    note.customProperties = data.customProperties || [];
    note.variables = data.variables || [];
    note.tocSettings = data.tocSettings;
    note.createdAt = new Date(data.createdAt);
    note.updatedAt = new Date(data.updatedAt);
  }

  // Process metadata
  if (importedData.metadata) {
    const meta = importedData.metadata;

    // Parse tags if present
    if (meta.tags) {
      note.tags = meta.tags.split(',').map((t: string) => t.trim());
    }

    // Parse created/updated dates
    if (meta.created) {
      note.createdAt = new Date(meta.created);
    }
    if (meta.updated) {
      note.updatedAt = new Date(meta.updated);
    }
  }

  return note;
}

/**
 * Helper: Convert Markdown to HTML
 * This is a simplified converter - for production consider using a library like 'marked'
 */
function markdownToHTML(markdown: string, _preserveFormatting: boolean = true): string {
  let html = markdown;

  // Headers
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__(.+?)__/g, '<strong>$1</strong>');

  // Italic
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  html = html.replace(/_(.+?)_/g, '<em>$1</em>');

  // Strikethrough
  html = html.replace(/~~(.+?)~~/g, '<s>$1</s>');

  // Highlight
  html = html.replace(/==(.+?)==/g, '<mark>$1</mark>');

  // Code inline
  html = html.replace(/`(.+?)`/g, '<code>$1</code>');

  // Code blocks
  html = html.replace(/```(\w+)?\n([\s\S]+?)```/g, (_match, lang, code) => {
    return `<pre><code class="language-${lang || 'plaintext'}">${escapeHTML(code.trim())}</code></pre>`;
  });

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

  // Images
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />');

  // Unordered lists
  html = html.replace(/^\* (.+)$/gim, '<li>$1</li>');
  html = html.replace(/^- (.+)$/gim, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

  // Ordered lists
  html = html.replace(/^\d+\. (.+)$/gim, '<li>$1</li>');

  // Blockquotes
  html = html.replace(/^> (.+)$/gim, '<blockquote>$1</blockquote>');

  // Horizontal rules
  html = html.replace(/^---$/gim, '<hr />');
  html = html.replace(/^\*\*\*$/gim, '<hr />');

  // Paragraphs (lines not already wrapped)
  const lines = html.split('\n');
  const wrappedLines = lines.map(line => {
    if (!line.match(/^<[^>]+>/)) {
      return line.trim() ? `<p>${line}</p>` : '';
    }
    return line;
  });
  html = wrappedLines.join('\n');

  return html;
}

/**
 * Helper: Clean HTML by removing external styles and scripts
 */
function cleanHTML(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // Remove script tags
  doc.querySelectorAll('script').forEach(el => el.remove());

  // Remove style tags
  doc.querySelectorAll('style').forEach(el => el.remove());

  // Remove inline styles (optional)
  doc.querySelectorAll('[style]').forEach(el => {
    const style = el.getAttribute('style') || '';
    // Keep only color and background-color
    const colorMatch = style.match(/color:\s*([^;]+)/);
    const bgColorMatch = style.match(/background-color:\s*([^;]+)/);

    let newStyle = '';
    if (colorMatch) newStyle += `color: ${colorMatch[1]};`;
    if (bgColorMatch) newStyle += `background-color: ${bgColorMatch[1]};`;

    if (newStyle) {
      el.setAttribute('style', newStyle);
    } else {
      el.removeAttribute('style');
    }
  });

  // Remove class attributes (optional)
  doc.querySelectorAll('[class]').forEach(el => {
    el.removeAttribute('class');
  });

  return doc.body.innerHTML;
}

/**
 * Helper: Escape HTML special characters
 */
function escapeHTML(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Validate import file
 */
export function validateImportFile(file: File, format: string): { valid: boolean; error?: string } {
  const maxSize = 50 * 1024 * 1024; // 50MB

  if (file.size > maxSize) {
    return { valid: false, error: 'File size exceeds 50MB limit' };
  }

  const validExtensions: Record<string, string[]> = {
    markdown: ['.md', '.markdown'],
    html: ['.html', '.htm'],
    docx: ['.docx'],
    txt: ['.txt'],
    json: ['.json'],
  };

  const extensions = validExtensions[format];
  if (!extensions) {
    return { valid: false, error: `Unsupported format: ${format}` };
  }

  const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
  if (!extensions.includes(fileExt)) {
    return { valid: false, error: `Invalid file extension. Expected: ${extensions.join(', ')}` };
  }

  return { valid: true };
}

/**
 * Read file as text
 */
export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

/**
 * Detect file format from content
 */
export function detectFileFormat(filename: string): string | null {
  const ext = filename.substring(filename.lastIndexOf('.')).toLowerCase();
  const formatMap: Record<string, string> = {
    '.md': 'markdown',
    '.markdown': 'markdown',
    '.html': 'html',
    '.htm': 'html',
    '.docx': 'docx',
    '.txt': 'txt',
    '.json': 'json',
  };
  return formatMap[ext] || null;
}
