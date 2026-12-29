export type StoryCategory =
  | 'دوستی'
  | 'پندآموز'
  | 'خانواده'
  | 'طبیعت'
  | 'چهار فصل'
  | 'خواب‌آور'
  | 'ماجراجویی';

export type ReaderTheme = 'day' | 'sepia' | 'night';

export type AppTab = 'library' | 'bookmarks' | 'studio';

export interface Story {
  id: string;
  order: number;
  title: string;
  subtitle?: string;
  category: StoryCategory;
  ageGroup: string;
  readMinutes: number;
  coverUrl: string;
  moral?: string;
  paragraphs: string[];
  createdAt: string;
}

export interface BookMeta {
  title: string;
  subtitle: string;
  author: string;
  heroImageUrl: string;
}

export interface ReaderSettings {
  theme: ReaderTheme;
  fontSize: number; // px (16..28)
  lineHeight: number; // multiplier (1.7..2.3)
}

export interface BookBackup {
  version: 1;
  meta: BookMeta;
  stories: Story[];
  bookmarks: string[];
  completedIds: string[];
  exportedAt: string;
}

export const STORY_CATEGORIES: StoryCategory[] = [
  'دوستی',
  'پندآموز',
  'خانواده',
  'طبیعت',
  'چهار فصل',
  'خواب‌آور',
  'ماجراجویی',
];
