import { useEffect, useState } from 'react';
import { BookMarked, BookOpen, Upload } from 'lucide-react';
import { BookmarksView } from './components/BookmarksView';
import { FrontMatterModal } from './components/FrontMatterModal';
import { LibraryView } from './components/LibraryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StoryReader } from './components/StoryReader';
import { StudioView } from './components/StudioView';
import { DEFAULT_BOOK_META, DEFAULT_STORIES } from './data/defaultBook';
import { AppTab, BookBackup, BookMeta, ReaderSettings, Story } from './types/book';
import {
  loadBookMeta,
  loadBookmarks,
  loadCompletedIds,
  loadLastReadId,
  loadReaderSettings,
  loadStories,
  saveBookMeta,
  saveBookmarks,
  saveCompletedIds,
  saveLastReadId,
  saveReaderSettings,
  saveStories,
} from './utils/storage';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('library');
  const [meta, setMeta] = useState<BookMeta>(() => loadBookMeta());
  const [stories, setStories] = useState<Story[]>(() => loadStories());
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadCompletedIds());
  const [lastReadId, setLastReadId] = useState<string | null>(() => loadLastReadId());
  const [readerSettings, setReaderSettings] = useState<ReaderSettings>(() =>
    loadReaderSettings()
  );
  const [readingStoryId, setReadingStoryId] = useState<string | null>(null);
  const [showFrontMatter, setShowFrontMatter] = useState(false);

  useEffect(() => {
    saveBookMeta(meta);
    document.title = `${meta.title} — امان‌الله (پژهان)`;
  }, [meta]);

  useEffect(() => {
    saveStories(stories);
  }, [stories]);

  useEffect(() => {
    saveBookmarks(bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    saveCompletedIds(completedIds);
  }, [completedIds]);

  useEffect(() => {
    saveReaderSettings(readerSettings);
    // Sync Tailwind dark mode strictly with night reader theme only when reading
    if (readingStoryId && readerSettings.theme === 'night') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [readerSettings, readingStoryId]);

  const activeStory = readingStoryId
    ? stories.find((s) => s.id === readingStoryId) || null
    : null;

  const handleOpenStory = (storyId: string) => {
    setReadingStoryId(storyId);
    setLastReadId(storyId);
    saveLastReadId(storyId);
  };

  const handleToggleBookmark = (storyId: string) => {
    setBookmarks((prev) =>
      prev.includes(storyId) ? prev.filter((id) => id !== storyId) : [...prev, storyId]
    );
  };

  const handleToggleComplete = (storyId: string) => {
    setCompletedIds((prev) =>
      prev.includes(storyId) ? prev.filter((id) => id !== storyId) : [...prev, storyId]
    );
  };

  const handleReplaceStories = (next: Story[]) => {
    setStories(next);
    setBookmarks([]);
    setCompletedIds([]);
    setLastReadId(null);
    setReadingStoryId(null);
  };

  const handleAppendStories = (next: Story[]) => {
    setStories((prev) => [...prev, ...next]);
  };

  const handleSaveStory = (updated: Story) => {
    setStories((prev) => {
      const exists = prev.some((s) => s.id === updated.id);
      if (exists) {
        return prev.map((s) => (s.id === updated.id ? updated : s));
      }
      return [...prev, { ...updated, order: prev.length + 1 }];
    });
  };

  const handleDeleteStory = (storyId: string) => {
    setStories((prev) =>
      prev
        .filter((s) => s.id !== storyId)
        .sort((a, b) => a.order - b.order)
        .map((s, idx) => ({ ...s, order: idx + 1 }))
    );
    setBookmarks((prev) => prev.filter((id) => id !== storyId));
    setCompletedIds((prev) => prev.filter((id) => id !== storyId));
    if (readingStoryId === storyId) setReadingStoryId(null);
  };

  const handleMoveStory = (storyId: string, direction: 'up' | 'down') => {
    setStories((prev) => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((s) => s.id === storyId);
      if (idx === -1) return prev;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= sorted.length) return prev;
      const temp = sorted[idx];
      sorted[idx] = sorted[swapIdx];
      sorted[swapIdx] = temp;
      return sorted.map((s, i) => ({ ...s, order: i + 1 }));
    });
  };

  const handleImportBackup = (backup: BookBackup) => {
    setMeta(backup.meta);
    setStories(backup.stories);
    setBookmarks(Array.isArray(backup.bookmarks) ? backup.bookmarks : []);
    setCompletedIds(Array.isArray(backup.completedIds) ? backup.completedIds : []);
    setReadingStoryId(null);
  };

  const handleResetDefaults = () => {
    setMeta(DEFAULT_BOOK_META);
    setStories(DEFAULT_STORIES);
    setBookmarks([]);
    setCompletedIds([]);
    setLastReadId(null);
    setReadingStoryId(null);
  };

  // Full-screen Story Reader view
  if (activeStory) {
    return (
      <>
        <StoryReader
          stories={stories}
          story={activeStory}
          isBookmarked={bookmarks.includes(activeStory.id)}
          isCompleted={completedIds.includes(activeStory.id)}
          settings={readerSettings}
          onUpdateSettings={setReaderSettings}
          onBack={() => setReadingStoryId(null)}
          onSelectStory={handleOpenStory}
          onToggleBookmark={handleToggleBookmark}
          onToggleComplete={handleToggleComplete}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#F6F7FB] text-slate-900">
      {/* Top Bar Contract: 3 clean single-row zones */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className="font-display text-2xl text-indigo-950 tracking-normal whitespace-nowrap shrink-0 cursor-pointer"
          >
            قصه‌های خوب
          </button>

          {/* Zone 2: Concise single-line desktop nav links */}
          <nav
            aria-label="منوی اصلی"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {(
              [
                { id: 'library', label: 'کتابخانه' },
                { id: 'bookmarks', label: 'نشان‌شده‌ها' },
                { id: 'studio', label: 'ساخت کتاب' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 border-b-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id
                    ? 'border-indigo-800 text-indigo-950 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-indigo-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single primary action (PWA install button) */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {activeTab === 'library' && (
          <LibraryView
            meta={meta}
            stories={stories}
            bookmarks={bookmarks}
            completedIds={completedIds}
            lastReadId={lastReadId}
            onOpenStory={handleOpenStory}
            onToggleBookmark={handleToggleBookmark}
            onOpenFrontMatter={() => setShowFrontMatter(true)}
          />
        )}

        {activeTab === 'bookmarks' && (
          <BookmarksView
            stories={stories}
            bookmarks={bookmarks}
            completedIds={completedIds}
            onOpenStory={handleOpenStory}
            onToggleBookmark={handleToggleBookmark}
            onGoLibrary={() => setActiveTab('library')}
          />
        )}

        {activeTab === 'studio' && (
          <StudioView
            meta={meta}
            stories={stories}
            bookmarks={bookmarks}
            completedIds={completedIds}
            onUpdateMeta={setMeta}
            onReplaceStories={handleReplaceStories}
            onAppendStories={handleAppendStories}
            onSaveStory={handleSaveStory}
            onDeleteStory={handleDeleteStory}
            onMoveStory={handleMoveStory}
            onImportBackup={handleImportBackup}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-200/80 bg-white/60">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between text-xs text-slate-500">
          <span>{meta.title} — {meta.author}</span>
          <button
            type="button"
            onClick={() => setShowFrontMatter(true)}
            className="hover:text-indigo-800 transition cursor-pointer"
          >
            اهدا و مقدمه نویسنده
          </button>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="ناوبری موبایل"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 pb-safe"
      >
        <div className="grid grid-cols-3 h-16 items-center">
          {(
            [
              { id: 'library', label: 'کتابخانه', icon: BookOpen },
              { id: 'bookmarks', label: 'نشان‌شده‌ها', icon: BookMarked },
              { id: 'studio', label: 'ساخت کتاب', icon: Upload },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  active ? 'text-indigo-800' : 'text-slate-500'
                }`}
              >
                <Icon className="w-[22px] h-[22px]" strokeWidth={active ? 2.3 : 1.8} />
                <span className="text-[11px] font-medium leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {showFrontMatter && (
        <FrontMatterModal onClose={() => setShowFrontMatter(false)} />
      )}

      <OfflineIndicator />
    </div>
  );
}
