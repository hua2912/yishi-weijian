export function bookScopeText(books?: string[]): string {
  if (!books || books.length === 0) return '全库检索';
  if (books.length === 1) return `《${books[0]}》`;
  return `《${books[0]}》等 ${books.length} 部`;
}

export function bookScopeVerbose(books?: string[]): string {
  if (!books || books.length === 0) return '全库典籍';
  if (books.length === 1) return `仅《${books[0]}》`;
  return `${books.length} 部典籍`;
}

export function bookScopeList(books?: string[]): string {
  if (!books || books.length === 0) return '全库检索';
  return books.map((book) => `《${book}》`).join('');
}
