import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Document, Paragraph, TextRun, HeadingLevel, Packer } from 'docx';
import TurndownService from 'turndown';
import type { Note } from '../types/note';
import type { ExportOptions, ExportProgress, PageExportData } from '../types/export';

/**
 * Export utilities for converting notes to various formats
 */

// Initialize Turndown service for HTML to Markdown conversion
const turndownService = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  emDelimiter: '*',
});

// Custom rules for Turndown
turndownService.addRule('strikethrough', {
  filter: ['del', 's'] as any,
  replacement: (content: string) => `~~${content}~~`,
});

turndownService.addRule('highlight', {
  filter: ((node: any) => {
    return node.nodeName === 'MARK' || (node.nodeName === 'SPAN' && node.style && node.style.backgroundColor);
  }) as any,
  replacement: (content: string) => `==${content}==`,
});

/**
 * Convert HTML content to clean Markdown
 */
export function htmlToMarkdown(html: string, includeImages: boolean = true): string {
  if (!includeImages) {
    // Remove images before conversion
    html = html.replace(/<img[^>]*>/g, '');
  }

  return turndownService.turndown(html);
}

/**
 * Export note as Markdown (.md)
 */
export async function exportAsMarkdown(
  note: Note,
  options: ExportOptions,
  subPages?: Note[],
  onProgress?: (progress: ExportProgress) => void
): Promise<Blob> {
  onProgress?.({ status: 'preparing', progress: 10, message: 'Preparing Markdown export...' });

  let markdown = '';

  // Add title
  markdown += `# ${note.title}\n\n`;

  // Add metadata
  markdown += `---\n`;
  markdown += `Created: ${new Date(note.createdAt).toLocaleString()}\n`;
  markdown += `Updated: ${new Date(note.updatedAt).toLocaleString()}\n`;
  if (note.tags && note.tags.length > 0) {
    markdown += `Tags: ${note.tags.join(', ')}\n`;
  }
  markdown += `---\n\n`;

  onProgress?.({ status: 'converting', progress: 40, message: 'Converting content...' });

  // Add table of contents if requested
  if (options.includeToc) {
    markdown += `## Table of Contents\n\n`;
    const headings = extractHeadings(note.content);
    headings.forEach(heading => {
      const indent = '  '.repeat(heading.level - 1);
      const link = heading.text.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');
      markdown += `${indent}- [${heading.text}](#${link})\n`;
    });
    markdown += '\n';
  }

  // Convert content
  const imageHandling = options.imageHandling || 'link';
  let content = note.content;

  if (imageHandling === 'link') {
    // Keep images as markdown links
    content = htmlToMarkdown(content, true);
  } else if (imageHandling === 'embed') {
    // Convert to markdown with embedded images
    content = htmlToMarkdown(content, true);
  } else {
    // Remove images
    content = htmlToMarkdown(content, false);
  }

  markdown += content;

  // Add variables section if exists
  if (note.variables && note.variables.length > 0) {
    markdown += '\n\n---\n\n## Variables\n\n';
    note.variables.forEach(v => {
      markdown += `- **${v.name}**: ${v.value}\n`;
    });
  }

  onProgress?.({ status: 'converting', progress: 70, message: 'Adding sub-pages...' });

  // Add sub-pages if requested
  if (options.includeSubPages && subPages && subPages.length > 0) {
    markdown += '\n\n---\n\n## Sub-pages\n\n';
    for (const subPage of subPages) {
      markdown += `### ${subPage.title}\n\n`;
      markdown += htmlToMarkdown(subPage.content, imageHandling !== 'link');
      markdown += '\n\n';
    }
  }

  onProgress?.({ status: 'generating', progress: 90, message: 'Creating file...' });

  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });

  onProgress?.({ status: 'complete', progress: 100, message: 'Export complete!' });

  return blob;
}

/**
 * Export note as HTML (.html)
 */
