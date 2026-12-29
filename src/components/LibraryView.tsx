import { useMemo, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  Feather,
  LayoutGrid,
  List,
  Search,
  X,
} from 'lucide-react';
import { BOOK_CLOSING } from '../data/defaultBook';
import { BookMeta, STORY_CATEGORIES, Story, StoryCategory } from '../types/book';
import { toPersianDigits } from '../utils/storage';
import { StoryCover } from './StoryCover';

interface LibraryViewProps {
  meta: BookMeta;
  stories: Story[];
  bookmarks: string[];
  completedIds: string[];
  lastReadId: string | null;
  onOpenStory: (storyId: string) => void;
  onToggleBookmark: (storyId: string) => void;
  onOpenFrontMatter: () => void;
}

export function LibraryView({
  meta,
  stories,
  bookmarks,
  completedIds,
  lastReadId,
  onOpenStory,
  onToggleBookmark,
  onOpenFrontMatter,
}: LibraryViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'همه' | StoryCategory>('همه');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const featuredStory = useMemo(() => {
    if (lastReadId) {
      const found = stories.find((s) => s.id === lastReadId);
      if (found) return found;
    }
    return stories[0] || null;
  }, [stories, lastReadId]);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...stories]
      .sort((a, b) => a.order - b.order)
      .filter((story) => {
        if (selectedCategory !== 'همه' && story.category !== selectedCategory) {
          return false;
        }
        if (!q) return true;
        return (
          story.title.toLowerCase().includes(q) ||
          (story.subtitle && story.subtitle.toLowerCase().includes(q)) ||
          story.category.toLowerCase().includes(q) ||
          story.paragraphs.some((p) => p.toLowerCase().includes(q))
        );
      });
  }, [stories, selectedCategory, searchQuery]);

  const completedCount = completedIds.filter((id) => stories.some((s) => s.id === id)).length;
  const progressPercent =
    stories.length > 0 ? Math.round((completedCount / stories.length) * 100) : 0;

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Hero Book Showcase */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-900 min-h-[260px] sm:min-h-[300px] lg:min-h-[340px] flex items-end shadow-sm">
        <StoryCover
          src={meta.heroImageUrl}
          alt={meta.title}
          className="absolute inset-0 w-full h-full"
          bleed
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20"
        />

        <div className="relative z-10 w-full p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs sm:text-sm text-amber-200/95 font-medium">
              {meta.author}
              <span aria-hidden="true" className="mx-2 opacity-60">·</span>
              <span className="tabular-nums">{toPersianDigits(stories.length)} داستان</span>
              {completedCount > 0 && (
                <>
                  <span aria-hidden="true" className="mx-2 opacity-60">·</span>
                  <span className="tabular-nums">
                    {toPersianDigits(progressPercent)}٪ خوانده‌شده
                  </span>
                </>
              )}
            </p>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl text-white leading-tight tracking-normal">
              {meta.title}
            </h1>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
              {meta.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {featuredStory && (
              <button
                type="button"
                onClick={() => onOpenStory(featuredStory.id)}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 text-sm font-bold transition shadow-md cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>{lastReadId ? 'ادامه مطالعه' : 'شروع اولین داستان'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenFrontMatter}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-medium border border-white/25 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Feather className="w-4 h-4 shrink-0" />
              <span>اهدا و مقدمه</span>
            </button>
          </div>
        </div>
      </section>

      {/* Search, View Switcher & Category Filter Controls */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full md:max-w-md">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو در نام یا متن ۲۷ قصه..."
                className="w-full min-h-[44px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 pr-10 pl-10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/30 focus:border-indigo-700 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="پاک کردن جستجو"
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 absolute left-2 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="حالت نمایش"
              className="inline-flex items-center p-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0"
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="نمای کارتی"
                aria-pressed={viewMode === 'grid'}
                className={`min-w-[38px] min-h-[36px] flex items-center justify-center rounded-xl transition cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-indigo-800 text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="نمای فهرستی"
                aria-pressed={viewMode === 'list'}
                className={`min-w-[38px] min-h-[36px] flex items-center justify-center rounded-xl transition cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-indigo-800 text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="دسته‌بندی داستان‌ها"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 md:mx-0 md:px-0"
          >
            {(['همه', ...STORY_CATEGORIES] as const).map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[40px] px-4 py-1.5 rounded-xl text-sm font-medium transition whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-indigo-800 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-300'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Stories Grid */}
      <section aria-label="فهرست داستان‌ها">
        {filteredStories.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
            <BookOpen className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" strokeWidth={1.5} />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              داستانی با این جستجو پیدا نشد
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              عبارت جستجو را تغییر دهید یا فیلتر دسته‌بندی را روی «همه» بگذارید.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('همه');
              }}
              className="mt-2 inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              نمایش همه داستان‌ها
            </button>
          </div>
        ) : viewMode === 'list' ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {filteredStories.map((story) => {
              const isBookmarked = bookmarks.includes(story.id);
              const isCompleted = completedIds.includes(story.id);
              return (
                <div
                  key={story.id}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onOpenStory(story.id)}
                    className="flex-1 flex items-center gap-3.5 text-right min-w-0 cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {toPersianDigits(story.order)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                        {story.title}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {story.category}
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span className="tabular-nums">
                          {toPersianDigits(story.readMinutes)} دقیقه مطالعه
                        </span>
                        {isCompleted && (
                          <>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                              خوانده‌شده
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(story.id)}
                    aria-label={isBookmarked ? 'حذف از نشان‌شده‌ها' : 'افزودن به نشان‌شده‌ها'}
                    aria-pressed={isBookmarked}
                    className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl transition cursor-pointer shrink-0 ${
                      isBookmarked
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                  >
                    <Bookmark
                      className="w-4 h-4"
                      fill={isBookmarked ? 'currentColor' : 'none'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenStory(story.id)}
                    aria-label={`خواندن ${story.title}`}
                    className="min-w-[32px] min-h-[40px] flex items-center justify-center text-slate-400 cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStories.map((story) => {
              const isBookmarked = bookmarks.includes(story.id);
              const isCompleted = completedIds.includes(story.id);

              return (
                <article
                  key={story.id}
                  className="group flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs hover:shadow-md transition-shadow duration-200"
                >
                  <button
                    type="button"
                    onClick={() => onOpenStory(story.id)}
                    className="relative aspect-[4/3] w-full text-right cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600"
                  >
                    <StoryCover
                      src={story.coverUrl}
                      alt={story.title}
                      className="w-full h-full"
                      imgClassName="group-hover:scale-[1.13]"
                    />
                  </button>

                  <div className="flex-1 flex flex-col p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1.5 min-w-0 truncate">
                        <span className="tabular-nums">داستان {toPersianDigits(story.order)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{story.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {toPersianDigits(story.readMinutes)} دقیقه
                        </span>
                      </div>
                      {isCompleted && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          <span>خوانده‌شده</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenStory(story.id)}
                      className="mt-2.5 text-right cursor-pointer focus-visible:outline-none"
                    >
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-800 dark:group-hover:text-indigo-300 transition-colors leading-snug">
                        {story.title}
                      </h2>
                    </button>

                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2 flex-1">
                      {story.subtitle || story.paragraphs[0]}
                    </p>

                    <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenStory(story.id)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-semibold text-indigo-800 dark:text-indigo-300 hover:text-indigo-600 transition cursor-pointer whitespace-nowrap"
                      >
                        <BookOpen className="w-4 h-4 shrink-0" />
                        <span>خواندن داستان</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleBookmark(story.id)}
                        aria-label={isBookmarked ? 'حذف از نشان‌شده‌ها' : 'افزودن به نشان‌شده‌ها'}
                        aria-pressed={isBookmarked}
                        className={`min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl transition cursor-pointer ${
                          isBookmarked
                            ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Bookmark
                          className="w-5 h-5"
                          fill={isBookmarked ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="pt-4 pb-2 text-center text-sm text-slate-500 dark:text-slate-400">
        <p className="font-medium text-slate-700 dark:text-slate-300">{BOOK_CLOSING.phrase}</p>
        <p className="text-xs mt-1">{BOOK_CLOSING.author}</p>
      </div>
    </div>
  );
}
