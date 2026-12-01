import { Seal } from './Seal';

interface SiteHeaderProps {
  onHome: () => void;
}

export function SiteHeader({ onHome }: SiteHeaderProps) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button className="brand" type="button" onClick={onHome} aria-label="返回首页">
          <Seal />
          <span className="brand-text">
            <span className="brand-name">以史为鉴</span>
            <span className="brand-sub">历史决策顾问</span>
          </span>
        </button>
        <div className="topbar-right">
          <span className="top-chip">
            <i className="chip-dot" />
            中外典籍 · 可追溯
          </span>
        </div>
      </div>
    </header>
  );
}
