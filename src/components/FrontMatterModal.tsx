import { useState } from 'react';
import { X } from 'lucide-react';
import { BOOK_CLOSING, BOOK_DEDICATION, BOOK_PREFACE } from '../data/defaultBook';

interface FrontMatterModalProps {
  onClose: () => void;
}

export function FrontMatterModal({ onClose }: FrontMatterModalProps) {
  const [section, setSection] = useState<'dedication' | 'preface'>('dedication');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="اهدا و مقدمه نویسنده"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#FBF7EE] text-[#3B2F23] border border-[#E3D7BC] shadow-2xl overflow-hidden animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-[#D4C3A0] rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#E3D7BC]">
          <div
            role="tablist"
            aria-label="بخش‌های آغازین کتاب"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFE5CE]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === 'dedication'}
              onClick={() => setSection('dedication')}
              className={`min-h-[38px] px-4 rounded-lg text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                section === 'dedication'
                  ? 'bg-white text-[#3B2F23] shadow-xs'
                  : 'text-[#76624B] hover:text-[#3B2F23]'
              }`}
            >
              اهدا
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'preface'}
              onClick={() => setSection('preface')}
              className={`min-h-[38px] px-4 rounded-lg text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                section === 'preface'
                  ? 'bg-white text-[#3B2F23] shadow-xs'
                  : 'text-[#76624B] hover:text-[#3B2F23]'
              }`}
            >
              مقدمه
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#76624B] hover:bg-[#EFE5CE] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 sm:px-8 py-7 space-y-5 leading-[2.05] text-base sm:text-[17px]">
          {section === 'dedication' ? (
            <>
              <h2 className="font-display text-3xl text-center text-[#2F2419] mb-4">
                {BOOK_DEDICATION.title}
              </h2>
              {BOOK_DEDICATION.paragraphs.map((paragraph, idx) => (
                <p key={idx} className="text-[#3F3122]">
                  {paragraph}
                </p>
              ))}
            </>
          ) : (
            <>
              <h2 className="font-display text-3xl text-center text-[#2F2419] mb-4">
                {BOOK_PREFACE.title}
              </h2>
              {BOOK_PREFACE.paragraphs.map((paragraph, idx) => (
                <p key={idx} className="text-[#3F3122]">
                  {paragraph}
                </p>
              ))}
              <div className="pt-4 text-left">
                <p className="font-bold text-[#2F2419]">{BOOK_PREFACE.signature}</p>
              </div>
            </>
          )}

          <div className="pt-6 mt-4 border-t border-[#E3D7BC] text-center text-sm text-[#76624B]">
            <p className="font-medium">{BOOK_CLOSING.phrase}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
