import { BookMeta, ReaderSettings, Story } from '../types/book';
import { DEFAULT_BOOK_META, DEFAULT_STORIES } from '../data/defaultBook';

const KEYS = {
  META: 'gheseh_book_meta_v3',
  STORIES: 'gheseh_stories_v3',
  BOOKMARKS: 'gheseh_bookmarks_v3',
  COMPLETED: 'gheseh_completed_v3',
  LAST_READ: 'gheseh_last_read_v3',
  READER: 'gheseh_reader_settings_v1',
} as const;

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  theme: 'day',
  fontSize: 19,
  lineHeight: 2.0,
};

function safeParse<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadBookMeta(): BookMeta {
  return safeParse<BookMeta>(KEYS.META, DEFAULT_BOOK_META);
}

export function saveBookMeta(meta: BookMeta): void {
  try {
    localStorage.setItem(KEYS.META, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadStories(): Story[] {
  const loaded = safeParse<Story[] | null>(KEYS.STORIES, null);
  if (Array.isArray(loaded) && loaded.length > 0) {
    return loaded;
  }
  return DEFAULT_STORIES;
}

export function saveStories(stories: Story[]): boolean {
  try {
    localStorage.setItem(KEYS.STORIES, JSON.stringify(stories));
    return true;
  } catch {
    return false;
  }
}

export function loadBookmarks(): string[] {
  return safeParse<string[]>(KEYS.BOOKMARKS, []);
}

export function saveBookmarks(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.BOOKMARKS, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadCompletedIds(): string[] {
  return safeParse<string[]>(KEYS.COMPLETED, []);
}

export function saveCompletedIds(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.COMPLETED, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadLastReadId(): string | null {
  try {
    return localStorage.getItem(KEYS.LAST_READ);
  } catch {
    return null;
  }
}

export function saveLastReadId(id: string): void {
  try {
    localStorage.setItem(KEYS.LAST_READ, id);
  } catch {
    // ignore
  }
}

export function loadReaderSettings(): ReaderSettings {
  return {
    ...DEFAULT_READER_SETTINGS,
    ...safeParse<Partial<ReaderSettings>>(KEYS.READER, {}),
  };
}

export function saveReaderSettings(settings: ReaderSettings): void {
  try {
    localStorage.setItem(KEYS.READER, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 120));
}

export function toPersianDigits(value: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)]);
}
