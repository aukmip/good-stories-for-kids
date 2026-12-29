import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  List,
  Minus,
  Moon,
  Plus,
  Square,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { ReaderSettings, ReaderTheme, Story } from '../types/book';
import { toPersianDigits } from '../utils/storage';
import { StoryCover } from './StoryCover';

interface StoryReaderProps {
  stories: Story[];
  story: Story;
  isBookmarked: boolean;
  isCompleted: boolean;
  settings: ReaderSettings;
  onUpdateSettings: (next: ReaderSettings) => void;
  onBack: () => void;
  onSelectStory: (storyId: string) => void;
  onToggleBookmark: (storyId: string) => void;
  onToggleComplete: (storyId: string) => void;
}

const THEME_STYLES: Record<
  ReaderTheme,
  {
    page: string;
    bar: string;
    text: string;
    muted: string;
    surface: string;
    border: string;
    moralBox: string;
    activeParagraph: string;
  }
> = {
  day: {
    page: 'bg-[#FAFBFD] text-slate-900',
    bar: 'bg-[#FAFBFD]/90 border-slate-200/80 text-slate-800',
    text: 'text-slate-800',
    muted: 'text-slate-500',
    surface: 'bg-white',
    border: 'border-slate-200',
    moralBox: 'bg-indigo-50/80 border-indigo-200/80 text-indigo-950',
    activeParagraph: 'bg-amber-100/75 rounded-2xl px-4 py-2 -mx-4',
  },
  sepia: {
    page: 'bg-[#F5EEDB] text-[#3B2F23]',
    bar: 'bg-[#F5EEDB]/92 border-[#E3D7BC] text-[#3B2F23]',
    text: 'text-[#3F3122]',
    muted: 'text-[#76624B]',
    surface: 'bg-[#FBF6EA]',
    border: 'border-[#E0D2B5]',
    moralBox: 'bg-[#EDE3CB] border-[#DAC9A3] text-[#3B2F23]',
    activeParagraph: 'bg-[#E9DCBA]/90 rounded-2xl px-4 py-2 -mx-4',
  },
  night: {
    page: 'bg-[#0F172A] text-slate-100',
    bar: 'bg-[#0F172A]/92 border-slate-800 text-slate-100',
    text: 'text-slate-200',
    muted: 'text-slate-400',
    surface: 'bg-slate-900',
    border: 'border-slate-800',
    moralBox: 'bg-indigo-950/60 border-indigo-800/70 text-indigo-100',
    activeParagraph: 'bg-indigo-900/55 rounded-2xl px-4 py-2 -mx-4',
  },
};

