import { Bookmark, BookOpen, CheckCircle2, ChevronLeft } from 'lucide-react';
import { Story } from '../types/book';
import { toPersianDigits } from '../utils/storage';
import { StoryCover } from './StoryCover';

interface BookmarksViewProps {
  stories: Story[];
  bookmarks: string[];
  completedIds: string[];
  onOpenStory: (storyId: string) => void;
  onToggleBookmark: (storyId: string) => void;
  onGoLibrary: () => void;
}

export function BookmarksView({
  stories,
  bookmarks,
  completedIds,
  onOpenStory,
  onToggleBookmark,
  onGoLibrary,
}: BookmarksViewProps) {
  const bookmarkedStories = stories.filter((s) => bookmarks.includes(s.id));
  const completedStories = stories.filter((s) => completedIds.includes(s.id));
  const progress =
    stories.length > 0 ? Math.round((completedStories.length / stories.length) * 100) : 0;

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Header & Progress Summary */}
      <section className="space-y-5">
        <div>
          <h1 className="font-display text-3xl text-slate-900 dark:text-slate-100">
            نشان‌شده‌ها و پیشرفت مطالعه
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            داستان‌های محبوبتان همیشه اینجاست تا سریع برای کودک بخوانید.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5">
            <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-slate-200 dark:text-slate-800"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="text-indigo-700 dark:text-indigo-400 transition-all duration-500"
                />
              </svg>
              <span className="absolute text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {toPersianDigits(progress)}٪
              </span>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">پیشرفت کتاب</p>
              <p className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {toPersianDigits(completedStories.length)} از {toPersianDigits(stories.length)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Bookmark className="w-5 h-5" fill="currentColor" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">داستان‌های نشان‌شده</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {toPersianDigits(bookmarkedStories.length)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">داستان‌های خوانده‌شده</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {toPersianDigits(completedStories.length)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bookmarked List */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          فهرست نشان‌شده‌ها
        </h2>

        {bookmarkedStories.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-10 text-center space-y-3">
            <Bookmark
              className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600"
              strokeWidth={1.5}
            />
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              هنوز داستانی نشان نشده است
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              در کتابخانه یا هنگام مطالعه، آیکون نشانک را لمس کنید تا قصه‌های مورد علاقه اینجا جمع شوند.
            </p>
            <button
              type="button"
              onClick={onGoLibrary}
              className="mt-2 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-indigo-800 hover:bg-indigo-700 text-white text-sm font-medium transition cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>رفتن به کتابخانه</span>
            </button>
          </div>
        ) : (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {bookmarkedStories.map((story) => (
              <div
                key={story.id}
                className="flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenStory(story.id)}
                  className="flex-1 flex items-center gap-4 text-right min-w-0 cursor-pointer"
                >
                  <StoryCover
                    src={story.coverUrl}
                    alt={story.title}
                    className="w-16 h-16 rounded-2xl shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                      {story.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {story.category}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="tabular-nums">
                        {toPersianDigits(story.readMinutes)} دقیقه
                      </span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{story.ageGroup}</span>
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleBookmark(story.id)}
                  aria-label="حذف از نشان‌شده‌ها"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 cursor-pointer shrink-0"
                >
                  <Bookmark className="w-5 h-5" fill="currentColor" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Completed List */}
      {completedStories.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            داستان‌های خوانده‌شده
          </h2>
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {completedStories.map((story) => (
              <button
                key={story.id}
                type="button"
                onClick={() => onOpenStory(story.id)}
                className="w-full flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-right cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {story.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    داستان {toPersianDigits(story.order)} · {story.category}
                  </p>
                </div>
                <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
