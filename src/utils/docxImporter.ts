import mammoth from 'mammoth';
import { COVER_GALLERY } from '../data/defaultBook';
import { Story, StoryCategory } from '../types/book';
import { estimateReadMinutes } from './storage';

export interface ParsedStoryDraft {
  id: string;
  title: string;
  paragraphs: string[];
  moral?: string;
  readMinutes: number;
}

const CHAPTER_HEADING_REGEX =
  /^(?:داستان|قصه|فصل|باب|بخش|حکایت|افسانه|قسمت)\s*(?:[۰-۹\d]+|اول|دوم|سوم|چهارم|پنجم|ششم|هفتم|هشتم|نهم|دهم|یکم)?(?:\s*[:\-–—\.]|\s*$)/i;

const NUMBERED_HEADING_REGEX = /^(?:[۰-۹\d]+)\s*[\.\-\)]\s+\S+/;

const MORAL_REGEX = /^(?:پیام\s*داستان|نتیجه\s*(?:گیری)?|پند\s*(?:داستان)?|نکته\s*آموزنده)\s*[:\-–—]\s*(.+)$/;

function cleanLine(text: string): string {
  return text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function isLikelyHeading(line: string): boolean {
  if (!line || line.length > 90) return false;
  if (CHAPTER_HEADING_REGEX.test(line)) return true;
  if (NUMBERED_HEADING_REGEX.test(line) && line.length <= 70 && !/[.؟!؛]$/.test(line)) {
    return true;
  }
  return false;
}

function finalizeDrafts(rawBlocks: Array<{ title: string; lines: string[] }>): ParsedStoryDraft[] {
  const results: ParsedStoryDraft[] = [];

  for (let index = 0; index < rawBlocks.length; index++) {
    const block = rawBlocks[index];
    const paragraphs: string[] = [];
    let moral: string | undefined;

    for (const rawLine of block.lines) {
      const line = cleanLine(rawLine);
      if (!line) continue;
      const moralMatch = line.match(MORAL_REGEX);
      if (moralMatch && moralMatch[1]) {
        moral = moralMatch[1].trim();
      } else {
        paragraphs.push(line);
      }
    }

    if (paragraphs.length === 0) continue;

    const bodyText = paragraphs.join(' ');
    results.push({
      id: `draft-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanLine(block.title) || `داستان ${index + 1}`,
      paragraphs,
      ...(moral ? { moral } : {}),
      readMinutes: estimateReadMinutes(bodyText),
    });
  }

  return results;
}

/**
 * Splits plain text into multiple stories using chapter keywords, numbered titles,
 * or manual delimiter markers (---).
 */
export function parseTextIntoStories(text: string, fallbackTitle = 'داستان جدید'): ParsedStoryDraft[] {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // If user separated stories with horizontal dividers like --- or ***
  if (/\n\s*(?:-{3,}|\*{3,}|_{3,})\s*\n/.test(normalized)) {
    const sections = normalized.split(/\n\s*(?:-{3,}|\*{3,}|_{3,})\s*\n/);
    const blocks = sections
      .map((sec, idx) => {
        const lines = sec.split('\n').map(cleanLine).filter(Boolean);
        if (lines.length === 0) return null;
        if (lines.length === 1) {
          return { title: `${fallbackTitle} ${idx + 1}`, lines };
        }
        return { title: lines[0], lines: lines.slice(1) };
      })
      .filter((b): b is { title: string; lines: string[] } => b !== null);
    return finalizeDrafts(blocks);
  }

  const lines = normalized.split('\n');
  const blocks: Array<{ title: string; lines: string[] }> = [];
  let current: { title: string; lines: string[] } | null = null;

  for (const rawLine of lines) {
    const line = cleanLine(rawLine);
    if (!line) continue;

    if (isLikelyHeading(line)) {
      if (current && current.lines.length > 0) {
        blocks.push(current);
      }
      current = { title: line, lines: [] };
    } else {
      if (!current) {
        current = { title: fallbackTitle, lines: [] };
      }
      current.lines.push(line);
    }
  }

  if (current && current.lines.length > 0) {
    blocks.push(current);
  }

  // Fallback: if nothing matched headings, treat the very first short line as title
  if (blocks.length === 1 && blocks[0].title === fallbackTitle && blocks[0].lines.length > 1) {
    const first = blocks[0].lines[0];
    if (first.length <= 75 && !/[.؟!؛]$/.test(first)) {
      blocks[0] = {
        title: first,
        lines: blocks[0].lines.slice(1),
      };
    }
  }

  return finalizeDrafts(blocks);
}

/**
 * Parses a Word (.docx) file completely in the browser using mammoth.
 * Prefers Word Heading styles (H1/H2/H3) to split chapters accurately,
 * and falls back to smart Persian heading detection when styles are not used.
 */
export async function parseDocxFile(file: File): Promise<ParsedStoryDraft[]> {
  const arrayBuffer = await file.arrayBuffer();
  const baseName = file.name.replace(/\.docx$/i, '').trim() || 'داستان جدید';

  // Convert to HTML so we can preserve Heading 1/2/3 boundaries from Word
  const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlResult.value, 'text/html');
  const children = Array.from(doc.body.children);

  const hasHeadings = children.some((el) => /^H[1-3]$/i.test(el.tagName));

  if (hasHeadings) {
    const blocks: Array<{ title: string; lines: string[] }> = [];
    let current: { title: string; lines: string[] } | null = null;

    for (const el of children) {
      const text = cleanLine(el.textContent || '');
      if (!text) continue;

      if (/^H[1-3]$/i.test(el.tagName)) {
        if (current && current.lines.length > 0) {
          blocks.push(current);
        }
        current = { title: text, lines: [] };
      } else if (el.tagName === 'UL' || el.tagName === 'OL') {
        const items = Array.from(el.querySelectorAll('li'))
          .map((li) => cleanLine(li.textContent || ''))
          .filter(Boolean);
        if (!current) current = { title: baseName, lines: [] };
        current.lines.push(...items);
      } else {
        if (!current) current = { title: baseName, lines: [] };
        current.lines.push(text);
      }
    }

    if (current && current.lines.length > 0) {
      blocks.push(current);
    }

    const drafts = finalizeDrafts(blocks);
    if (drafts.length > 0) {
      return drafts;
    }
  }

  // Fallback to raw text smart splitting if the Word file didn't use Heading styles
  const rawResult = await mammoth.extractRawText({ arrayBuffer });
  return parseTextIntoStories(rawResult.value, baseName);
}

export function draftsToStories(
  drafts: ParsedStoryDraft[],
  startOrder: number,
  category: StoryCategory,
  ageGroup: string
): Story[] {
  const storyCovers = COVER_GALLERY.slice(1).map((c) => c.url);
  return drafts.map((draft, i) => ({
    id: `story-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
    order: startOrder + i,
    title: draft.title,
    category,
    ageGroup,
    readMinutes: draft.readMinutes,
    coverUrl: storyCovers[(startOrder + i) % storyCovers.length] || COVER_GALLERY[0].url,
    moral: draft.moral,
    paragraphs: draft.paragraphs,
    createdAt: new Date().toISOString(),
  }));
}
