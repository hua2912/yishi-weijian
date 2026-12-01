import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookLibraryModal } from './components/BookLibraryModal';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { Toast } from './components/Toast';
import { CONFIG, FOLLOWUP_VARIANTS } from './data/config';
import {
  isValidBookName,
  loadCustomBooks,
  MAX_BOOK_NAME_LENGTH,
  MAX_CUSTOM_BOOKS,
  normalizeBookName,
  saveCustomBooks,
} from './lib/bookLibrary';
import { analyzeSituation, isSufficient, precheck } from './lib/engine';
import type { AnalysisResult, BlockedResult, SessionState, View } from './types';
import { AnalyzingView } from './views/AnalyzingView';
import { BlockedView } from './views/BlockedView';
import { FollowUpView, type FollowUpFields } from './views/FollowUpView';
import { HomeView } from './views/HomeView';
import { ResultView } from './views/ResultView';

export default function App() {
  const [view, setView] = useState<View>('home');
  const [session, setSession] = useState<SessionState | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [blocked, setBlocked] = useState<BlockedResult | null>(null);
  const [followVariant, setFollowVariant] = useState(0);
  const [lastText, setLastText] = useState('');
  const [lastBooks, setLastBooks] = useState<string[]>([]);
  const [customBooks, setCustomBooks] = useState<string[]>(() =>
    loadCustomBooks(CONFIG.books),
  );
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const config = useMemo(
    () => ({ ...CONFIG, books: [...CONFIG.books, ...customBooks] }),
    [customBooks],
  );

  useEffect(() => {
    saveCustomBooks(customBooks);
  }, [customBooks]);

  const handleAddBook = useCallback(
    (raw: string): string | null => {
      const name = normalizeBookName(raw);
      if (!name) return '请输入书名';
      if (!isValidBookName(name)) {
        return `书名需为 1–${MAX_BOOK_NAME_LENGTH} 个字，且不能包含《》`;
      }
      if (CONFIG.books.includes(name) || customBooks.includes(name)) {
        return `《${name}》已在书库中`;
      }
      if (customBooks.length >= MAX_CUSTOM_BOOKS) {
        return `自建书目最多 ${MAX_CUSTOM_BOOKS} 本`;
      }
      setCustomBooks((prev) => [...prev, name]);
      notify(`已加入书库：《${name}》`);
      return null;
    },
    [customBooks, notify],
  );

  const handleRemoveBook = useCallback(
    (name: string) => {
      setCustomBooks((prev) => prev.filter((book) => book !== name));
      setLastBooks((current) => current.filter((book) => book !== name));
      notify(`已从书库移除《${name}》`);
    },
    [notify],
  );

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [view]);

  const pickVariant = () => {
    setFollowVariant(Math.floor(Math.random() * FOLLOWUP_VARIANTS.length));
  };

  const beginAnalyze = useCallback((next: SessionState) => {
    setSession(next);
    setResult(null);
    setBlocked(null);
    setView('analyzing');
  }, []);

  const handleAnalyzed = useCallback((current: SessionState) => {
    setResult(
      analyzeSituation(current.text, {
        books: current.books,
        followUps: current.followUps,
        lowPrecision: current.lowPrecision,
      }),
    );
    setView('result');
  }, []);

  const handleStart = (text: string, books?: string[]) => {
    setLastText(text);
    setLastBooks(books ?? []);

    const risk = precheck(text);
    if (risk) {
      setBlocked(risk);
      setView('blocked');
      return;
    }

    if (!isSufficient(text)) {
      setSession({ text, books, followUps: 0, lowPrecision: false });
      pickVariant();
      setView('followup');
      return;
    }

    beginAnalyze({ text, books, followUps: 0, lowPrecision: false });
  };

  const handleFollowUpSubmit = (fields: FollowUpFields) => {
    if (!session) return;

    const additions = [
      fields.identity && `身份 / 场景：${fields.identity}`,
      fields.conflict && `核心矛盾：${fields.conflict}`,
      fields.goal && `目标：${fields.goal}`,
    ]
      .filter(Boolean)
      .join('\n');
    const combined = `${session.text}\n${additions}`;

    const risk = precheck(combined);
    if (risk) {
      setBlocked(risk);
      setView('blocked');
      return;
    }

    const attempt = session.followUps + 1;
    const filled = [fields.identity, fields.conflict, fields.goal].filter(
      Boolean,
    ).length;
    const enough = isSufficient(combined) || filled >= 2;

    if (!enough && attempt < CONFIG.followUpMax) {
      setSession({ ...session, followUps: attempt });
      pickVariant();
      notify('再补充一点关键信息，匹配会更精准');
      return;
    }

    beginAnalyze({
      text: combined,
      books: session.books,
      followUps: attempt,
      lowPrecision: !enough,
    });
  };

  const handleSkipFollowUp = () => {
    if (!session) return;
    beginAnalyze({
      ...session,
      followUps: Math.min(CONFIG.followUpMax, session.followUps + 1),
      lowPrecision: true,
    });
  };

  const goHome = () => {
    setView('home');
    setResult(null);
    setBlocked(null);
    setSession(null);
  };

  const handleResearch = (books?: string[]) => {
    if (!session) return;
    setLastBooks(books ?? []);
    beginAnalyze({ ...session, books });
  };

  return (
    <div className="page">
      <SiteHeader onHome={goHome} />
      <main className="main">
        <div className={`container ${view === 'home' ? 'is-wide' : 'is-reading'}`}>
          {view === 'home' && (
            <HomeView
              config={config}
              customBooks={customBooks}
              initialText={lastText}
              initialBooks={lastBooks}
              onManageLibrary={() => setLibraryOpen(true)}
              onSubmit={handleStart}
            />
          )}

          {view === 'followup' && session && (
            <FollowUpView
              original={session.text}
              attempt={session.followUps + 1}
              maxAttempts={CONFIG.followUpMax}
              variant={FOLLOWUP_VARIANTS[followVariant]}
              onSubmit={handleFollowUpSubmit}
              onSkip={handleSkipFollowUp}
              onCancel={goHome}
            />
          )}

          {view === 'analyzing' && session && (
            <AnalyzingView session={session} onComplete={handleAnalyzed} />
          )}

          {view === 'result' && result && (
            <ResultView
              key={result.id}
              result={result}
              config={config}
              customBooks={customBooks}
              onBack={goHome}
              onResearch={handleResearch}
              onManageLibrary={() => setLibraryOpen(true)}
              notify={notify}
            />
          )}

          {view === 'blocked' && blocked && (
            <BlockedView blocked={blocked} onBack={goHome} />
          )}
        </div>
      </main>
      <SiteFooter />
      <Toast message={toast} />
      {libraryOpen && (
        <BookLibraryModal
          builtinBooks={CONFIG.books}
          customBooks={customBooks}
          onAdd={handleAddBook}
          onRemove={handleRemoveBook}
          onClose={() => setLibraryOpen(false)}
        />
      )}
    </div>
  );
}
