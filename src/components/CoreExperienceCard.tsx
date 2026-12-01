interface CoreExperienceCardProps {
  text: string;
  onCopy: () => void;
}

export function CoreExperienceCard({ text, onCopy }: CoreExperienceCardProps) {
  return (
    <section
      className="experience-card fade-in"
      id="experience-card"
      aria-label="一条核心经验"
    >
      <span className="experience-seal" aria-hidden="true">
        要
      </span>
      <div className="experience-main">
        <span className="section-label">一条核心经验</span>
        <p className="experience-text">{text}</p>
      </div>
      <button className="btn btn-quiet" type="button" onClick={onCopy}>
        复制
      </button>
    </section>
  );
}