export function StoryReader({
  stories,
  story,
  isBookmarked,
  isCompleted,
  settings,
  onUpdateSettings,
  onBack,
  onSelectStory,
  onToggleBookmark,
  onToggleComplete,
}: StoryReaderProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showToc, setShowToc] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeParagraphIndex, setActiveParagraphIndex] = useState<number | null>(null);
  const [speechNote, setSpeechNote] = useState<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechQueueRef = useRef(0);

  const sortedStories = useMemo(
    () => [...stories].sort((a, b) => a.order - b.order),
    [stories]
  );
  const currentIndex = sortedStories.findIndex((s) => s.id === story.id);
  const prevStory = currentIndex > 0 ? sortedStories[currentIndex - 1] : null;
  const nextStory =
    currentIndex >= 0 && currentIndex < sortedStories.length - 1
      ? sortedStories[currentIndex + 1]
      : null;

  const theme = THEME_STYLES[settings.theme];

  const stopSpeech = () => {
    speechQueueRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setActiveParagraphIndex(null);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setScrollProgress(0);
    stopSpeech();
    setSpeechNote(null);
  }, [story.id]);

  useEffect(() => {
    const handleScroll = () => {
      const total =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (total <= 0) {
        setScrollProgress(100);
        return;
      }
      const next = Math.min(100, Math.max(0, Math.round((window.scrollY / total) * 100)));
      setScrollProgress(next);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      stopSpeech();
    };
  }, []);

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopSpeech();
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechNote('مرورگر شما از خوانش صوتی پشتیبانی نمی‌کند.');
      return;
    }

    setSpeechNote(null);
    const voices = window.speechSynthesis.getVoices();
    const persianVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('fa')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('ar'));

    if (!persianVoice && voices.length > 0) {
      setSpeechNote(
        'صدای فارسی روی این دستگاه نصب نیست؛ مرورگر با صدای پیش‌فرض می‌خواند.'
      );
    }

    const sessionId = speechQueueRef.current + 1;
    speechQueueRef.current = sessionId;
    setIsSpeaking(true);

    const speakParagraph = (idx: number) => {
      if (speechQueueRef.current !== sessionId) return;
      if (idx >= story.paragraphs.length) {
        setIsSpeaking(false);
        setActiveParagraphIndex(null);
        return;
      }
      setActiveParagraphIndex(idx);
      const utterance = new SpeechSynthesisUtterance(story.paragraphs[idx]);
      utterance.lang = persianVoice?.lang || 'fa-IR';
      if (persianVoice) utterance.voice = persianVoice;
      utterance.rate = 0.88;
      utterance.pitch = 1.02;
      utterance.onend = () => speakParagraph(idx + 1);
      utterance.onerror = () => {
        if (speechQueueRef.current === sessionId) {
          setIsSpeaking(false);
          setActiveParagraphIndex(null);
        }
      };
      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    };

    window.speechSynthesis.cancel();
    speakParagraph(0);
  };

  const adjustFontSize = (delta: number) => {
    const nextSize = Math.min(28, Math.max(16, settings.fontSize + delta));
    onUpdateSettings({ ...settings, fontSize: nextSize });
  };

  return (
    <div className={`min-h-dvh transition-colors duration-200 ${theme.page}`}>
      {/* Sticky Top Reader Bar */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md ${theme.bar}`}>
        <div className="max-w-3xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onBack();
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-sm font-medium transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowRight className="w-5 h-5" />
            <span className="hidden sm:inline">کتابخانه</span>
          </button>

          <p className="text-sm font-semibold truncate text-center flex-1 px-2">
            {story.title}
          </p>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleBookmark(story.id)}
              aria-label={isBookmarked ? 'حذف نشانک' : 'نشان کردن داستان'}
              aria-pressed={isBookmarked}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl transition cursor-pointer ${
                isBookmarked
                  ? 'text-amber-500'
                  : 'hover:bg-black/5 dark:hover:bg-white/10 opacity-75'
              }`}
            >
              <Bookmark
                className="w-5 h-5"
                fill={isBookmarked ? 'currentColor' : 'none'}
              />
            </button>
            <button
              type="button"
              onClick={() => setShowToc(true)}
              aria-label="فهرست داستان‌ها"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              <List className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Reading Progress Bar */}
        <div className="w-full h-0.5 bg-black/5 dark:bg-white/10">
          <div
            className="h-full bg-amber-500 transition-all duration-150"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      </header>

      {/* Main Story Reading Column */}
      <article className="max-w-2xl mx-auto px-5 sm:px-8 pt-6 pb-28">
        {/* Reading Controls Toolbar */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-2.5 mb-8 ${theme.surface} ${theme.border}`}
        >
          {/* Theme Switcher */}
          <div className="flex items-center gap-1" role="group" aria-label="رنگ صفحه">
            {(
              [
                { id: 'day', label: 'روز', icon: Sun },
                { id: 'sepia', label: 'کاغذی', icon: BookIconLabel },
                { id: 'night', label: 'شب', icon: Moon },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = settings.theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, theme: id })}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-indigo-800 text-white'
                      : 'hover:bg-black/5 dark:hover:bg-white/10 opacity-80'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {/* Font Size Controls */}
            <div className="flex items-center gap-1 border-l pl-2 border-current/15">
              <button
                type="button"
                onClick={() => adjustFontSize(-2)}
                aria-label="کوچک کردن متن"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-xs font-medium tabular-nums min-w-[2.2rem] text-center">
                {toPersianDigits(settings.fontSize)}
              </span>
              <button
                type="button"
                onClick={() => adjustFontSize(2)}
                aria-label="بزرگ کردن متن"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Audio Narration Button */}
            <button
              type="button"
              onClick={handleToggleSpeech}
              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                isSpeaking
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900'
              }`}
            >
              {isSpeaking ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>توقف</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
                  <span>خوانش صوتی</span>
                </>
              )}
            </button>
          </div>
        </div>

        {speechNote && (
          <p className={`text-xs mb-6 -mt-4 px-2 ${theme.muted}`}>{speechNote}</p>
        )}

        {/* Story Title & Metadata */}
        <div className="text-center space-y-3 mb-7">
          <p className={`text-xs sm:text-sm ${theme.muted}`}>
            <span className="tabular-nums">داستان {toPersianDigits(story.order)}</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <span>{story.category}</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <span>{story.ageGroup}</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <span className="tabular-nums">
              {toPersianDigits(story.readMinutes)} دقیقه مطالعه
            </span>
          </p>

          <h1 className="font-display text-3xl sm:text-4xl leading-snug">
            {story.title}
          </h1>

          {story.subtitle && (
            <p className={`text-sm sm:text-base max-w-lg mx-auto ${theme.muted}`}>
              {story.subtitle}
            </p>
          )}
        </div>

        {/* Cover Illustration */}
        <StoryCover
          src={story.coverUrl}
          alt={story.title}
          className="aspect-[4/3] w-full rounded-3xl mb-10 shadow-sm"
        />

        {/* Story Body */}
        <div
          className={`space-y-6 ${theme.text}`}
          style={{
            fontSize: `${settings.fontSize}px`,
            lineHeight: settings.lineHeight,
          }}
        >
          {story.paragraphs.map((paragraph, index) => (
            <p
              key={index}
              className={`transition-colors duration-300 ${
                activeParagraphIndex === index ? theme.activeParagraph : ''
              }`}
            >
              {paragraph}
            </p>
          ))}
        </div>

        {/* Story Moral */}
        {story.moral && (
          <aside className={`mt-12 rounded-3xl border p-6 ${theme.moralBox}`}>
            <p className="text-xs font-bold mb-2 opacity-80">پیام داستان</p>
            <p className="text-base sm:text-lg leading-relaxed font-medium">
              {story.moral}
            </p>
          </aside>
        )}

        {/* Mark Complete Action */}
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => onToggleComplete(story.id)}
            className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-2xl text-sm font-bold transition cursor-pointer ${
              isCompleted
                ? 'bg-emerald-700 hover:bg-emerald-600 text-white'
                : 'bg-indigo-800 hover:bg-indigo-700 text-white'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>{isCompleted ? 'این داستان خوانده شد' : 'علامت‌گذاری به‌عنوان خوانده‌شده'}</span>
          </button>
        </div>

        {/* Prev / Next Story Navigation */}
        <nav
          aria-label="جابه‌جایی بین داستان‌ها"
          className={`mt-12 pt-6 border-t grid grid-cols-1 sm:grid-cols-2 gap-4 ${theme.border}`}
        >
          {prevStory ? (
            <button
              type="button"
              onClick={() => onSelectStory(prevStory.id)}
              className={`flex items-center gap-3 p-4 rounded-2xl border text-right transition hover:border-indigo-400 cursor-pointer ${theme.surface} ${theme.border}`}
            >
              <ChevronRight className="w-5 h-5 opacity-60 shrink-0" />
              <div className="min-w-0">
                <p className={`text-xs ${theme.muted}`}>داستان قبلی</p>
                <p className="text-sm font-bold truncate mt-0.5">{prevStory.title}</p>
              </div>
            </button>
          ) : (
            <div className="hidden sm:block" />
          )}

          {nextStory ? (
            <button
              type="button"
              onClick={() => onSelectStory(nextStory.id)}
              className={`flex items-center justify-between gap-3 p-4 rounded-2xl border text-right transition hover:border-indigo-400 cursor-pointer ${theme.surface} ${theme.border}`}
            >
              <div className="min-w-0">
                <p className={`text-xs ${theme.muted}`}>داستان بعدی</p>
                <p className="text-sm font-bold truncate mt-0.5">{nextStory.title}</p>
              </div>
              <ChevronLeft className="w-5 h-5 opacity-60 shrink-0" />
            </button>
          ) : (
            <div className={`sm:col-span-2 text-center pt-6 pb-2 ${theme.muted}`}>
              <p className="text-lg font-medium">وَ مِنَ اللهِ التَّوفیق</p>
              <p className="text-sm mt-1">پژهان</p>
            </div>
          )}
        </nav>
      </article>

      {/* Table of Contents Bottom Sheet / Modal */}
      {showToc && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="فهرست داستان‌ها"
          onClick={() => setShowToc(false)}
        >
          <div
            className="w-full sm:max-w-md max-h-[80dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3 sm:hidden" />
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                فهرست داستان‌ها ({toPersianDigits(sortedStories.length)})
              </h2>
              <button
                type="button"
                onClick={() => setShowToc(false)}
                aria-label="بستن"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-3 space-y-1">
              {sortedStories.map((item) => {
                const isCurrent = item.id === story.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setShowToc(false);
                      onSelectStory(item.id);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-right transition cursor-pointer ${
                      isCurrent
                        ? 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-900 dark:text-indigo-200 font-bold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="text-xs opacity-60 tabular-nums ml-2">
                        {toPersianDigits(item.order)}.
                      </span>
                      <span className="text-sm">{item.title}</span>
                    </div>
                    <span className="text-xs opacity-60 tabular-nums shrink-0">
                      {toPersianDigits(item.readMinutes)} دقیقه
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BookIconLabel({ className }: { className?: string }) {
  return (
    <span
      className={`inline-block rounded-full bg-[#E3D1AE] border border-[#B89F72] ${className}`}
      aria-hidden="true"
    />
  );
}
