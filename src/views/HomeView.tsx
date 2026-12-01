import { useEffect, useRef, useState } from 'react';
import { BookModal } from '../components/BookModal';
import { EXAMPLES, PRINCIPLES } from '../data/config';
import { bookScopeList } from '../lib/bookScope';
import type { Config } from '../types';

interface HomeViewProps {
  config: Config;
  customBooks: string[];
  initialText: string;
  initialBooks?: string[];
  onManageLibrary: () => void;
  onSubmit: (text: string, books?: string[]) => void;
}

export function HomeView({
  config,
  customBooks,
  initialText,
  initialBooks,
  onManageLibrary,
  onSubmit,
}: HomeViewProps) {
  const [text, setText] = useState(initialText);
  const [books, setBooks] = useState<string[]>(initialBooks ?? []);
  const [scopeOpen, setScopeOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setBooks((current) => {
      const next = current.filter((name) => config.books.includes(name));
      return next.length === current.length ? current : next;
    });
  }, [config.books]);

  useEffect(() => {
    const node = textareaRef.current;
    if (!node) return;
    node.style.height = 'auto';
    node.style.height = `${Math.min(280, Math.max(148, node.scrollHeight))}px`;
  }, [text]);

  const count = text.trim().length;
  const canSubmit = count >= 2;
  const emptySelection = books.filter((name) => customBooks.includes(name));
  const scopeLabel =
    books.length === 0
      ? '全库检索 · 不限典籍'
      : books.length === 1
        ? `仅参考《${books[0]}》`
        : `已选 ${books.length} 部：${bookScopeList(books)}`;

  const submit = () => {
    if (!canSubmit) return;
    onSubmit(text.trim(), books.length > 0 ? books : undefined);
  };

  const fillExample = (example: string) => {
    setText(example);
    textareaRef.current?.focus();
  };

  return (
    <div className="home fade-in">
      <section className="hero">
        <span className="hero-mark" aria-hidden="true">
          鉴
        </span>
        <div className="eyebrow">
          <span className="eyebrow-line" />
          历史决策顾问
          <span className="eyebrow-line" />
        </div>
        <h1 className="hero-title">
          以历史经验
          <br className="title-break" />
          映照现实处境
        </h1>
        <p className="hero-sub">
          描述你当下的困境，我们从中国历代史书与希腊罗马经典中找出相似的处境，
          还原当事人的选择与结局，提炼可迁移的行动参考。
        </p>
      </section>

      <section className="composer" aria-label="输入你的处境">
        <div className="composer-head">
          <span className="composer-label">你的处境</span>
          <span className="composer-note">只作历史经验参考</span>
        </div>
        <textarea
          ref={textareaRef}
          className="composer-input"
          value={text}
          maxLength={1000}
          placeholder="把你当下的困境写下来：发生了什么，卡在哪里，你想要什么结果。"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              submit();
            }
          }}
        />
        <div className="composer-foot">
          <div className="book-field">
            <span className="book-label">参考范围</span>
            <button
              className={`book-scope-btn ${books.length > 0 ? 'is-set' : ''}`}
              type="button"
              title={books.length > 0 ? bookScopeList(books) : '全库检索 · 不限典籍'}
              onClick={() => setScopeOpen(true)}
            >
              <span className="book-scope-text">{scopeLabel}</span>
              <span className="book-scope-caret">⌄</span>
            </button>
            <button
              className="book-manage-btn"
              type="button"
              onClick={onManageLibrary}
            >
              ＋ 书库
            </button>
          </div>
          <div className="composer-actions">
            <span className="char-count">
              {count} 字 <em>· Ctrl / ⌘ + Enter 提交</em>
            </span>
            <button
              className="btn btn-primary"
              type="button"
              disabled={!canSubmit}
              onClick={submit}
            >
              匹配历史经验
              <span className="btn-arrow">→</span>
            </button>
          </div>
        </div>
      </section>

      {emptySelection.length > 0 && (
        <p className="book-empty-hint">
          {emptySelection.map((name) => `《${name}》`).join('')}
          是自建书目，暂未收录标注案例；这部分范围会返回通用历史逻辑。
        </p>
      )}

      <p className="guidance">
        描述越具体（身份、背景、矛盾、目标），匹配的历史案例越精准。
      </p>

      {!text.trim() && (
        <section className="examples fade-in" aria-label="示例处境">
          <div className="examples-head">
            <span className="examples-title">不妨从一个具体的处境开始</span>
            <span className="examples-hint">点击填入</span>
          </div>
          <div className="example-grid">
            {EXAMPLES.map((example) => (
              <button
                key={example.tag}
                type="button"
                className="example-card"
                onClick={() => fillExample(example.text)}
              >
                <span className="example-tag">{example.tag}</span>
                <span className="example-text">{example.text}</span>
                <span className="example-arrow">填入 →</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="principles" aria-label="产品原则">
        <div className="principles-head">
          <span className="hairline" />
          <span>我们坚持的四条底线</span>
        </div>
        <div className="principle-grid">
          {PRINCIPLES.map((item, index) => (
            <div className="principle" key={item.title}>
              <span className="principle-index">{['壹', '贰', '叁', '肆'][index]}</span>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {scopeOpen && (
        <BookModal
          books={config.books}
          customBooks={customBooks}
          initialBooks={books}
          eyebrow="参考范围"
          heading="选择参考范围"
          hint="可多选典籍；不选任何典籍即为全库检索。案例与出处会限定在所选范围内。"
          confirmLabel="应用范围"
          onManageLibrary={() => {
            setScopeOpen(false);
            onManageLibrary();
          }}
          onClose={() => setScopeOpen(false)}
          onConfirm={(next) => {
            setBooks(next ?? []);
            setScopeOpen(false);
          }}
        />
      )}
    </div>
  );
}
