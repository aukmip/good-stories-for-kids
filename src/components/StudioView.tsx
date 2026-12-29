import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FileText,
  ImagePlus,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { COVER_GALLERY } from '../data/defaultBook';
import {
  BookBackup,
  BookMeta,
  STORY_CATEGORIES,
  Story,
  StoryCategory,
} from '../types/book';
import {
  ParsedStoryDraft,
  draftsToStories,
  parseDocxFile,
  parseTextIntoStories,
} from '../utils/docxImporter';
import { estimateReadMinutes, toPersianDigits } from '../utils/storage';
import { StoryCover } from './StoryCover';

interface StudioViewProps {
  meta: BookMeta;
  stories: Story[];
  bookmarks: string[];
  completedIds: string[];
  onUpdateMeta: (next: BookMeta) => void;
  onReplaceStories: (next: Story[]) => void;
  onAppendStories: (next: Story[]) => void;
  onSaveStory: (story: Story) => void;
  onDeleteStory: (storyId: string) => void;
  onMoveStory: (storyId: string, direction: 'up' | 'down') => void;
  onImportBackup: (backup: BookBackup) => void;
  onResetDefaults: () => void;
}

type StudioSection = 'import' | 'stories' | 'book';

function resizeImageFileToDataUrl(file: File, maxWidth = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('خطا در خواندن تصویر'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('فرمت تصویر پشتیبانی نمی‌شود'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function StudioView({
  meta,
  stories,
  bookmarks,
  completedIds,
  onUpdateMeta,
  onReplaceStories,
  onAppendStories,
  onSaveStory,
  onDeleteStory,
  onMoveStory,
  onImportBackup,
  onResetDefaults,
}: StudioViewProps) {
  const [section, setSection] = useState<StudioSection>('import');
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Import preview state
  const [drafts, setDrafts] = useState<ParsedStoryDraft[]>([]);
  const [importCategory, setImportCategory] = useState<StoryCategory>('پندآموز');
  const [importAge, setImportAge] = useState('۴ تا ۸ سال');
  const [pastedText, setPastedText] = useState('');

  // Book meta form state
  const [metaDraft, setMetaDraft] = useState<BookMeta>(meta);

  // Story editor modal state
  const [editingStory, setEditingStory] = useState<Story | null>(null);
  const [editorBody, setEditorBody] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const coverUploadRef = useRef<HTMLInputElement>(null);

  const showNotice = (msg: string) => {
    setStatusMessage(msg);
    setImportError(null);
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 4500);
  };

  const handleUploadedFile = async (file: File) => {
    setImportError(null);
    setStatusMessage(null);
    const name = file.name.toLowerCase();

    if (!name.endsWith('.docx') && !name.endsWith('.txt')) {
      setImportError('لطفاً یک فایل ورد (.docx) یا فایل متنی (.txt) انتخاب کنید.');
      return;
    }

    setIsParsing(true);
    try {
      let parsed: ParsedStoryDraft[] = [];
      if (name.endsWith('.docx')) {
        parsed = await parseDocxFile(file);
      } else {
        const text = await file.text();
        parsed = parseTextIntoStories(text, file.name.replace(/\.txt$/i, ''));
      }

      if (parsed.length === 0) {
        setImportError('متنی در این فایل پیدا نشد. لطفاً فایل دیگری امتحان کنید.');
      } else {
        setDrafts(parsed);
        showNotice(`${toPersianDigits(parsed.length)} داستان از فایل استخراج شد.`);
      }
    } catch {
      setImportError(
        'خواندن این فایل ممکن نشد. مطمئن شوید فایل با پسوند .docx ذخیره شده و رمزگذاری نشده است.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleUploadedFile(file);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      void handleUploadedFile(file);
    }
  };

  const handleParsePasted = () => {
    setImportError(null);
    if (!pastedText.trim()) {
      setImportError('ابتدا متن داستان‌ها را در کادر بالا وارد یا پیست کنید.');
      return;
    }
    const parsed = parseTextIntoStories(pastedText, 'داستان جدید');
    if (parsed.length === 0) {
      setImportError('متن کافی برای ساخت داستان پیدا نشد.');
      return;
    }
    setDrafts(parsed);
    showNotice(`${toPersianDigits(parsed.length)} داستان از متن شما آماده شد.`);
  };

  const commitDrafts = (mode: 'append' | 'replace') => {
    if (drafts.length === 0) return;
    const startOrder = mode === 'replace' ? 1 : stories.length + 1;
    const nextStories = draftsToStories(drafts, startOrder, importCategory, importAge);
    if (mode === 'replace') {
      onReplaceStories(nextStories);
      showNotice(
        `کتاب شما با ${toPersianDigits(nextStories.length)} داستان جدید جایگزین شد.`
      );
    } else {
      onAppendStories(nextStories);
      showNotice(`${toPersianDigits(nextStories.length)} داستان جدید به کتاب اضافه شد.`);
    }
    setDrafts([]);
    setPastedText('');
    setSection('stories');
  };

  const openNewStoryEditor = () => {
    const cover = COVER_GALLERY[(stories.length % (COVER_GALLERY.length - 1)) + 1].url;
    setEditingStory({
      id: `story-${Date.now()}`,
      order: stories.length + 1,
      title: '',
      subtitle: '',
      category: 'پندآموز',
      ageGroup: '۴ تا ۸ سال',
      readMinutes: 2,
      coverUrl: cover,
      moral: '',
      paragraphs: [],
      createdAt: new Date().toISOString(),
    });
    setEditorBody('');
  };

  const openEditStory = (story: Story) => {
    setEditingStory({ ...story });
    setEditorBody(story.paragraphs.join('\n\n'));
  };

  const handleSaveEditor = () => {
    if (!editingStory) return;
    const title = editingStory.title.trim();
    const paragraphs = editorBody
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (!title || paragraphs.length === 0) {
      setImportError('عنوان و حداقل یک پاراگراف برای داستان الزامی است.');
      return;
    }

    onSaveStory({
      ...editingStory,
      title,
      subtitle: editingStory.subtitle?.trim() || undefined,
      moral: editingStory.moral?.trim() || undefined,
      paragraphs,
      readMinutes: estimateReadMinutes(paragraphs.join(' ')),
    });
    setEditingStory(null);
    setImportError(null);
    showNotice('تغییرات داستان ذخیره شد.');
  };

  const handleStoryCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editingStory) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      setEditingStory({ ...editingStory, coverUrl: dataUrl });
    } catch {
      setImportError('بارگذاری تصویر جلد ممکن نشد.');
    }
  };

  const handleExportBackup = () => {
    const backup: BookBackup = {
      version: 1,
      meta,
      stories,
      bookmarks,
      completedIds,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${meta.title.replace(/\s+/g, '-') || 'my-storybook'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('نسخه پشتیبان کتاب دانلود شد.');
  };

  const handleImportBackupFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as BookBackup;
      if (!parsed.meta || !Array.isArray(parsed.stories) || parsed.stories.length === 0) {
        setImportError('فایل پشتیبان معتبر نیست.');
        return;
      }
      onImportBackup(parsed);
      setMetaDraft(parsed.meta);
      showNotice('نسخه پشتیبان با موفقیت بازیابی شد.');
    } catch {
      setImportError('خواندن فایل پشتیبان ممکن نشد.');
    }
  };

  const sortedStories = [...stories].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Studio Heading & Section Tabs */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-slate-900 dark:text-slate-100">
            ساخت و مدیریت کتاب
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            فایل ورد کتاب خود را همین‌جا آپلود کنید تا به داستان‌های موبایلی تبدیل شود.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="بخش‌های مدیریت کتاب"
          className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80 self-start sm:self-auto"
        >
          {(
            [
              { id: 'import', label: 'ورود فایل ورد' },
              { id: 'stories', label: `داستان‌ها (${toPersianDigits(stories.length)})` },
              { id: 'book', label: 'مشخصات کتاب' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={section === tab.id}
              onClick={() => {
                setSection(tab.id);
                setMetaDraft(meta);
              }}
              className={`min-h-[40px] px-4 rounded-xl text-sm font-medium transition whitespace-nowrap shrink-0 cursor-pointer ${
                section === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Feedback Banner */}
      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {importError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-900 dark:text-rose-200"
        >
          <span>{importError}</span>
          <button
            type="button"
            onClick={() => setImportError(null)}
            aria-label="بستن پیام خطا"
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SECTION 1: Word / Text Import */}
      {section === 'import' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* DOCX Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-3xl border-2 border-dashed p-8 text-center flex flex-col items-center justify-center transition ${
                isDragging
                  ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 flex items-center justify-center mb-4">
                <Upload className="w-6 h-6" />
              </div>

              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                آپلود فایل ورد (DOCX) یا متنی (TXT)
              </h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
                فایل مستقیم روی دستگاه شما پردازش می‌شود و اگر از تیترهای Heading یا کلماتی مثل
                «داستان»، «قصه» یا «فصل» استفاده کرده باشید، هر داستان به‌صورت خودکار جدا می‌شود.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".docx,.txt"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                disabled={isParsing}
                onClick={() => fileInputRef.current?.click()}
                className="mt-6 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-2xl bg-indigo-800 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-bold transition cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>{isParsing ? 'در حال خواندن فایل...' : 'انتخاب فایل از دستگاه'}</span>
              </button>
            </div>

            {/* Paste Text Alternative */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                یا متن داستان‌ها را مستقیم پیست کنید
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                برای جدا کردن داستان‌ها از تیترهایی مثل «داستان ۱: ...» یا خط{' '}
                <span className="font-mono">---</span> بین دو داستان استفاده کنید.
              </p>
              <textarea
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                rows={7}
                placeholder={`داستان اول: ستاره مهربان\nیکی بود یکی نبود...\n---\nداستان دوم: خرگوش کوچولو\nدر یک جنگل سرسبز...`}
                className="mt-3 flex-1 w-full rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 text-sm leading-7 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/30 focus:border-indigo-700 resize-none"
              />
              <button
                type="button"
                onClick={handleParsePasted}
                className="mt-4 inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-2xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 transition cursor-pointer"
              >
                <span>تحلیل و پیش‌نمایش داستان‌ها</span>
              </button>
            </div>
          </div>

          {/* Import Preview */}
          {drafts.length > 0 && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900 p-6 space-y-5 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    پیش‌نمایش داستان‌های استخراج‌شده ({toPersianDigits(drafts.length)})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    عنوان‌ها را در صورت نیاز ویرایش یا بخش‌های اضافی را حذف کنید.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <select
                    aria-label="دسته‌بندی پیش‌فرض"
                    value={importCategory}
                    onChange={(e) => setImportCategory(e.target.value as StoryCategory)}
                    className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {STORY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    aria-label="گروه سنی"
                    value={importAge}
                    onChange={(e) => setImportAge(e.target.value)}
                    placeholder="گروه سنی"
                    className="min-h-[42px] w-32 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[380px] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                {drafts.map((draft, idx) => (
                  <div key={draft.id} className="p-4 flex items-start gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 mt-1 tabular-nums">
                      {toPersianDigits(idx + 1)}
                    </span>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <input
                        type="text"
                        value={draft.title}
                        onChange={(e) =>
                          setDrafts((prev) =>
                            prev.map((item) =>
                              item.id === draft.id ? { ...item, title: e.target.value } : item
                            )
                          )
                        }
                        className="w-full font-bold text-sm text-slate-900 dark:text-slate-100 bg-transparent border-b border-transparent focus:border-indigo-500 focus:outline-none py-0.5"
                      />
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {draft.paragraphs[0]}
                      </p>
                      <p className="text-xs text-slate-400 tabular-nums">
                        {toPersianDigits(draft.paragraphs.length)} پاراگراف · حدود{' '}
                        {toPersianDigits(draft.readMinutes)} دقیقه مطالعه
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDrafts((prev) => prev.filter((item) => item.id !== draft.id))
                      }
                      aria-label="حذف این مورد"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setDrafts([])}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={() => commitDrafts('append')}
                  className="min-h-[44px] px-5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 cursor-pointer"
                >
                  افزودن به کتاب فعلی
                </button>
                <button
                  type="button"
                  onClick={() => commitDrafts('replace')}
                  className="min-h-[44px] px-5 rounded-xl bg-indigo-800 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
                >
                  جایگزینی با داستان‌های نمونه
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: Stories Management */}
      {section === 'stories' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              ترتیب، تصویر جلد و متن هر داستان را می‌توانید ویرایش کنید.
            </p>
            <button
              type="button"
              onClick={openNewStoryEditor}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-indigo-800 hover:bg-indigo-700 text-white text-sm font-semibold transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>داستان جدید</span>
            </button>
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {sortedStories.map((story, index) => (
              <div key={story.id} className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <StoryCover
                    src={story.coverUrl}
                    alt={story.title}
                    className="w-16 h-16 rounded-2xl shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                      {story.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      داستان {toPersianDigits(story.order)} · {story.category} ·{' '}
                      {toPersianDigits(story.paragraphs.length)} پاراگراف
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 self-end sm:self-auto shrink-0">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => onMoveStory(story.id, 'up')}
                    aria-label="انتقال به بالا"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={index === sortedStories.length - 1}
                    onClick={() => onMoveStory(story.id, 'down')}
                    aria-label="انتقال به پایین"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditStory(story)}
                    aria-label="ویرایش داستان"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-indigo-800 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  {pendingDeleteId === story.id ? (
                    <div className="flex items-center gap-1 mr-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteStory(story.id);
                          setPendingDeleteId(null);
                          showNotice('داستان حذف شد.');
                        }}
                        className="min-h-[36px] px-3 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        تایید حذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(null)}
                        className="min-h-[36px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs cursor-pointer"
                      >
                        لغو
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(story.id)}
                      aria-label="حذف داستان"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: Book Details & Backup */}
      {section === 'book' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              مشخصات اصلی کتاب
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  نام کتاب
                </span>
                <input
                  type="text"
                  value={metaDraft.title}
                  onChange={(e) => setMetaDraft({ ...metaDraft, title: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  نام نویسنده
                </span>
                <input
                  type="text"
                  value={metaDraft.author}
                  onChange={(e) => setMetaDraft({ ...metaDraft, author: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                توضیح کوتاه روی جلد
              </span>
              <textarea
                rows={2}
                value={metaDraft.subtitle}
                onChange={(e) => setMetaDraft({ ...metaDraft, subtitle: e.target.value })}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600/30 resize-none"
              />
            </label>

            <div className="space-y-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 block">
                تصویر جلد اصلی کتابخانه
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {COVER_GALLERY.map((item) => {
                  const selected = metaDraft.heroImageUrl === item.url;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setMetaDraft({ ...metaDraft, heroImageUrl: item.url })}
                      className={`rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                        selected
                          ? 'border-indigo-700 ring-2 ring-indigo-500/30'
                          : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                    >
                      <StoryCover src={item.url} alt={item.label} className="aspect-[4/3] w-full" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  onUpdateMeta({
                    ...metaDraft,
                    title: metaDraft.title.trim() || meta.title,
                  });
                  showNotice('مشخصات کتاب با موفقیت ذخیره شد.');
                }}
                className="inline-flex items-center gap-2 min-h-[46px] px-6 rounded-2xl bg-indigo-800 hover:bg-indigo-700 text-white text-sm font-bold transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>ذخیره تغییرات</span>
              </button>
            </div>
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              پشتیبان‌گیری و بازیابی
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              کل داستان‌ها روی همین دستگاه ذخیره می‌شوند. برای انتقال کتاب به گوشی دیگر یک فایل پشتیبان
              بگیرید.
            </p>

            <button
              type="button"
              onClick={handleExportBackup}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>دانلود نسخه پشتیبان (JSON)</span>
            </button>

            <input
              ref={backupInputRef}
              type="file"
              accept=".json"
              onChange={handleImportBackupFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>بازیابی از فایل پشتیبان</span>
            </button>

            <div className="pt-4 mt-2 border-t border-slate-100 dark:border-slate-800">
              {confirmReset ? (
                <div className="space-y-2">
                  <p className="text-xs text-rose-700 dark:text-rose-300 font-medium">
                    آیا مطمئن هستید که می‌خواهید داستان‌های نمونه اولیه برگردانده شوند؟
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetDefaults();
                        setConfirmReset(false);
                        showNotice('کتاب به حالت نمونه اولیه بازگردانده شد.');
                      }}
                      className="flex-1 min-h-[40px] rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      بله، بازگردانی شود
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs cursor-pointer"
                    >
                      انصراف
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] rounded-xl text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>بازگشت به داستان‌های نمونه اولیه</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Story Editor Modal */}
      {editingStory && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="ویرایش داستان"
          onClick={() => setEditingStory(null)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {stories.some((s) => s.id === editingStory.id) ? 'ویرایش داستان' : 'افزودن داستان جدید'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingStory(null)}
                aria-label="بستن"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    عنوان داستان
                  </span>
                  <input
                    type="text"
                    value={editingStory.title}
                    onChange={(e) =>
                      setEditingStory({ ...editingStory, title: e.target.value })
                    }
                    placeholder="مثلاً: روباه کوچولو و فانوس گرم"
                    className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    دسته‌بندی
                  </span>
                  <select
                    value={editingStory.category}
                    onChange={(e) =>
                      setEditingStory({
                        ...editingStory,
                        category: e.target.value as StoryCategory,
                      })
                    }
                    className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {STORY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    گروه سنی
                  </span>
                  <input
                    type="text"
                    value={editingStory.ageGroup}
                    onChange={(e) =>
                      setEditingStory({ ...editingStory, ageGroup: e.target.value })
                    }
                    className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    تصویر جلد داستان
                  </span>
                  <input
                    ref={coverUploadRef}
                    type="file"
                    accept="image/*"
                    onChange={handleStoryCoverUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => coverUploadRef.current?.click()}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-800 dark:text-indigo-300 hover:underline cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>آپلود تصویر دلخواه</span>
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {COVER_GALLERY.map((item) => {
                    const selected = editingStory.coverUrl === item.url;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setEditingStory({ ...editingStory, coverUrl: item.url })
                        }
                        className={`rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                          selected
                            ? 'border-indigo-700 ring-2 ring-indigo-500/30'
                            : 'border-transparent opacity-80 hover:opacity-100'
                        }`}
                      >
                        <StoryCover
                          src={item.url}
                          alt={item.label}
                          className="aspect-[4/3] w-full"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  متن داستان (هر پاراگراف در یک خط جدا)
                </span>
                <textarea
                  rows={8}
                  value={editorBody}
                  onChange={(e) => setEditorBody(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 text-sm leading-7 text-slate-900 dark:text-slate-100 resize-y"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  پیام داستان (اختیاری)
                </span>
                <input
                  type="text"
                  value={editingStory.moral || ''}
                  onChange={(e) =>
                    setEditingStory({ ...editingStory, moral: e.target.value })
                  }
                  placeholder="مثلاً: مهربانی همیشه راه خودش را پیدا می‌کند."
                  className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingStory(null)}
                className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleSaveEditor}
                className="min-h-[44px] px-6 rounded-xl bg-indigo-800 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
              >
                ذخیره داستان
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
