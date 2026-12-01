import type { MatchedCase } from '../types';
import { Modal } from './Modal';

interface SourceModalProps {
  record: MatchedCase;
  onClose: () => void;
}

export function SourceModal({ record, onClose }: SourceModalProps) {
  return (
    <Modal onClose={onClose} className="source-modal">
      <div className="modal-head">
        <div>
          <span className="section-label">出处核对</span>
          <h3>{record.citation}</h3>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="关闭">
          ×
        </button>
      </div>
      <div className="source-meta">
        <span>{record.book}</span>
        <span className="meta-dot" />
        <span>{record.chapter}</span>
        <span className="meta-dot" />
        <span>匹配度 {record.score}</span>
      </div>
      <blockquote className="excerpt">{record.excerpt}</blockquote>
      {record.excerptNote && <p className="excerpt-note">{record.excerptNote}</p>}
      <p className="modal-note">
        语料摘录用于出处核对示范；正式版本将按卷懒加载，并支持跳转全章。
      </p>
      <div className="modal-foot">
        <span className="modal-case">案例 · {record.name}</span>
        <button className="btn btn-ghost" type="button" onClick={onClose}>
          关闭
        </button>
      </div>
    </Modal>
  );
}
