import { useState } from 'react';
import { CASES } from '../data/cases';
import { Modal } from './Modal';

interface BookModalProps {
  books: string[];
  customBooks: string[];
  initialBooks?: string[];
  eyebrow?: string;
  heading?: string;
  hint?: string;
  confirmLabel?: string;
  onManageLibrary: () => void;
  onClose: () => void;
  onConfirm: (books?: string[]) => void;
}

export function BookModal({
  books,
  customBooks,
  initialBooks,
  eyebrow = '指定参考书籍',
  heading = '只在选定典籍内重新检索',
  hint = '可多选典籍；确认后将重新走一遍主流程，案例与出处限定在所选范围内，并按匹配度合并排序。',
  confirmLabel = '重新检索',
  onManageLibrary,
  onClose,
  onConfirm,
}: BookModalProps) {
  const [selected, setSelected] = useState<string[]>(
    (initialBooks ?? []).filter((book) => books.includes(book)),
  );

  const countOf = (book: string) => CASES.filter((item) => item.book === book).length;
  const allSelected = selected.length === 0;

  const toggle = (book: string) => {
    setSelected((current) =>
      current.includes(book)
        ? current.filter((item) => item !== book)
        : [...current, book],
    );
  };

  return (
    <Modal onClose={onClose} className="book-modal">
      <div className="modal-head">
        <div>
          <span className="section-label">{eyebrow}</span>
          <h3>{heading}</h3>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="关闭">
          ×
        </button>
      </div>
      <p className="book-modal-hint">{hint}</p>
      <button className="book-manage-link" type="button" onClick={onManageLibrary}>
        ＋ 添加书籍到书库
      </button>
      <div className="book-options" role="group" aria-label="选择参考典籍，可多选">
        <button
          type="button"
          role="checkbox"
          aria-checked={allSelected}
          className={`book-option ${allSelected ? 'is-active' : ''}`}
          onClick={() => setSelected([])}
        >
          <span className="book-option-name">全库检索</span>
          <span className="book-option-note">不限定典籍</span>
          <span className="book-check">{allSelected ? '✓' : ''}</span>
        </button>
        {books.map((book) => {
          const active = selected.includes(book);
          const count = countOf(book);
          return (
            <button
              key={book}
              type="button"
              role="checkbox"
              aria-checked={active}
              className={`book-option ${active ? 'is-active' : ''}`}
              onClick={() => toggle(book)}
            >
              <span className="book-option-name">《{book}》</span>
              <span className="book-option-note">
                {count > 0
                  ? `${count} 则演示案例`
                  : customBooks.includes(book)
                    ? '自建 · 暂无案例'
                    : '语料待补充'}
              </span>
              <span className="book-check">{active ? '✓' : ''}</span>
            </button>
          );
        })}
      </div>
      <div className="modal-foot">
        <span className="modal-case">
          {allSelected ? '当前：全库检索' : `已选 ${selected.length} 部典籍`}
        </span>
        <div className="modal-actions">
          <button className="btn btn-ghost" type="button" onClick={onClose}>
            取消
          </button>
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => onConfirm(selected.length > 0 ? selected : undefined)}
          >
            {confirmLabel}
            <span className="btn-arrow">→</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
