import { useEffect, useState } from 'react';
import { BookModal } from '../components/BookModal';
import { CoreExperienceCard } from '../components/CoreExperienceCard';
import { ReportSection } from '../components/ReportSection';
import { SourceModal } from '../components/SourceModal';
import {
  buildReportMarkdown,
  distillExperience,
  downloadText,
  generateReport,
  submitFeedback,
} from '../lib/engine';
import { bookScopeText } from '../lib/bookScope';
import type {
  AnalysisResult,
  Config,
  FeedbackChoice,
  MatchedCase,
  Report,
} from '../types';

const ORDINALS = ['壹', '贰', '叁', '肆'];

const FEEDBACK_OPTIONS: Array<{ value: FeedbackChoice; label: string }> = [
  { value: 'useful', label: '有用' },
  { value: 'useless', label: '没用' },
  { value: 'mismatch', label: '案例匹配不准' },
];

interface ResultViewProps {
  result: AnalysisResult;
  config: Config;
  customBooks: string[];
  onBack: () => void;
  onResearch: (books?: string[]) => void;
  onManageLibrary: () => void;
  notify: (message: string) => void;
}

interface CaseCardProps {
  record: MatchedCase;
  index: number;
  onSource: (record: MatchedCase) => void;
}

function CaseCard({ record, index, onSource }: CaseCardProps) {
  return (
    <article className="case-card">
      <div className="case-ordinal" aria-hidden="true">
        {ORDINALS[index] ?? index + 1}
      </div>
      <div className="case-main">
        <div className="case-head">
          <h3>{record.name}</h3>
          <span className="score-badge is-small">匹配度 {record.score}</span>
        </div>
        <div className="case-meta">
          <button
            className="source-link"
            type="button"
            onClick={() => onSource(record)}
          >
            <span className="source-tag">出处</span>
            {record.citation}
            <span className="source-check">核对原文 →</span>
          </button>
          <span className="case-era">
            {record.person} · {record.era}
          </span>
        </div>
        <dl className="case-fields">
          <div className="case-field">
            <dt>案例背景</dt>
            <dd>{record.background}</dd>
          </div>
          <div className="case-field">
            <dt>处境相似点</dt>
            <dd>
              <ul className="similarity-list">
                {record.similarity.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </dd>
          </div>
          <div className="case-field">
            <dt>应对与结局</dt>
            <dd>{record.actionAndOutcome}</dd>
          </div>
          <div className="case-field is-lesson">
            <dt>历史启示</dt>
            <dd>{record.lesson}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

export function ResultView({
  result,
  config,
  customBooks,
  onBack,
  onResearch,
  onManageLibrary,
  notify,
}: ResultViewProps) {
  const [sourceCase, setSourceCase] = useState<MatchedCase | null>(null);
  const [bookOpen, setBookOpen] = useState(false);
  const [experience, setExperience] = useState<string | null>(null);
  const [experienceLoading, setExperienceLoading] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackChoice | null>(null);

  useEffect(() => {
    if (!experience) return;
    const timer = window.setTimeout(() => {
      document
        .getElementById('experience-card')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [experience]);

  useEffect(() => {
    if (!report) return;
    const timer = window.setTimeout(() => {
      document
        .getElementById('report-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [report]);

  const handleDistill = async () => {
    if (experienceLoading) return;
    setExperienceLoading(true);
    try {
      const text = await distillExperience(result);
      setExperience(text);
      notify('已提炼一条核心经验');
    } finally {
      setExperienceLoading(false);
    }
  };

  const handleReport = async () => {
    if (reportLoading) return;
    setReportLoading(true);
    try {
      const generated = await generateReport(result);
      setReport(generated);
      notify('深度决策报告已生成');
    } finally {
      setReportLoading(false);
    }
  };

  const copyExperience = async () => {
    if (!experience) return;
    try {
      await navigator.clipboard.writeText(experience);
      notify('核心经验已复制');
    } catch {
      notify('复制失败，请手动选择文本');
    }
  };

  const exportReport = () => {
    if (!report) return;
    const markdown = buildReportMarkdown(result, experience, report);
    const date = new Date().toISOString().slice(0, 10);
    downloadText(`以史为鉴-决策参考-${date}.md`, markdown);
    notify('决策参考文档已导出');
  };

  const handleFeedback = async (choice: FeedbackChoice) => {
    setFeedback(choice);
    try {
      await submitFeedback({
        resultId: result.id,
        choice,
        situation: result.situation,
      });
      notify('反馈已记录，将用于优化匹配');
    } catch {
      notify('反馈记录失败，请稍后再试');
    }
  };

  const basisFor = (ref: number | null) => {
    if (ref === null) return '通用历史逻辑';
    const record = result.cases[ref];
    return record ? `案例${ORDINALS[ref]} · ${record.person}` : '通用历史逻辑';
  };

  const caseHeading = result.lowMatch
    ? '通用历史逻辑参考'
    : `共 ${result.cases.length} 则`;

  return (
    <div className="result fade-in">
      <div className="result-bar">
        <button className="back-link" type="button" onClick={onBack}>
          ← 重新描述
        </button>
        <div className="result-meta">
          <span
            className="mode-chip"
            title="当前为前端本地演示匹配，接入 Function 后自动切换线上引擎"
          >
            <i />
            本地参考模式
          </span>
          <span className="result-id">检索编号 {result.id}</span>
        </div>
      </div>

      {experience && (
        <CoreExperienceCard text={experience} onCopy={copyExperience} />
      )}

      <section className="summary-card">
        <div className="summary-head">
          <div className="summary-heading">
            <span className="section-label">处境核心总结</span>
            {result.books && result.books.length > 0 && (
              <span className="scope-chip">
                检索范围 · {bookScopeText(result.books)}
              </span>
            )}
          </div>
          <span className="score-badge">匹配度 {result.matchScore}</span>
        </div>
        <p className="summary-text">{result.summary}</p>
        <dl className="tag-grid">
          <div className="tag-item">
            <dt>场景类型</dt>
            <dd>{result.tags.scenario}</dd>
          </div>
          <div className="tag-item">
            <dt>核心诉求</dt>
            <dd>{result.tags.goal}</dd>
          </div>
          <div className="tag-item span-2">
            <dt>核心矛盾</dt>
            <dd>{result.tags.conflict}</dd>
          </div>
          <div className="tag-item span-2">
            <dt>决策难点</dt>
            <dd>{result.tags.difficulty}</dd>
          </div>
          <div className="tag-item span-2">
            <dt>可选方向</dt>
            <dd className="option-row">
              {result.tags.options.map((option) => (
                <span className="option-chip" key={option}>
                  {option}
                </span>
              ))}
            </dd>
          </div>
        </dl>
        {result.lowPrecision && (
          <p className="precision-note">
            说明：本次描述较简略，结果按通用场景生成，精度受限。
          </p>
        )}
        {result.careNote && <p className="precision-note">{result.careNote}</p>}
      </section>

      <section className="section">
        <header className="section-head">
          <div>
            <span className="section-label">历史相似案例</span>
            <h2>
              {caseHeading}
              {!result.lowMatch && <em>按匹配度排序</em>}
            </h2>
          </div>
          <span className="section-hint">
            {result.lowMatch ? '待案例库补充后可重新检索' : '出处均可点击核对'}
          </span>
        </header>

        {result.lowMatch ? (
          <>
            <div className="low-banner">
              <span className="low-mark" aria-hidden="true">
                案
              </span>
              <div>
                <strong>匹配度不足，转入通用参考</strong>
                <p>
                  {result.lowMatchNote ??
                    '暂无高度匹配的历史案例，将提供通用历史逻辑参考。'}
                </p>
              </div>
            </div>
            <div className="generic-list">
              {result.genericLogic.map((item, index) => (
                <article className="generic-card" key={item.title}>
                  <span className="generic-no">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                </article>
              ))}
              <p className="generic-note">
                以上为跨案例的通用历史逻辑，不对应单一出处，因此不标注具体典籍。
              </p>
            </div>
          </>
        ) : (
          <>
            {result.lowMatchNote && (
              <p className="case-note">{result.lowMatchNote}</p>
            )}
            <div className="case-list">
              {result.cases.map((record, index) => (
                <CaseCard
                  key={record.id}
                  record={record}
                  index={index}
                  onSource={setSourceCase}
                />
              ))}
            </div>
          </>
        )}
      </section>

      <section className="section">
        <header className="section-head">
          <div>
            <span className="section-label">落地行动建议</span>
            <h2>
              共 {result.advices.length} 条<em>按优先级排序</em>
            </h2>
          </div>
          <span className="section-hint">结合当代规则与常识</span>
        </header>
        <ol className="advice-list">
          {result.advices.map((advice, index) => (
            <li className="advice" key={`${advice.title}-${index}`}>
              <span className="advice-priority">
                {ORDINALS[index] ?? advice.priority}
              </span>
              <div className="advice-body">
                <h3>{advice.title}</h3>
                <p>{advice.text}</p>
                <span className="advice-basis">
                  逻辑依据：{basisFor(advice.caseRef)}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="disclaimer">
        <span className="disclaimer-mark" aria-hidden="true">
          注
        </span>
        <p>{result.disclaimer}</p>
      </div>

      <section className="section advanced">
        <header className="section-head">
          <div>
            <span className="section-label">进阶参考</span>
            <h2>需要更深一层？</h2>
          </div>
          <span className="section-hint">按需生成 · 不消耗追问次数</span>
        </header>
        <div className="advanced-actions">
          <button
            className="advanced-card"
            type="button"
            onClick={handleDistill}
            disabled={experienceLoading}
          >
            <span className="advanced-icon" aria-hidden="true">
              要
            </span>
            <span className="advanced-text">
              <strong>
                {experience ? '重新提炼核心经验' : '提炼一条核心经验'}
              </strong>
              <em>一句话，不超过 30 字</em>
            </span>
            <span className="advanced-go">
              {experienceLoading ? '提炼中…' : '→'}
            </span>
          </button>

          <button
            className="advanced-card"
            type="button"
            onClick={handleReport}
            disabled={reportLoading}
          >
            <span className="advanced-icon" aria-hidden="true">
              报
            </span>
            <span className="advanced-text">
              <strong>
                {report ? '重新生成深度报告' : '生成完整版决策报告'}
              </strong>
              <em>路径胜率 · 风险点 · 分阶段步骤</em>
            </span>
            <span className="advanced-go">
              {reportLoading ? '生成中…' : '→'}
            </span>
          </button>

          <button
            className="advanced-card"
            type="button"
            onClick={() => setBookOpen(true)}
          >
            <span className="advanced-icon" aria-hidden="true">
              典
            </span>
            <span className="advanced-text">
              <strong>指定典籍重新检索</strong>
              <em>当前：{bookScopeText(result.books)}</em>
            </span>
            <span className="advanced-go">→</span>
          </button>
        </div>
      </section>

      {report && <ReportSection report={report} onExport={exportReport} />}

      <section className="feedback">
        <span className="section-label">结果反馈</span>
        <div className="feedback-row">
          <p>这条参考对你有用吗？</p>
          <div className="feedback-actions">
            {FEEDBACK_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`pill-btn ${
                  feedback === option.value ? 'is-active' : ''
                }`}
                aria-pressed={feedback === option.value}
                onClick={() => handleFeedback(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
          {feedback && (
            <span className="feedback-done">
              已记录 · 感谢你帮助校准匹配
            </span>
          )}
        </div>
      </section>

      {sourceCase && (
        <SourceModal record={sourceCase} onClose={() => setSourceCase(null)} />
      )}

      {bookOpen && (
        <BookModal
          books={config.books}
          customBooks={customBooks}
          initialBooks={result.books}
          onManageLibrary={() => {
            setBookOpen(false);
            onManageLibrary();
          }}
          onClose={() => setBookOpen(false)}
          onConfirm={(books) => {
            setBookOpen(false);
            onResearch(books);
          }}
        />
      )}
    </div>
  );
}
