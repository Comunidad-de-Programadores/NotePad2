import TurndownService from 'turndown';
import showdown from 'showdown';
import { gfm } from 'turndown-plugin-gfm';

/**
 * Configure Turndown service for HTML to Markdown conversion
 */
function createTurndownService(): TurndownService {
  const turndownService = new TurndownService({
    headingStyle: 'atx',
    hr: '---',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    fence: '```',
    emDelimiter: '_',
    strongDelimiter: '**',
    linkStyle: 'inlined',
  });

  // Use GitHub Flavored Markdown plugin for tables and strikethrough
  turndownService.use(gfm);

  // Custom rule for task lists (checkboxes)
  turndownService.addRule('taskList', {
    filter: (node) => {
      return (
        node.nodeName === 'LI' &&
        node.parentNode?.nodeName === 'UL' &&
        node.firstChild?.nodeName === 'INPUT' &&
        (node.firstChild as HTMLInputElement).type === 'checkbox'
      );
    },
    replacement: (content, node) => {
      const checkbox = (node as HTMLElement).querySelector('input[type="checkbox"]');
      const checked = checkbox?.hasAttribute('checked') ? 'x' : ' ';
      const text = (node as HTMLElement).textContent?.trim() || '';
      return `- [${checked}] ${text}\n`;
    },
  });

  // Custom rule for callouts/alerts (used in TipTap)
  turndownService.addRule('callout', {
    filter: (node) => {
      return (
        node.nodeName === 'DIV' &&
        (node as HTMLElement).hasAttribute('data-type') &&
        (node as HTMLElement).getAttribute('data-type') === 'callout'
      );
    },
    replacement: (content, node) => {
      const type = (node as HTMLElement).getAttribute('data-callout-type') || 'info';
      const emoji = getCalloutEmoji(type);
      return `> ${emoji} **${type.toUpperCase()}**\n> \n> ${content}\n\n`;
    },
  });

  // Custom rule for variables ({{@variable_name}})
  turndownService.addRule('variable', {
    filter: (node) => {
      return (
        node.nodeName === 'SPAN' &&
        (node as HTMLElement).hasAttribute('data-type') &&
        (node as HTMLElement).getAttribute('data-type') === 'variable'
      );
    },
    replacement: (content, node) => {
      const variableName = (node as HTMLElement).getAttribute('data-variable-name') || '';
      return `{{@${variableName}}}`;
    },
  });

  // Custom rule for code blocks with language
  turndownService.addRule('codeBlock', {
    filter: (node) => {
      return (
        node.nodeName === 'PRE' &&
        node.firstChild?.nodeName === 'CODE'
      );
    },
    replacement: (content, node) => {
      const codeElement = node.firstChild as HTMLElement;
      const language = getLanguageFromClass(codeElement.className);
      const code = codeElement.textContent || '';
      return `\n\`\`\`${language}\n${code}\n\`\`\`\n\n`;
    },
  });

  // Custom rule for highlights
  turndownService.addRule('highlight', {
    filter: (node) => {
      return (
        node.nodeName === 'MARK' ||
        ((node as HTMLElement).style && (node as HTMLElement).style.backgroundColor)
      );
    },
    replacement: (content) => {
      return `==${content}==`;
    },
  });

  // Custom rule for Obsidian-style links [[page]]
  turndownService.addRule('wikiLink', {
    filter: (node) => {
      return (
        node.nodeName === 'A' &&
        (node as HTMLElement).hasAttribute('data-type') &&
        (node as HTMLElement).getAttribute('data-type') === 'wiki-link'
      );
    },
    replacement: (content, node) => {
      const href = (node as HTMLElement).getAttribute('href') || '';
      return `[[${href}]]`;
    },
  });

  return turndownService;
}

/**
 * Configure Showdown converter for Markdown to HTML conversion
 */
function createShowdownConverter(): showdown.Converter {
  const converter = new showdown.Converter({
    tables: true,
    strikethrough: true,
    tasklists: true,
    simpleLineBreaks: false,
    openLinksInNewWindow: false,
    backslashEscapesHTMLTags: true,
    emoji: true,
    underline: true,
    completeHTMLDocument: false,
    metadata: false,
    splitAdjacentBlockquotes: true,
  });

  // Enable GitHub Flavored Markdown features
  converter.setFlavor('github');

  return converter;
}

/**
 * Convert HTML to Markdown
 */
export function htmlToMarkdown(html: string): string {
  if (!html || html.trim() === '') {
    return '';
  }

  const turndownService = createTurndownService();
  let markdown = turndownService.turndown(html);

  // Post-process: Clean up extra newlines
  markdown = markdown.replace(/\n{3,}/g, '\n\n');

  // Post-process: Ensure proper spacing around code blocks
  markdown = markdown.replace(/```\n\n/g, '```\n');
  markdown = markdown.replace(/\n\n```/g, '\n```');

  return markdown.trim();
}

/**
 * Convert Markdown to HTML
 */
export function markdownToHtml(markdown: string): string {
  if (!markdown || markdown.trim() === '') {
    return '';
  }

  const converter = createShowdownConverter();
  let html = converter.makeHtml(markdown);

  // Post-process: Convert highlight syntax (==text==) to <mark>
  html = html.replace(/==([^=]+)==/g, '<mark>$1</mark>');

  // Post-process: Convert variable syntax ({{@variable_name}}) to custom span
  html = html.replace(/\{\{@(\w+)\}\}/g, '<span data-type="variable" data-variable-name="$1">{{@$1}}</span>');

  // Post-process: Convert Obsidian-style links [[page]] to custom links
  html = html.replace(/\[\[([^\]]+)\]\]/g, '<a data-type="wiki-link" href="$1">$1</a>');

  // Post-process: Convert callout syntax to custom divs
  html = html.replace(
    /<blockquote>\s*<p>(📝|⚠️|❌|ℹ️|💡)\s*<strong>(\w+)<\/strong><\/p>\s*<p>(.*?)<\/p>\s*<\/blockquote>/gs,
    (match, emoji, type, content) => {
      return `<div data-type="callout" data-callout-type="${type.toLowerCase()}">${emoji} <strong>${type}</strong><br>${content}</div>`;
    }
  );

  return html;
}

/**
 * Get callout emoji based on type
 */
function getCalloutEmoji(type: string): string {
  const emojis: Record<string, string> = {
    info: 'ℹ️',
    warning: '⚠️',
    error: '❌',
    success: '✅',
    note: '📝',
    tip: '💡',
  };
  return emojis[type.toLowerCase()] || 'ℹ️';
}

/**
 * Extract language from code block class name
 */
function getLanguageFromClass(className: string): string {
  if (!className) return '';

  // Match patterns like "language-javascript" or "lang-javascript"
  const match = className.match(/(?:language|lang)-(\w+)/);
  return match ? match[1] : '';
}
