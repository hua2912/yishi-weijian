import type { Report } from '../types';

interface ReportSectionProps {
  report: Report;
  onExport: () => void;
}

export function ReportSection({ report, onExport }: ReportSectionProps) {
  return (
    <section className="report fade-in" id="report-section">
      <header className="report-head">
        <div>
          <span className="section-label">深度决策报告</span>
          <h2>把历史经验拆成可执行的路径</h2>
        </div>
        <button className="btn btn-ghost" type="button" onClick={onExport}>
          导出决策参考文档 ↓
        </button>
      </header>

      <div className="report-grid">
        <div className="report-card">
          <h3>不同应对路径的历史胜率</h3>
          <ul className="win-list">
            {report.paths.map((path) => (
              <li key={path.name}>
                <div className="win-row">
                  <span>{path.name}</span>
                  <span>{path.rate}%</span>
                </div>
                <div className="win-track">
                  <span style={{ width: `${path.rate}%` }} />
                </div>
                <p className="win-sample">同类案例样本 · {path.sample}</p>
              </li>
            ))}
          </ul>
          <p className="report-note">
            口径：同类历史案例成败比例，仅作参照，不代表个体结果。
          </p>
        </div>

        <div className="report-card">
          <h3>关键风险点</h3>
          <ul className="risk-list">
            {report.risks.map((risk, index) => (
              <li key={`${risk.title}-${index}`}>
                <span className="risk-no">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h4>{risk.title}</h4>
                  <p>{risk.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="report-card is-phases">
        <h3>分阶段行动步骤</h3>
        <div className="phase-grid">
          {report.phases.map((phase) => (
            <div className="phase" key={phase.label}>
              <div className="phase-head">
                <span className="phase-label">{phase.label}</span>
                <em>{phase.horizon}</em>
              </div>
              <ul>
                {phase.items.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
