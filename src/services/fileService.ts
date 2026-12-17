import DOMPurify from 'dompurify';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas-pro';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageNumber,
  PageOrientation as DocxOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
  convertInchesToTwip,
} from 'docx';
import {
  MARGIN_PRESETS_PX,
  PAGE_DIMENSIONS_MM,
  type DocumentFileType,
  type WordDocument,
} from '../types/document';

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB limit

export interface ImportedFileResult {
  title: string;
  content: string;
  fileType: DocumentFileType;
  warnings: string[];
}

export function sanitizeDocumentHtml(rawHtml: string): string {
  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'del', 'ins',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code',
      'a', 'img', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'colgroup', 'col',
      'span', 'div', 'hr', 'sub', 'sup', 'mark', 'svg', 'rect', 'circle', 'polygon', 'line', 'text',
    ],
    ALLOWED_ATTR: [
      'href', 'target', 'rel', 'src', 'alt', 'width', 'height', 'style', 'class',
      'colspan', 'rowspan', 'data-page-break', 'data-type', 'data-shape',
      'data-comment-id', 'data-track-type', 'data-author', 'data-date',
      'viewBox', 'fill', 'stroke', 'stroke-width', 'x', 'y', 'rx', 'cx', 'cy', 'r', 'points',
    ],
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
  });
}

function stripExtension(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '').trim() || 'Imported Document';
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function safeFileName(title: string, ext: string): string {
  const clean = title.replace(/[\\/:*?"<>|]/g, '_').trim() || 'Idrishis_Document';
  return `${clean}.${ext}`;
}

export async function importDocumentFile(file: File): Promise<ImportedFileResult> {
  if (!file) {
    throw new Error('No file selected.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds the 25 MB maximum upload size.');
  }

  const lower = file.name.toLowerCase();
  const title = stripExtension(file.name);

  if (lower.endsWith('.docx')) {
    const arrayBuffer = await file.arrayBuffer();
    try {
      const result = await mammoth.convertToHtml({ arrayBuffer });
      const sanitized = sanitizeDocumentHtml(result.value || '<p></p>');
      const warnings = result.messages
        .filter((m) => m.type === 'warning')
        .slice(0, 5)
        .map((m) => m.message);
      return {
        title,
        content: sanitized || '<p></p>',
        fileType: 'docx',
        warnings,
      };
    } catch {
      throw new Error('Could not parse DOCX file. Please ensure it is a valid .docx archive (legacy binary .doc files are not supported).');
    }
  }

  if (lower.endsWith('.txt')) {
    const text = await file.text();
    const lines = text.split(/\r?\n/);
    const html = lines
      .map((line) => {
        const escaped = line
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        return `<p>${escaped || '<br>'}</p>`;
      })
      .join('');
    return {
      title,
      content: sanitizeDocumentHtml(html || '<p></p>'),
      fileType: 'txt',
      warnings: [],
    };
  }

  if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    const raw = await file.text();
    const parser = new DOMParser();
    const parsed = parser.parseFromString(raw, 'text/html');
    const bodyHtml = parsed.body?.innerHTML ?? raw;
    const sanitized = sanitizeDocumentHtml(bodyHtml);
    return {
      title,
      content: sanitized || '<p></p>',
      fileType: 'html',
      warnings: [],
    };
  }

  if (lower.endsWith('.odt')) {
    try {
      const zip = await JSZip.loadAsync(await file.arrayBuffer());
      const contentEntry = zip.file('content.xml');
      if (!contentEntry) {
        throw new Error('Missing content.xml in ODT archive.');
      }
      const xmlText = await contentEntry.async('text');
      const html = convertOdtXmlToHtml(xmlText);
      return {
        title,
        content: sanitizeDocumentHtml(html || '<p></p>'),
        fileType: 'odt',
        warnings: [
          'ODT import preserves paragraphs, headings, lists, and tables. Complex desktop frames or custom macros are simplified.',
        ],
      };
    } catch {
      throw new Error('Could not read ODT file. Ensure it is a valid OpenDocument Text (.odt) archive.');
    }
  }

  if (lower.endsWith('.iwdoc') || lower.endsWith('.json')) {
    try {
      const raw = await file.text();
      const data = JSON.parse(raw) as Partial<WordDocument>;
      if (typeof data.content !== 'string') {
        throw new Error('Invalid Idrishis Word document.');
      }
      return {
        title: typeof data.title === 'string' ? data.title : title,
        content: sanitizeDocumentHtml(data.content),
        fileType: 'iwdoc',
        warnings: [],
      };
    } catch {
      throw new Error('Could not parse Idrishis Word document file.');
    }
  }

  throw new Error('Unsupported file format. Supported formats: .docx, .txt, .html, .odt, .iwdoc.');
}

function convertOdtXmlToHtml(xmlText: string): string {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
  const body = xmlDoc.getElementsByTagName('office:text')[0] ?? xmlDoc.documentElement;
  if (!body) return '<p></p>';

  const escape = (str: string) =>
    str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const parts: string[] = [];
  const children = Array.from(body.children);

  for (const el of children) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'text:h') {
      const levelRaw = Number(el.getAttribute('text:outline-level') ?? '1');
      const level = Math.min(3, Math.max(1, Number.isFinite(levelRaw) ? levelRaw : 1));
      parts.push(`<h${level}>${escape(el.textContent ?? '')}</h${level}>`);
    } else if (tag === 'text:p') {
      const content = escape(el.textContent ?? '');
      parts.push(`<p>${content || '<br>'}</p>`);
    } else if (tag === 'text:list') {
      const items = Array.from(el.getElementsByTagName('text:list-item'))
        .map((li) => `<li>${escape(li.textContent ?? '')}</li>`)
        .join('');
      if (items) parts.push(`<ul>${items}</ul>`);
    } else if (tag === 'table:table') {
      const rows = Array.from(el.getElementsByTagName('table:table-row'))
        .map((row) => {
          const cells = Array.from(row.getElementsByTagName('table:table-cell'))
            .map((cell) => `<td>${escape(cell.textContent ?? '')}</td>`)
            .join('');
          return `<tr>${cells}</tr>`;
        })
        .join('');
      if (rows) parts.push(`<table><tbody>${rows}</tbody></table>`);
    }
  }

  return parts.join('') || '<p></p>';
}

