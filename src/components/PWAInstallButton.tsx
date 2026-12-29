import { useState } from 'react';
import { Download, Share, PlusSquare, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-indigo-800 hover:bg-indigo-700 active:scale-[0.98] text-white text-sm font-medium transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>نصب اپ</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    id="install-guide-title"
                    className="text-lg font-bold text-slate-900 dark:text-slate-100"
                  >
                    نصب روی صفحه گوشی
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    برای مطالعه آسان و آفلاین مثل یک اپلیکیشن
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="بستن"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3 text-sm leading-7 text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-800 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    ۱
                  </span>
                  <span>
                    در مرورگر Safari دکمه{' '}
                    <strong className="inline-flex items-center gap-1 text-slate-900 dark:text-white">
                      اشتراک‌گذاری <Share className="w-4 h-4 text-indigo-700 dark:text-indigo-300" />
                    </strong>{' '}
                    را در پایین صفحه لمس کنید.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-800 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    ۲
                  </span>
                  <span>
                    صفحه را به پایین بکشید و گزینه{' '}
                    <strong className="inline-flex items-center gap-1 text-slate-900 dark:text-white">
                      Add to Home Screen <PlusSquare className="w-4 h-4 text-indigo-700 dark:text-indigo-300" />
                    </strong>{' '}
                    را بزنید.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-800 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    ۳
                  </span>
                  <span>
                    در بالای صفحه دکمه <strong className="text-slate-900 dark:text-white">Add</strong> را لمس کنید تا آیکون کتاب روی گوشی قرار بگیرد.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3 text-sm leading-7 text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-800 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    ۱
                  </span>
                  <span>
                    این صفحه را در مرورگر <strong className="text-slate-900 dark:text-white">Chrome</strong> یا{' '}
                    <strong className="text-slate-900 dark:text-white">Edge</strong> روی گوشی یا رایانه باز کنید.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-800 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    ۲
                  </span>
                  <span>
                    از منوی مرورگر (سه‌نقطه بالا) گزینه{' '}
                    <strong className="text-slate-900 dark:text-white">نصب برنامه / Install app</strong> یا{' '}
                    <strong className="text-slate-900 dark:text-white">افزودن به صفحه اصلی</strong> را انتخاب کنید.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[46px] rounded-xl bg-indigo-800 hover:bg-indigo-700 text-white text-sm font-medium transition cursor-pointer"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
}
