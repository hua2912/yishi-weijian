const STORAGE_KEY = 'yishi.custom-books.v1';

export const MAX_CUSTOM_BOOKS = 30;
export const MAX_BOOK_NAME_LENGTH = 24;

export function normalizeBookName(input: string): string {
  return input
    .trim()
    .replace(/^《+/, '')
    .replace(/》+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isValidBookName(name: string): boolean {
  return (
    name.length > 0 &&
    name.length <= MAX_BOOK_NAME_LENGTH &&
    !/[《》<>]/.test(name)
  );
}

export function loadCustomBooks(builtinBooks: readonly string[]): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const seen = new Set(builtinBooks);
    const books: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const name = normalizeBookName(item);
      if (!isValidBookName(name) || seen.has(name)) continue;
      seen.add(name);
      books.push(name);
      if (books.length >= MAX_CUSTOM_BOOKS) break;
    }
    return books;
  } catch {
    return [];
  }
}

export function saveCustomBooks(books: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
  } catch {
    // 浏览器禁用或写满 localStorage 时静默降级，本次会话仍可使用
  }
}
