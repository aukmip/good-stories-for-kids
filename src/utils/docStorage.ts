import type { WordDocument } from '../types/document';

const STORAGE_KEY = 'varagh_word_documents_v1';

export function createDocumentId(): string {
  return `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createWelcomeDocument(): WordDocument {
  const now = Date.now();
  return {
    id: 'doc_welcome',
    title: 'راهنمای کار با فایل‌های ورد',
    direction: 'rtl',
    createdAt: now,
    updatedAt: now,
    html: `<h1>پشتیبانی کامل از فایل‌های ورد (.docx)</h1>
<p>در این فضا می‌توانید فایل‌های مایکروسافت ورد با پسوند <strong>.docx</strong> را مستقیم باز کنید، متن و جدول‌ها را ویرایش کنید و در قالب ورد، پی‌دی‌اف یا متن ساده ذخیره نمایید. تمام پردازش‌ها داخل مرورگر شما انجام می‌شود و فایلی به هیچ سروری ارسال نمی‌گردد.</p>
<h2>کارهایی که می‌توانید انجام دهید</h2>
<ul>
  <li><strong>باز کردن فایل ورد:</strong> روی دکمه «بارگذاری فایل» کلیک کنید یا فایل <code>.docx</code> را مستقیم روی صفحه بکشید و رها کنید.</li>
  <li><strong>ویرایش فارسی و انگلیسی:</strong> جهت متن را بین راست‌به‌چپ و چپ‌به‌راست تغییر دهید و تیتر، لیست، نقل‌قول و جدول اضافه کنید.</li>
  <li><strong>خروجی استاندارد:</strong> سند نهایی را به‌صورت فایل واقعی <strong>.docx</strong>، نسخه چاپی <strong>PDF</strong>، متن ساده <strong>.txt</strong> یا مارک‌داون دانلود کنید.</li>
  <li><strong>کپی سریع متن:</strong> اگر می‌خواهید محتوای فایل ورد خود را در گفتگوهای دیگر یا نرم‌افزارهای دیگر استفاده کنید، از دکمه «کپی متن» استفاده کنید.</li>
</ul>
<h2>فرمت‌های پشتیبانی‌شده</h2>
<table>
  <thead>
    <tr>
      <th>پسوند فایل</th>
      <th>وارد کردن (خواندن)</th>
      <th>خروجی (ذخیره)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>.docx (ورد جدید)</td>
      <td>پشتیبانی کامل همراه با تیتر، جدول و تصویر</td>
      <td>پشتیبانی کامل با چیدمان راست‌به‌چپ</td>
    </tr>
    <tr>
      <td>.doc (ورد قدیمی)</td>
      <td>ابتدا در ورد با پسوند .docx ذخیره کنید</td>
      <td>قابل ذخیره به عنوان .docx</td>
    </tr>
    <tr>
      <td>.txt / .md / .html</td>
      <td>پشتیبانی کامل</td>
      <td>پشتیبانی کامل</td>
    </tr>
    <tr>
      <td>PDF (چاپ)</td>
      <td>—</td>
      <td>خروجی مستقیم در اندازه A4</td>
    </tr>
  </tbody>
</table>
<blockquote>نکته: اگر فایل شما با پسوند قدیمی <strong>.doc</strong> است، آن را در Microsoft Word یا LibreOffice باز کرده و از منوی Save As با فرمت <strong>Word Document (.docx)</strong> ذخیره کنید تا با حفظ ساختار کامل اینجا باز شود.</blockquote>`,
  };
}

export function loadDocuments(): WordDocument[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [createWelcomeDocument()];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createWelcomeDocument()];
    }
    return parsed;
  } catch {
    return [createWelcomeDocument()];
  }
}

export function saveDocuments(docs: WordDocument[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function sanitizeFilename(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 80)
    .trim();
  return cleaned || 'document';
}

export function formatRelativeDate(timestamp: number): string {
  const date = new Date(timestamp);
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}