export function exportToTxt(doc: WordDocument): void {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(doc.content, 'text/html');
  const lines: string[] = [];
  parsed.body.childNodes.forEach((node) => {
    const text = (node.textContent ?? '').trim();
    if (text) lines.push(text);
  });
  const blob = new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, safeFileName(doc.title, 'txt'));
}

export function exportToHtml(doc: WordDocument): void {
  const cleanBody = sanitizeDocumentHtml(doc.content);
  const fullHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${doc.title.replace(/</g, '&lt;')}</title>
  <style>
    body { font-family: 'Calibri', 'Plus Jakarta Sans', Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 24px; line-height: 1.6; color: #0f172a; }
    table { border-collapse: collapse; width: 100%; margin: 16px 0; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
    th { background: #f8fafc; }
    img { max-width: 100%; height: auto; }
  </style>
</head>
<body>
${cleanBody}
</body>
</html>`;
  const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, safeFileName(doc.title, 'html'));
}

export async function exportToOdt(doc: WordDocument): Promise<void> {
  const zip = new JSZip();
  zip.file('mimetype', 'application/vnd.oasis.opendocument.text', { compression: 'STORE' });

  const parser = new DOMParser();
  const parsed = parser.parseFromString(doc.content, 'text/html');
  const escXml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const bodyNodes: string[] = [];
  Array.from(parsed.body.children).forEach((el) => {
    const tag = el.tagName.toLowerCase();
    const txt = escXml(el.textContent ?? '');
    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      const level = tag.slice(1);
      bodyNodes.push(`<text:h text:outline-level="${level}">${txt}</text:h>`);
    } else if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.querySelectorAll('li'))
        .map((li) => `<text:list-item><text:p>${escXml(li.textContent ?? '')}</text:p></text:list-item>`)
        .join('');
      bodyNodes.push(`<text:list>${items}</text:list>`);
    } else if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr'))
        .map((tr) => {
          const cells = Array.from(tr.querySelectorAll('th, td'))
            .map((cell) => `<table:table-cell><text:p>${escXml(cell.textContent ?? '')}</text:p></table:table-cell>`)
            .join('');
          return `<table:table-row>${cells}</table:table-row>`;
        })
        .join('');
      bodyNodes.push(`<table:table>${rows}</table:table>`);
    } else {
      bodyNodes.push(`<text:p>${txt}</text:p>`);
    }
  });

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content
  xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
  xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"
  xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"
  office:version="1.2">
  <office:body>
    <office:text>
      ${bodyNodes.join('\n      ')}
    </office:text>
  </office:body>
</office:document-content>`;

  const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`;

  zip.file('content.xml', contentXml);
  zip.file('META-INF/manifest.xml', manifestXml);

  const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.oasis.opendocument.text' });
  triggerDownload(blob, safeFileName(doc.title, 'odt'));
}

function cssColorToHex(color: string | null | undefined): string | undefined {
  if (!color) return undefined;
  const trimmed = color.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.slice(1).toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    return trimmed
      .slice(1)
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase();
  }
  const rgb = trimmed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (rgb) {
    return [rgb[1], rgb[2], rgb[3]]
      .map((n) => Number(n).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }
  return undefined;
}

function parseFontSizeHalfPoints(sizeStr: string | null | undefined): number | undefined {
  if (!sizeStr) return undefined;
  const num = parseFloat(sizeStr);
  if (Number.isNaN(num)) return undefined;
  if (sizeStr.includes('pt')) return Math.round(num * 2);
  // px to pt (~0.75) * 2 = * 1.5
  return Math.round(num * 1.5);
}

interface InlineRunStyle {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  superScript?: boolean;
  subScript?: boolean;
  color?: string;
  highlight?: string;
  font?: string;
  size?: number;
}

function collectInlineRuns(node: Node, style: InlineRunStyle = {}): TextRun[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    if (!text) return [];
    return [
      new TextRun({
        text,
        bold: style.bold,
        italics: style.italics,
        underline: style.underline ? { type: UnderlineType.SINGLE } : undefined,
        strike: style.strike,
        superScript: style.superScript,
        subScript: style.subScript,
        color: style.color,
        font: style.font,
        size: style.size,
      }),
    ];
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (tag === 'br') {
    return [new TextRun({ break: 1 })];
  }

  const nextStyle: InlineRunStyle = { ...style };
  if (tag === 'strong' || tag === 'b') nextStyle.bold = true;
  if (tag === 'em' || tag === 'i') nextStyle.italics = true;
  if (tag === 'u') nextStyle.underline = true;
  if (tag === 's' || tag === 'strike' || tag === 'del') nextStyle.strike = true;
  if (tag === 'sup') nextStyle.superScript = true;
  if (tag === 'sub') nextStyle.subScript = true;

  if (el.style.fontWeight === 'bold' || Number(el.style.fontWeight) >= 600) nextStyle.bold = true;
  if (el.style.fontStyle === 'italic') nextStyle.italics = true;
  if (el.style.textDecoration?.includes('underline')) nextStyle.underline = true;
  if (el.style.textDecoration?.includes('line-through')) nextStyle.strike = true;
  if (el.style.color) {
    const hex = cssColorToHex(el.style.color);
    if (hex) nextStyle.color = hex;
  }
  if (el.style.fontFamily) {
    nextStyle.font = el.style.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
  }
  if (el.style.fontSize) {
    const sz = parseFontSizeHalfPoints(el.style.fontSize);
    if (sz) nextStyle.size = sz;
  }

  const runs: TextRun[] = [];
  el.childNodes.forEach((child) => {
    runs.push(...collectInlineRuns(child, nextStyle));
  });
  return runs;
}

function mapAlignment(align: string | undefined): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  switch (align) {
    case 'center':
      return AlignmentType.CENTER;
    case 'right':
      return AlignmentType.RIGHT;
    case 'justify':
      return AlignmentType.JUSTIFIED;
    case 'left':
      return AlignmentType.LEFT;
    default:
      return undefined;
  }
}

export async function exportToDocx(doc: WordDocument): Promise<void> {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(doc.content, 'text/html');
  const children: Array<Paragraph | Table> = [];

  const processBlock = (el: HTMLElement) => {
    const tag = el.tagName.toLowerCase();
    const align = mapAlignment(el.style.textAlign);

    if (el.hasAttribute('data-page-break') || el.classList.contains('iw-page-break')) {
      children.push(new Paragraph({ pageBreakBefore: true }));
      return;
    }

    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      const headingMap = {
        h1: HeadingLevel.HEADING_1,
        h2: HeadingLevel.HEADING_2,
        h3: HeadingLevel.HEADING_3,
      } as const;
      children.push(
        new Paragraph({
          heading: headingMap[tag],
          alignment: align,
          children: collectInlineRuns(el),
          spacing: { before: 200, after: 120 },
        }),
      );
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.children).filter((c) => c.tagName.toLowerCase() === 'li');
      items.forEach((li, index) => {
        const runs = collectInlineRuns(li);
        if (tag === 'ul') {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              children: runs.length ? runs : [new TextRun('')],
            }),
          );
        } else {
          children.push(
            new Paragraph({
              children: [new TextRun({ text: `${index + 1}. ` }), ...runs],
              indent: { left: convertInchesToTwip(0.35) },
            }),
          );
        }
      });
      return;
    }

    if (tag === 'table') {
      const trEls = Array.from(el.querySelectorAll('tr'));
      if (trEls.length > 0) {
        const rows = trEls.map((tr) => {
          const cellEls = Array.from(tr.querySelectorAll('th, td'));
          return new TableRow({
            children: cellEls.map((cell) => {
              const isHeader = cell.tagName.toLowerCase() === 'th';
              return new TableCell({
                width: { size: Math.floor(100 / Math.max(1, cellEls.length)), type: WidthType.PERCENTAGE },
                shading: isHeader ? { fill: 'F1F5F9' } : undefined,
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                  bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                  left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                  right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                },
                children: [
                  new Paragraph({
                    children: collectInlineRuns(cell, { bold: isHeader }),
                  }),
                ],
              });
            }),
          });
        });
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows,
          }),
        );
      }
      return;
    }

    if (tag === 'blockquote') {
      children.push(
        new Paragraph({
          indent: { left: convertInchesToTwip(0.4) },
          children: collectInlineRuns(el, { italics: true, color: '475569' }),
          spacing: { before: 120, after: 120 },
        }),
      );
      return;
    }

    const runs = collectInlineRuns(el);
    children.push(
      new Paragraph({
        alignment: align,
        children: runs.length ? runs : [new TextRun('')],
        spacing: { after: 140 },
      }),
    );
  };

  Array.from(parsed.body.children).forEach((child) => {
    processBlock(child as HTMLElement);
  });

  if (doc.references.footnotes.length > 0) {
    children.push(new Paragraph({ text: 'Footnotes', heading: HeadingLevel.HEADING_3, spacing: { before: 320 } }));
    doc.references.footnotes.forEach((fn) => {
      children.push(new Paragraph({ children: [new TextRun({ text: `[${fn.number}] ${fn.text}`, size: 20 })] }));
    });
  }

  if (doc.references.endnotes.length > 0) {
    children.push(new Paragraph({ text: 'Endnotes', heading: HeadingLevel.HEADING_3, spacing: { before: 320 } }));
    doc.references.endnotes.forEach((en) => {
      children.push(new Paragraph({ children: [new TextRun({ text: `(${en.number}) ${en.text}`, size: 20 })] }));
    });
  }

  const mmSize = PAGE_DIMENSIONS_MM[doc.pageSettings.pageSize];
  const mmToTwip = (mm: number) => Math.round((mm / 25.4) * 1440);
  const pxToTwip = (px: number) => Math.round((px / 96) * 1440);
  const marginPx = MARGIN_PRESETS_PX[doc.pageSettings.margins];

  const isLandscape = doc.pageSettings.orientation === 'landscape';
  const pageWidth = mmToTwip(isLandscape ? mmSize.height : mmSize.width);
  const pageHeight = mmToTwip(isLandscape ? mmSize.width : mmSize.height);

  const docxFile = new Document({
    title: doc.title,
    creator: 'Idrishis Word',
    sections: [
      {
        properties: {
          page: {
            size: {
              width: pageWidth,
              height: pageHeight,
              orientation: isLandscape ? DocxOrientation.LANDSCAPE : DocxOrientation.PORTRAIT,
            },
            margin: {
              top: pxToTwip(marginPx.top),
              right: pxToTwip(marginPx.right),
              bottom: pxToTwip(marginPx.bottom),
              left: pxToTwip(marginPx.left),
            },
          },
        },
        headers: doc.pageSettings.headerText
          ? {
              default: new Header({
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [new TextRun({ text: doc.pageSettings.headerText, color: '64748B', size: 18 })],
                  }),
                ],
              }),
            }
          : undefined,
        footers:
          doc.pageSettings.footerText || doc.pageSettings.showPageNumbers
            ? {
                default: new Footer({
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        ...(doc.pageSettings.footerText
                          ? [new TextRun({ text: `${doc.pageSettings.footerText}   `, color: '64748B', size: 18 })]
                          : []),
                        ...(doc.pageSettings.showPageNumbers
                          ? [
                              new TextRun({ text: 'Page ', color: '64748B', size: 18 }),
                              new TextRun({ children: [PageNumber.CURRENT], color: '64748B', size: 18 }),
                            ]
                          : []),
                      ],
                    }),
                  ],
                }),
              }
            : undefined,
        children: children.length ? children : [new Paragraph('')],
      },
    ],
  });

  const blob = await Packer.toBlob(docxFile);
  triggerDownload(blob, safeFileName(doc.title, 'docx'));
}

export async function exportToPdf(sheetElement: HTMLElement | null, doc: WordDocument): Promise<void> {
  const mm = PAGE_DIMENSIONS_MM[doc.pageSettings.pageSize];
  const isLandscape = doc.pageSettings.orientation === 'landscape';
  const pdfWidth = isLandscape ? mm.height : mm.width;
  const pdfHeight = isLandscape ? mm.width : mm.height;

  const pdf = new jsPDF({
    orientation: doc.pageSettings.orientation,
    unit: 'mm',
    format: [pdfWidth, pdfHeight],
  });

  if (sheetElement) {
    const canvas = await html2canvas(sheetElement, {
      scale: 2,
      useCORS: true,
      backgroundColor: doc.pageSettings.pageBackground || '#FFFFFF',
    });

    const imgData = canvas.toDataURL('image/png');
    const imgWidthMm = pdfWidth;
    const imgHeightMm = (canvas.height * imgWidthMm) / canvas.width;

    let heightLeft = imgHeightMm;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidthMm, imgHeightMm);
    heightLeft -= pdfHeight;

    while (heightLeft > 2) {
      position = heightLeft - imgHeightMm;
      pdf.addPage([pdfWidth, pdfHeight], doc.pageSettings.orientation);
      pdf.addImage(imgData, 'PNG', 0, position, imgWidthMm, imgHeightMm);
      heightLeft -= pdfHeight;
    }
  } else {
    const plain = doc.plainTextPreview || doc.content.replace(/<[^>]+>/g, ' ');
    pdf.setFontSize(12);
    const lines = pdf.splitTextToSize(plain, pdfWidth - 40);
    pdf.text(lines, 20, 25);
  }

  pdf.save(safeFileName(doc.title, 'pdf'));
}

export function exportDocumentByFormat(
  doc: WordDocument,
  format: 'docx' | 'pdf' | 'txt' | 'html' | 'odt' | 'iwdoc',
  sheetElement?: HTMLElement | null,
): Promise<void> | void {
  switch (format) {
    case 'docx':
      return exportToDocx(doc);
    case 'pdf':
      return exportToPdf(sheetElement ?? null, doc);
    case 'txt':
      return exportToTxt(doc);
    case 'html':
      return exportToHtml(doc);
    case 'odt':
      return exportToOdt(doc);
    case 'iwdoc': {
      const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json;charset=utf-8' });
      triggerDownload(blob, safeFileName(doc.title, 'iwdoc'));
      return;
    }
  }
}