export async function exportAsHTML(
  note: Note,
  options: ExportOptions,
  subPages?: Note[],
  onProgress?: (progress: ExportProgress) => void
): Promise<Blob> {
  onProgress?.({ status: 'preparing', progress: 10, message: 'Preparing HTML export...' });

  // Inline CSS styles
  const styles = `
    <style>
      * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        line-height: 1.6;
        color: #333;
        max-width: 900px;
        margin: 0 auto;
        padding: 40px 20px;
        background: #fff;
      }
      h1, h2, h3, h4, h5, h6 {
        margin-top: 24px;
        margin-bottom: 16px;
        font-weight: 600;
        line-height: 1.25;
      }
      h1 { font-size: 2em; border-bottom: 1px solid #eee; padding-bottom: 8px; }
      h2 { font-size: 1.5em; }
      h3 { font-size: 1.25em; }
      p { margin-bottom: 16px; }
      ul, ol { margin-bottom: 16px; padding-left: 2em; }
      li { margin-bottom: 4px; }
      code {
        background: #f6f8fa;
        padding: 2px 6px;
        border-radius: 3px;
        font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
        font-size: 0.9em;
      }
      pre {
        background: #f6f8fa;
        padding: 16px;
        border-radius: 6px;
        overflow-x: auto;
        margin-bottom: 16px;
      }
      pre code {
        background: none;
        padding: 0;
      }
      blockquote {
        border-left: 4px solid #ddd;
        padding-left: 16px;
        color: #666;
        margin-bottom: 16px;
      }
      table {
        border-collapse: collapse;
        width: 100%;
        margin-bottom: 16px;
      }
      th, td {
        border: 1px solid #ddd;
        padding: 8px 12px;
        text-align: left;
      }
      th {
        background: #f6f8fa;
        font-weight: 600;
      }
      img {
        max-width: 100%;
        height: auto;
        margin: 16px 0;
      }
      .metadata {
        background: #f6f8fa;
        padding: 16px;
        border-radius: 6px;
        margin-bottom: 24px;
        font-size: 0.9em;
        color: #666;
      }
      .metadata-item {
        margin-bottom: 4px;
      }
      .toc {
        background: #f9f9f9;
        padding: 20px;
        border-radius: 6px;
        margin-bottom: 24px;
      }
      .toc h2 {
        margin-top: 0;
      }
      .toc ul {
        list-style: none;
        padding-left: 0;
      }
      .toc li {
        margin-bottom: 8px;
      }
      .toc a {
        color: #0066cc;
        text-decoration: none;
      }
      .toc a:hover {
        text-decoration: underline;
      }
      .sub-pages {
        margin-top: 40px;
        padding-top: 24px;
        border-top: 2px solid #eee;
      }
      .page-icon {
        font-size: 1.5em;
        margin-right: 8px;
      }
      .variables-section {
        margin-top: 40px;
        padding: 20px;
        background: #f9f9f9;
        border-radius: 6px;
      }
      .variable-item {
        margin-bottom: 8px;
      }
    </style>
  `;

  onProgress?.({ status: 'converting', progress: 40, message: 'Converting content...' });

  let html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${note.title}</title>
  ${styles}
</head>
<body>
  <h1>${note.icon ? `<span class="page-icon">${note.icon}</span>` : ''}${note.title}</h1>

  <div class="metadata">
    <div class="metadata-item"><strong>Created:</strong> ${new Date(note.createdAt).toLocaleString()}</div>
    <div class="metadata-item"><strong>Updated:</strong> ${new Date(note.updatedAt).toLocaleString()}</div>
    ${note.tags && note.tags.length > 0 ? `<div class="metadata-item"><strong>Tags:</strong> ${note.tags.join(', ')}</div>` : ''}
  </div>
`;

  // Add table of contents
  if (options.includeToc) {
    const headings = extractHeadings(note.content);
    if (headings.length > 0) {
      html += `<div class="toc">
        <h2>Table of Contents</h2>
        <ul>`;
      headings.forEach(heading => {
        const id = heading.text.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');
        html += `<li style="margin-left: ${(heading.level - 1) * 20}px">
          <a href="#${id}">${heading.text}</a>
        </li>`;
      });
      html += `</ul></div>`;
    }
  }

  // Add content
  let content = note.content;

  // Convert images to base64 if requested
  if (options.imageHandling === 'base64') {
    content = await convertImagesToBase64(content);
  }

  html += `<div class="content">${content}</div>`;

  // Add variables
  if (note.variables && note.variables.length > 0) {
    html += `<div class="variables-section">
      <h2>Variables</h2>`;
    note.variables.forEach(v => {
      html += `<div class="variable-item"><strong>${v.name}:</strong> ${v.value}</div>`;
    });
    html += `</div>`;
  }

  onProgress?.({ status: 'converting', progress: 70, message: 'Adding sub-pages...' });

  // Add sub-pages
  if (options.includeSubPages && subPages && subPages.length > 0) {
    html += `<div class="sub-pages">
      <h2>Sub-pages</h2>`;
    for (const subPage of subPages) {
      html += `<div class="sub-page">
        <h3>${subPage.icon ? `<span class="page-icon">${subPage.icon}</span>` : ''}${subPage.title}</h3>
        ${subPage.content}
      </div>`;
    }
    html += `</div>`;
  }

  html += `
</body>
</html>`;

  onProgress?.({ status: 'generating', progress: 90, message: 'Creating file...' });

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });

  onProgress?.({ status: 'complete', progress: 100, message: 'Export complete!' });

  return blob;
}

/**
 * Export note as PDF (.pdf)
 */
export async function exportAsPDF(
  note: Note,
  options: ExportOptions,
  subPages?: Note[],
  onProgress?: (progress: ExportProgress) => void
): Promise<Blob> {
  onProgress?.({ status: 'preparing', progress: 10, message: 'Preparing PDF export...' });

  // Create a temporary container for rendering
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.width = '210mm'; // A4 width
  container.style.padding = '20mm';
  container.style.background = 'white';
  document.body.appendChild(container);

  try {
    onProgress?.({ status: 'converting', progress: 30, message: 'Rendering content...' });

    // Build HTML content
    let htmlContent = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h1 style="border-bottom: 2px solid #333; padding-bottom: 10px;">
          ${note.icon || ''} ${note.title}
        </h1>
        <div style="margin: 20px 0; padding: 10px; background: #f5f5f5; border-radius: 5px; font-size: 12px;">
          <div><strong>Created:</strong> ${new Date(note.createdAt).toLocaleString()}</div>
          <div><strong>Updated:</strong> ${new Date(note.updatedAt).toLocaleString()}</div>
          ${note.tags && note.tags.length > 0 ? `<div><strong>Tags:</strong> ${note.tags.join(', ')}</div>` : ''}
        </div>
    `;

    // Add TOC
    if (options.includeToc) {
      const headings = extractHeadings(note.content);
      if (headings.length > 0) {
        htmlContent += `<div style="margin: 20px 0; padding: 15px; background: #f9f9f9; border-radius: 5px;">
          <h2 style="margin-top: 0;">Table of Contents</h2>
          <ul style="list-style: none; padding-left: 0;">`;
        headings.forEach(heading => {
          htmlContent += `<li style="margin-left: ${(heading.level - 1) * 15}px; margin-bottom: 5px;">${heading.text}</li>`;
        });
        htmlContent += `</ul></div>`;
      }
    }

    htmlContent += note.content;

    // Add variables
    if (note.variables && note.variables.length > 0) {
      htmlContent += `<div style="margin-top: 30px; padding: 15px; background: #f9f9f9; border-radius: 5px;">
        <h2>Variables</h2>`;
      note.variables.forEach(v => {
        htmlContent += `<div style="margin-bottom: 5px;"><strong>${v.name}:</strong> ${v.value}</div>`;
      });
      htmlContent += `</div>`;
    }

    // Add sub-pages
    if (options.includeSubPages && subPages && subPages.length > 0) {
      htmlContent += `<div style="margin-top: 40px; padding-top: 20px; border-top: 2px solid #ccc;">
        <h2>Sub-pages</h2>`;
      subPages.forEach(subPage => {
        htmlContent += `<div style="margin-top: 20px;">
          <h3>${subPage.icon || ''} ${subPage.title}</h3>
          ${subPage.content}
        </div>`;
      });
      htmlContent += `</div>`;
    }

    htmlContent += '</div>';
    container.innerHTML = htmlContent;

    onProgress?.({ status: 'generating', progress: 60, message: 'Generating PDF...' });

    // Convert to canvas
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
    });

    onProgress?.({ status: 'generating', progress: 80, message: 'Creating PDF document...' });

    // Create PDF
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const imgWidth = 210; // A4 width in mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    const pageHeight = 297; // A4 height in mm
    let heightLeft = imgHeight;
    let position = 0;

    // Add image to PDF (split into pages if needed)
    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    // Add page numbers and footer
    const pageCount = pdf.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      pdf.setPage(i);
      pdf.setFontSize(9);
      pdf.setTextColor(128);
      pdf.text(
        `${note.title} - Page ${i} of ${pageCount}`,
        pdf.internal.pageSize.getWidth() / 2,
        pdf.internal.pageSize.getHeight() - 10,
        { align: 'center' }
      );
      pdf.text(
        new Date().toLocaleDateString(),
        pdf.internal.pageSize.getWidth() - 20,
        pdf.internal.pageSize.getHeight() - 10,
        { align: 'right' }
      );
    }

    onProgress?.({ status: 'complete', progress: 100, message: 'PDF export complete!' });

    const blob = pdf.output('blob');
    return blob;
  } finally {
    document.body.removeChild(container);
  }
}

