import { useState, type FormEvent } from 'react';
import { CASES } from '../data/cases';
import { MAX_BOOK_NAME_LENGTH, MAX_CUSTOM_BOOKS, normalizeBookName } from '../lib/bookLibrary';
import { Modal } from './Modal';

interface BookLibraryModalProps {
  builtinBooks: string[];
  customBooks: string[];
  onAdd: (name: string) => string | null;
  onRemove: (name: string) => void;
  onClose: () => void;
}

export function BookLibraryModal({
  builtinBooks,
  customBooks,
  onAdd,
  onRemove,
  onClose,
}: BookLibraryModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const countOf = (book: string) =>
    CASES.filter((item) => item.book === book).length;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = onAdd(name);
    if (message) {
      setError(message);
      setNotice(null);
      return;
    }
    setError(null);
    setNotice(`《${normalizeBookName(name)}》已加入书库`);
    setName('');
  };

  return (
    <Modal onClose={onClose} className="library-modal">
      <div className="modal-head">
        <div>
          <span className="section-label">书库管理</span>
          <h3>把想参考的史书加进来</h3>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="关闭">
          ×
        </button>
      </div>

      <p className="library-hint">
        自建书目会保存在当前浏览器，并出现在「参考范围」与典籍选择中。
        演示语料暂未覆盖自建书籍，选中后会返回通用历史逻辑。
      </p>

      <form className="library-form" onSubmit={handleSubmit}>
        <div className="library-form-row">
          <input
            className="library-input"
            value={name}
            maxLength={MAX_BOOK_NAME_LENGTH + 2}
            placeholder="输入书名，如：隋书、新唐书"
            aria-label="添加书籍名称"
            autoFocus
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
              setNotice(null);
            }}
          />
          <button className="btn btn-primary" type="submit">
            加入书库
          </button>
        </div>
        <p className={error ? 'library-error' : 'library-form-note'} role={error ? 'alert' : undefined}>
          {error ??
            `书名 1–${MAX_BOOK_NAME_LENGTH} 个字；可省略书名号。自建上限 ${MAX_CUSTOM_BOOKS} 本。`}
        </p>
        {notice && (
          <p className="library-notice" aria-live="polite">
            {notice}
          </p>
        )}
      </form>

      <div className="library-section-head">
        <span>自建书目</span>
        <em>
          {customBooks.length} / {MAX_CUSTOM_BOOKS}
        </em>
      </div>

      {customBooks.length > 0 ? (
        <div className="library-books">
          {customBooks.map((book) => {
            const count = countOf(book);
            return (
              <div className="library-book" key={book}>
                <div className="library-book-main">
                  <span className="library-book-name">《{book}》</span>
                  <span className="library-book-note">
                    {count > 0 ? `${count} 则标注案例` : '暂无标注案例 · 仅保留检索范围'}
                  </span>
                </div>
                <button
                  className="library-remove"
                  type="button"
                  onClick={() => {
                    onRemove(book);
                    setNotice(`《${book}》已从书库移除`);
                  }}
                >
                  移除
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="library-empty">
          还没有自建书目。添加后，它会立即出现在首页的参考范围下拉中。
        </p>
      )}

      <div className="library-builtin">
        <span>内置书目</span>
        <p>已收录 {builtinBooks.length} 部中国史书与希腊罗马经典，不可移除。</p>
      </div>

      <div className="modal-foot">
        <span className="modal-case">自建书目仅存储在本机浏览器</span>
        <button className="btn btn-ghost" type="button" onClick={onClose}>
          关闭
        </button>
      </div>
    </Modal>
  );
}
