import mammoth from 'mammoth';
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
} from 'docx';
import type { DocDirection, DocStats, ImportResult } from '../types/document';
import { sanitizeHtml } from './sanitizeHtml';

const PERSIAN_FONT = 'Vazirmatn';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function simpleMarkdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const htmlParts: string[] = [];
  let inList: 'ul' | 'ol' | null = null;

  const formatInline = (str: string): string => {
    let out = escapeHtml(str);
    out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\*(.+?)\*/g, '<em>$1</em>');
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
    out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
    return out;
  };

  const closeList = () => {
    if (inList) {
      htmlParts.push(`</${inList}>`);
      inList = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }
    if (line.startsWith('### ')) {
      closeList();
      htmlParts.push(`<h3>${formatInline(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      closeList();
      htmlParts.push(`<h2>${formatInline(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      closeList();
      htmlParts.push(`<h1>${formatInline(line.slice(2))}</h1>`);
    } else if (line.startsWith('> ')) {
      closeList();
      htmlParts.push(`<blockquote>${formatInline(line.slice(2))}</blockquote>`);
    } else if (/^[-*]\s+/.test(line)) {
      if (inList !== 'ul') {
        closeList();
        htmlParts.push('<ul>');
        inList = 'ul';
      }
      htmlParts.push(`<li>${formatInline(line.replace(/^[-*]\s+/, ''))}</li>`);
    } else if (/^\d+\.\s+/.test(line)) {
      if (inList !== 'ol') {
        closeList();
        htmlParts.push('<ol>');
        inList = 'ol';
      }
      htmlParts.push(`<li>${formatInline(line.replace(/^\d+\.\s+/, ''))}</li>`);
    } else if (line === '---' || line === '***') {
      closeList();
      htmlParts.push('<hr />');
    } else {
      closeList();
      htmlParts.push(`<p>${formatInline(line)}</p>`);
    }
  }
  closeList();
  return htmlParts.join('\n');
}

export async function importFileToHtml(file: File): Promise<ImportResult> {
  const fileName = file.name;
  const lower = fileName.toLowerCase();
  const baseTitle = fileName.replace(/\.[^.]+$/, '').trim() || 'سند بدون عنوان';

  if (lower.endsWith('.doc') && !lower.endsWith('.docx')) {
    throw new Error(
      'فایل‌های قدیمی با پسوند .doc ساختار دودویی دارند و مستقیم در مرورگر باز نمی‌شوند. لطفاً فایل را در Microsoft Word یا LibreOffice باز کرده و با فرمت .docx ذخیره کنید و دوباره بارگذاری نمایید.'
    );
  }

  if (lower.endsWith('.docx')) {
    const buffer = await file.arrayBuffer();
    const result = await mammoth.convertToHtml(
      { arrayBuffer: buffer },
      {
        styleMap: [
          "p[style-name='Title'] => h1:fresh",
          "p[style-name='Subtitle'] => h2:fresh",
          "p[style-name='Quote'] => blockquote:fresh",
          "p[style-name='Intense Quote'] => blockquote:fresh",
        ],
      }
    );
    const cleaned = sanitizeHtml(result.value);
    const warnings = result.messages
      .filter((m) => m.type === 'warning')
      .map((m) => m.message)
      .slice(0, 3);

    return {
      title: baseTitle,
      html: cleaned || '<p></p>',
      sourceFileName: fileName,
      warnings,
    };
  }

  if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    const text = await file.text();
    return {
      title: baseTitle,
      html: sanitizeHtml(text) || '<p></p>',
      sourceFileName: fileName,
      warnings: [],
    };
  }

  if (lower.endsWith('.md') || lower.endsWith('.markdown')) {
    const text = await file.text();
    return {
      title: baseTitle,
      html: sanitizeHtml(simpleMarkdownToHtml(text)) || '<p></p>',
      sourceFileName: fileName,
      warnings: [],
    };
  }

  if (lower.endsWith('.txt')) {
    const text = await file.text();
    const paragraphs = text
      .replace(/\r\n/g, '\n')
      .split(/\n{2,}/)
      .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`)
      .join('');
    return {
      title: baseTitle,
      html: paragraphs || '<p></p>',
      sourceFileName: fileName,
      warnings: [],
    };
  }

  throw new Error(
    'این فرمت فایل پشتیبانی نمی‌شود. لطفاً فایل ورد (.docx)، متن ساده (.txt)، مارک‌داون (.md) یا HTML انتخاب کنید.'
  );
}

interface InlineFormat {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  superScript?: boolean;
  subScript?: boolean;
}

type ParagraphChildItem = TextRun | ExternalHyperlink;

function collectInlineRuns(node: Node, fmt: InlineFormat, isRtl: boolean): ParagraphChildItem[] {
  const runs: ParagraphChildItem[] = [];

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent || '';
    if (text.length > 0) {
      runs.push(
        new TextRun({
          text,
          bold: fmt.bold,
          italics: fmt.italics,
          underline: fmt.underline ? { type: UnderlineType.SINGLE } : undefined,
          strike: fmt.strike,
          superScript: fmt.superScript,
          subScript: fmt.subScript,
          rightToLeft: isRtl,
          font: {
            ascii: PERSIAN_FONT,
            hAnsi: PERSIAN_FONT,
            cs: PERSIAN_FONT,
          },
        })
      );
    }
    return runs;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return runs;
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toUpperCase();

  if (tag === 'BR') {
    runs.push(new TextRun({ break: 1 }));
    return runs;
  }

  if (tag === 'A' && el.hasAttribute('href')) {
    const href = el.getAttribute('href') || '';
    const linkChildren = Array.from(el.childNodes).flatMap((child) =>
      collectInlineRuns(child, { ...fmt, underline: true }, isRtl)
    );
    const linkTextRuns = linkChildren.filter((item): item is TextRun => item instanceof TextRun);
    if (linkTextRuns.length > 0) {
      runs.push(
        new ExternalHyperlink({
          link: href,
          children: linkTextRuns,
        })
      );
    }
    return runs;
  }

  const nextFmt: InlineFormat = { ...fmt };
  if (tag === 'STRONG' || tag === 'B') nextFmt.bold = true;
  if (tag === 'EM' || tag === 'I') nextFmt.italics = true;
  if (tag === 'U') nextFmt.underline = true;
  if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') nextFmt.strike = true;
  if (tag === 'SUP') nextFmt.superScript = true;
  if (tag === 'SUB') nextFmt.subScript = true;

  for (const child of Array.from(el.childNodes)) {
    runs.push(...collectInlineRuns(child, nextFmt, isRtl));
  }

  return runs;
}

function getAlignment(el: HTMLElement, isRtl: boolean) {
  const styleAlign = el.style?.textAlign?.toLowerCase();
  const attrAlign = el.getAttribute('align')?.toLowerCase();
  const align = styleAlign || attrAlign;

  if (align === 'center') return AlignmentType.CENTER;
  if (align === 'justify') return AlignmentType.JUSTIFIED;
  if (align === 'left') return AlignmentType.LEFT;
  if (align === 'right') return AlignmentType.RIGHT;
  return isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
}

function elementToDocxTable(tableEl: HTMLElement, isRtl: boolean): Table {
  const rowEls = Array.from(tableEl.querySelectorAll('tr'));
  const borderSpec = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: 'D4D4D8',
  };

  const rows = rowEls.map((tr) => {
    const cellEls = Array.from(tr.children).filter(
      (c) => c.tagName === 'TD' || c.tagName === 'TH'
    ) as HTMLElement[];

    const cells = cellEls.map((cell) => {
      const isHeader = cell.tagName === 'TH';
      const runs = collectInlineRuns(cell, isHeader ? { bold: true } : {}, isRtl);
      return new TableCell({
        shading: isHeader ? { fill: 'F4F5F7' } : undefined,
        margins: {
          top: 90,
          bottom: 90,
          left: 120,
          right: 120,
        },
        borders: {
          top: borderSpec,
          bottom: borderSpec,
          left: borderSpec,
          right: borderSpec,
        },
        children: [
          new Paragraph({
            bidirectional: isRtl,
            alignment: getAlignment(cell, isRtl),
            children: runs.length > 0 ? runs : [new TextRun({ text: '' })],
          }),
        ],
      });
    });

    return new TableRow({
      children:
        cells.length > 0
          ? cells
          : [new TableCell({ children: [new Paragraph({ text: '' })] })],
    });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    visuallyRightToLeft: isRtl,
    rows:
      rows.length > 0
        ? rows
        : [
            new TableRow({
              children: [new TableCell({ children: [new Paragraph({ text: '' })] })],
            }),
          ],
  });
}

export async function htmlToDocxBlob(
  html: string,
  title: string,
  direction: DocDirection
): Promise<Blob> {
  const isRtl = direction === 'rtl';
  const parser = new DOMParser();
  const parsed = parser.parseFromString(sanitizeHtml(html), 'text/html');
  const blocks: (Paragraph | Table)[] = [];

  const processBlock = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent || '').trim();
      if (text) {
        blocks.push(
          new Paragraph({
            bidirectional: isRtl,
            alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
            spacing: { after: 140 },
            children: [
              new TextRun({
                text,
                rightToLeft: isRtl,
                font: { ascii: PERSIAN_FONT, hAnsi: PERSIAN_FONT, cs: PERSIAN_FONT },
              }),
            ],
          })
        );
      }
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (tag === 'TABLE') {
      blocks.push(elementToDocxTable(el, isRtl));
      blocks.push(new Paragraph({ text: '', spacing: { after: 120 } }));
      return;
    }

    if (tag === 'UL' || tag === 'OL') {
      const items = Array.from(el.children).filter((c) => c.tagName === 'LI') as HTMLElement[];
      items.forEach((li, index) => {
        const prefix = tag === 'OL' ? `${index + 1}. ` : '• ';
        const runs = collectInlineRuns(li, {}, isRtl);
        blocks.push(
          new Paragraph({
            bidirectional: isRtl,
            alignment: getAlignment(li, isRtl),
            indent: isRtl ? { right: 360 } : { left: 360 },
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: prefix,
                bold: true,
                rightToLeft: isRtl,
                font: { ascii: PERSIAN_FONT, hAnsi: PERSIAN_FONT, cs: PERSIAN_FONT },
              }),
              ...runs,
            ],
          })
        );
      });
      return;
    }

    if (tag === 'H1' || tag === 'H2' || tag === 'H3' || tag === 'H4') {
      const levelMap = {
        H1: HeadingLevel.HEADING_1,
        H2: HeadingLevel.HEADING_2,
        H3: HeadingLevel.HEADING_3,
        H4: HeadingLevel.HEADING_4,
      };
      const runs = collectInlineRuns(el, { bold: true }, isRtl);
      blocks.push(
        new Paragraph({
          heading: levelMap[tag],
          bidirectional: isRtl,
          alignment: getAlignment(el, isRtl),
          spacing: { before: tag === 'H1' ? 240 : 180, after: 100 },
          children: runs,
        })
      );
      return;
    }

    if (tag === 'BLOCKQUOTE') {
      const runs = collectInlineRuns(el, { italics: true }, isRtl);
      blocks.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: getAlignment(el, isRtl),
          indent: isRtl ? { right: 360, left: 200 } : { left: 360, right: 200 },
          shading: { fill: 'F4F5F7' },
          spacing: { before: 120, after: 140 },
          children: runs,
        })
      );
      return;
    }

    if (tag === 'HR') {
      blocks.push(
        new Paragraph({
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 6, color: 'E4E4E7' },
          },
          spacing: { before: 140, after: 140 },
          children: [new TextRun({ text: '' })],
        })
      );
      return;
    }

    if (tag === 'P' || tag === 'DIV' || tag === 'PRE') {
      // Check if container holds nested block elements
      const hasBlockChild = Array.from(el.children).some((c) =>
        ['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'UL', 'OL', 'TABLE', 'BLOCKQUOTE'].includes(
          c.tagName.toUpperCase()
        )
      );
      if (hasBlockChild) {
        Array.from(el.childNodes).forEach(processBlock);
        return;
      }

      const runs = collectInlineRuns(el, {}, isRtl);
      blocks.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: getAlignment(el, isRtl),
          spacing: { after: 120 },
          children: runs.length > 0 ? runs : [new TextRun({ text: '' })],
        })
      );
      return;
    }

    // Fallback for stray inline nodes
    const runs = collectInlineRuns(el, {}, isRtl);
    if (runs.length > 0) {
      blocks.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          spacing: { after: 120 },
          children: runs,
        })
      );
    }
  };

  Array.from(parsed.body.childNodes).forEach(processBlock);

  if (blocks.length === 0) {
    blocks.push(
      new Paragraph({
        bidirectional: isRtl,
        children: [new TextRun({ text: '' })],
      })
    );
  }

  const docx = new Document({
    title: title || 'سند بدون عنوان',
    styles: {
      default: {
        document: {
          run: {
            font: {
              ascii: PERSIAN_FONT,
              hAnsi: PERSIAN_FONT,
              cs: PERSIAN_FONT,
            },
            size: 24, // 12pt
          },
          paragraph: {
            spacing: { line: 340 },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1134, // ~2cm
              bottom: 1134,
              left: 1134,
              right: 1134,
            },
          },
        },
        children: blocks,
      },
    ],
  });

  return Packer.toBlob(docx);
}

export function htmlToPlainText(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const lines: string[] = [];

  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      lines.push(node.textContent || '');
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (tag === 'BR') {
      lines.push('\n');
      return;
    }
    if (tag === 'TR') {
      const cells = Array.from(el.children).map((c) => (c.textContent || '').trim());
      lines.push(cells.join('\t') + '\n');
      return;
    }
    if (tag === 'LI') {
      lines.push('• ');
      Array.from(el.childNodes).forEach(walk);
      lines.push('\n');
      return;
    }

    Array.from(el.childNodes).forEach(walk);

    if (['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'UL', 'OL', 'TABLE'].includes(tag)) {
      lines.push('\n');
    }
  };

  Array.from(doc.body.childNodes).forEach(walk);
  return lines
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function htmlToMarkdown(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const convertInline = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent || '';
    if (node.nodeType !== Node.ELEMENT_NODE) return '';

    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();
    const inner = Array.from(el.childNodes).map(convertInline).join('');

    if (tag === 'STRONG' || tag === 'B') return inner ? `**${inner}**` : '';
    if (tag === 'EM' || tag === 'I') return inner ? `*${inner}*` : '';
    if (tag === 'CODE') return inner ? `\`${inner}\`` : '';
    if (tag === 'BR') return '\n';
    if (tag === 'A' && el.hasAttribute('href')) {
      return `[${inner}](${el.getAttribute('href')})`;
    }
    return inner;
  };

  const parts: string[] = [];
  Array.from(doc.body.childNodes).forEach((node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) {
      const text = (node.textContent || '').trim();
      if (text) parts.push(text);
      return;
    }
    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (tag === 'H1') parts.push(`# ${convertInline(el).trim()}`);
    else if (tag === 'H2') parts.push(`## ${convertInline(el).trim()}`);
    else if (tag === 'H3') parts.push(`### ${convertInline(el).trim()}`);
    else if (tag === 'BLOCKQUOTE') parts.push(`> ${convertInline(el).trim()}`);
    else if (tag === 'HR') parts.push('---');
    else if (tag === 'UL') {
      const items = Array.from(el.querySelectorAll(':scope > li')).map(
        (li) => `- ${convertInline(li).trim()}`
      );
      parts.push(items.join('\n'));
    } else if (tag === 'OL') {
      const items = Array.from(el.querySelectorAll(':scope > li')).map(
        (li, idx) => `${idx + 1}. ${convertInline(li).trim()}`
      );
      parts.push(items.join('\n'));
    } else if (tag === 'TABLE') {
      const rows = Array.from(el.querySelectorAll('tr')).map((tr) =>
        Array.from(tr.children).map((c) => convertInline(c).trim().replace(/\|/g, '\\|'))
      );
      if (rows.length > 0) {
        parts.push(`| ${rows[0].join(' | ')} |`);
        parts.push(`| ${rows[0].map(() => '---').join(' | ')} |`);
        rows.slice(1).forEach((r) => parts.push(`| ${r.join(' | ')} |`));
      }
    } else {
      const content = convertInline(el).trim();
      if (content) parts.push(content);
    }
  });

  return parts.join('\n\n').trim();
}

export function computeDocStats(html: string): DocStats {
  const text = htmlToPlainText(html);
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s+/g, '').length;
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const paragraphs = text ? text.split(/\n+/).filter((p) => p.trim().length > 0).length : 0;
  const readingMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));

  return { words, chars, charsNoSpaces, paragraphs, readingMinutes };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  downloadBlob(blob, filename);
}