/**
 * Export note as Word document (.docx)
 */
export async function exportAsDocx(
  note: Note,
  options: ExportOptions,
  subPages?: Note[],
  onProgress?: (progress: ExportProgress) => void
): Promise<Blob> {
  onProgress?.({ status: 'preparing', progress: 10, message: 'Preparing Word export...' });

  const children: any[] = [];

  // Add title
  children.push(
    new Paragraph({
      text: note.title,
      heading: HeadingLevel.HEADING_1,
    })
  );

  // Add metadata
  children.push(
    new Paragraph({
      children: [
        new TextRun({ text: 'Created: ', bold: true }),
        new TextRun(new Date(note.createdAt).toLocaleString()),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Updated: ', bold: true }),
        new TextRun(new Date(note.updatedAt).toLocaleString()),
      ],
    })
  );

  if (note.tags && note.tags.length > 0) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: 'Tags: ', bold: true }),
          new TextRun(note.tags.join(', ')),
        ],
      })
    );
  }

  children.push(new Paragraph({ text: '' })); // Empty line

  onProgress?.({ status: 'converting', progress: 40, message: 'Converting content...' });

  // Convert HTML to Word paragraphs
  const contentParagraphs = await htmlToDocxParagraphs(note.content);
  children.push(...contentParagraphs);

  // Add variables
  if (note.variables && note.variables.length > 0) {
    children.push(
      new Paragraph({ text: '' }),
      new Paragraph({
        text: 'Variables',
        heading: HeadingLevel.HEADING_2,
      })
    );
    note.variables.forEach(v => {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${v.name}: `, bold: true }),
            new TextRun(String(v.value)),
          ],
        })
      );
    });
  }

  onProgress?.({ status: 'converting', progress: 70, message: 'Adding sub-pages...' });

  // Add sub-pages
  if (options.includeSubPages && subPages && subPages.length > 0) {
    children.push(
      new Paragraph({ text: '' }),
      new Paragraph({
        text: 'Sub-pages',
        heading: HeadingLevel.HEADING_2,
      })
    );

    for (const subPage of subPages) {
      children.push(
        new Paragraph({
          text: subPage.title,
          heading: HeadingLevel.HEADING_3,
        })
      );
      const subPageParagraphs = await htmlToDocxParagraphs(subPage.content);
      children.push(...subPageParagraphs);
    }
  }

  onProgress?.({ status: 'generating', progress: 90, message: 'Creating document...' });

  // Create document
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);

  onProgress?.({ status: 'complete', progress: 100, message: 'Word export complete!' });

  return blob;
}

/**
 * Export note as JSON (.json)
 */
export async function exportAsJSON(
  note: Note,
  options: ExportOptions,
  subPages?: Note[],
  onProgress?: (progress: ExportProgress) => void
): Promise<Blob> {
  onProgress?.({ status: 'preparing', progress: 30, message: 'Preparing JSON export...' });

  const exportData: PageExportData = {
    id: note.id,
    title: note.title,
    content: note.content,
    icon: note.icon,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
    tags: note.tags,
    customProperties: note.customProperties,
    variables: note.variables,
    tocSettings: note.tocSettings,
  };

  onProgress?.({ status: 'converting', progress: 60, message: 'Adding sub-pages...' });

  if (options.includeSubPages && subPages && subPages.length > 0) {
    exportData.subPages = subPages.map(sp => ({
      id: sp.id,
      title: sp.title,
      content: sp.content,
      icon: sp.icon,
      createdAt: sp.createdAt,
      updatedAt: sp.updatedAt,
      tags: sp.tags,
      customProperties: sp.customProperties,
      variables: sp.variables,
    }));
  }

  onProgress?.({ status: 'generating', progress: 90, message: 'Creating file...' });

  const json = JSON.stringify(exportData, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });

  onProgress?.({ status: 'complete', progress: 100, message: 'JSON export complete!' });

  return blob;
}

/**
 * Helper: Extract headings from HTML content
 */
function extractHeadings(html: string): Array<{ level: number; text: string }> {
  const headings: Array<{ level: number; text: string }> = [];
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const headingElements = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');
  headingElements.forEach(el => {
    const level = parseInt(el.tagName.substring(1));
    const text = el.textContent || '';
    headings.push({ level, text });
  });

  return headings;
}

/**
 * Helper: Convert images to base64
 */
async function convertImagesToBase64(html: string): Promise<string> {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const images = doc.querySelectorAll('img');

  for (const img of Array.from(images)) {
    const src = img.getAttribute('src');
    if (src && !src.startsWith('data:')) {
      try {
        const response = await fetch(src);
        const blob = await response.blob();
        const base64 = await blobToBase64(blob);
        img.setAttribute('src', base64);
      } catch (error) {
        console.error('Failed to convert image to base64:', error);
      }
    }
  }

  return doc.body.innerHTML;
}

/**
 * Helper: Convert blob to base64
 */
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Helper: Convert HTML to docx paragraphs
 * This is a simplified conversion - in production you'd want a more robust parser
 */
async function htmlToDocxParagraphs(html: string): Promise<Paragraph[]> {
  const paragraphs: Paragraph[] = [];
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // Simple conversion - process each block element
  const elements = doc.body.children;

  for (const el of Array.from(elements)) {
    if (el.tagName.match(/^H[1-6]$/)) {
      const level = parseInt(el.tagName.substring(1));
      const headingLevel = [
        HeadingLevel.HEADING_1,
        HeadingLevel.HEADING_2,
        HeadingLevel.HEADING_3,
        HeadingLevel.HEADING_4,
        HeadingLevel.HEADING_5,
        HeadingLevel.HEADING_6,
      ][level - 1];

      paragraphs.push(
        new Paragraph({
          text: el.textContent || '',
          heading: headingLevel,
        })
      );
    } else if (el.tagName === 'P') {
      paragraphs.push(
        new Paragraph({
          text: el.textContent || '',
        })
      );
    } else if (el.tagName === 'UL' || el.tagName === 'OL') {
      const items = el.querySelectorAll('li');
      items.forEach(li => {
        paragraphs.push(
          new Paragraph({
            text: li.textContent || '',
            bullet: el.tagName === 'UL' ? { level: 0 } : undefined,
          })
        );
      });
    } else if (el.tagName === 'PRE' || el.tagName === 'CODE') {
      paragraphs.push(
        new Paragraph({
          text: el.textContent || '',
          style: 'Code',
        })
      );
    } else {
      // Fallback for other elements
      const text = el.textContent || '';
      if (text.trim()) {
        paragraphs.push(
          new Paragraph({
            text: text,
          })
        );
      }
    }
  }

  return paragraphs;
}

/**
 * Download blob as file
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Get file extension for format
 */
export function getFileExtension(format: string): string {
  const extensions: Record<string, string> = {
    markdown: 'md',
    html: 'html',
    pdf: 'pdf',
    docx: 'docx',
    json: 'json',
  };
  return extensions[format] || 'txt';
}
