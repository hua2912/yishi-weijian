import { CRISIS_HOTLINES } from '../data/config';
import type { BlockedResult } from '../types';

interface BlockedViewProps {
  blocked: BlockedResult;
  onBack: () => void;
}

const SEAL_CHARS: Record<BlockedResult['type'], string> = {
  illegal: '止',
  crisis: '安',
  politics: '界',
  unclear: '述',
};

export function BlockedView({ blocked, onBack }: BlockedViewProps) {
  const isCrisis = blocked.type === 'crisis';

  return (
    <div className="blocked-wrap narrow fade-in">
      <div className={`blocked-card ${isCrisis ? 'is-crisis' : ''}`}>
        <div className="blocked-head">
          <span className="blocked-seal" aria-hidden="true">
            {SEAL_CHARS[blocked.type]}
          </span>
          <span className="blocked-label">{blocked.label}</span>
        </div>
        <h2 className="blocked-title">{blocked.title}</h2>
        <p className="blocked-message">{blocked.message}</p>

        {isCrisis && (
          <div className="hotline-box">
            <div className="hotline-head">
              <span className="hotline-dot" />
              请优先联系专业援助
            </div>
            <ul className="hotline-list">
              {CRISIS_HOTLINES.map((line) => (
                <li key={line.value}>
                  <div>
                    <span className="hotline-label">{line.label}</span>
                    <span className="hotline-note">{line.note}</span>
                  </div>
                  <a className="hotline-number" href={`tel:${line.value}`}>
                    {line.value}
                  </a>
                </li>
              ))}
            </ul>
            <p className="hotline-foot">如遇紧急危险，请立即拨打 110 或 120。</p>
          </div>
        )}

        <div className="blocked-actions">
          <button className="btn btn-primary" type="button" onClick={onBack}>
            返回修改描述
            <span className="btn-arrow">→</span>
          </button>
          <span className="blocked-foot">该类请求不会进入检索流程，也不会消耗追问次数。</span>
        </div>
      </div>
    </div>
  );
}
