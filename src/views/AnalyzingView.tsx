import { useEffect, useState } from 'react';
import { bookScopeVerbose } from '../lib/bookScope';
import type { SessionState } from '../types';

const STAGES = [
  { title: '处境解析', desc: '提炼场景类型、核心矛盾、决策难点与真实诉求' },
  { title: '历史匹配', desc: '在中外历史典籍中检索核心矛盾一致的同类处境' },
  { title: '案例拆解', desc: '还原当事人的关键行动与客观结局' },
  { title: '建议生成', desc: '把历史逻辑迁移为当代可执行的行动参考' },
];

const STAGE_MS = 860;

interface AnalyzingViewProps {
  session: SessionState;
  onComplete: (session: SessionState) => void;
}

export function AnalyzingView({ session, onComplete }: AnalyzingViewProps) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timers = STAGES.map((_, index) =>
      window.setTimeout(() => setStage(index), index * STAGE_MS),
    );
    const finish = window.setTimeout(
      () => onComplete(session),
      STAGES.length * STAGE_MS + 420,
    );
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(finish);
    };
  }, [session, onComplete]);

  const snippetSource = session.text.replace(/\s+/g, ' ').trim();
  const snippet =
    snippetSource.length > 46 ? `${snippetSource.slice(0, 46)}…` : snippetSource;
  const progress = Math.min(100, ((stage + 1) / STAGES.length) * 100);

  return (
    <div className="analyzing narrow fade-in" aria-live="polite">
      <div className="analyzing-head">
        <span className="eyebrow small">
          <span className="eyebrow-line" />
          正在检索历史典籍
          <span className="eyebrow-line" />
        </span>
        <h2>为你还原同类的历史处境</h2>
        <p className="analyzing-situation">「{snippet}」</p>
        <p className="analyzing-scope">
          检索范围：{bookScopeVerbose(session.books)}
        </p>
      </div>

      <div className="stage-list">
        {STAGES.map((item, index) => {
          const state = index < stage ? 'is-done' : index === stage ? 'is-active' : '';
          return (
            <div className={`stage ${state}`} key={item.title}>
              <span className="stage-marker">
                {index < stage ? '✓' : ['一', '二', '三', '四'][index]}
              </span>
              <div className="stage-body">
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="progress-track" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${progress}%` }} />
      </div>
      <p className="analyzing-note">质量校验在后台静默完成，不会打断你的检索。</p>
    </div>
  );
}
