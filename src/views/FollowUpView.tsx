import { useState } from 'react';
import type { FollowUpVariant } from '../data/config';
import { Seal } from '../components/Seal';

export interface FollowUpFields {
  identity: string;
  conflict: string;
  goal: string;
}

interface FollowUpViewProps {
  original: string;
  attempt: number;
  maxAttempts: number;
  variant: FollowUpVariant;
  onSubmit: (fields: FollowUpFields) => void;
  onSkip: () => void;
  onCancel: () => void;
}

const EMPTY_FIELDS: FollowUpFields = { identity: '', conflict: '', goal: '' };

export function FollowUpView({
  original,
  attempt,
  maxAttempts,
  variant,
  onSubmit,
  onSkip,
  onCancel,
}: FollowUpViewProps) {
  const [fields, setFields] = useState<FollowUpFields>(EMPTY_FIELDS);
  const [error, setError] = useState('');

  const update = (key: keyof FollowUpFields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
    if (error) setError('');
  };

  const submit = () => {
    const trimmed = {
      identity: fields.identity.trim(),
      conflict: fields.conflict.trim(),
      goal: fields.goal.trim(),
    };
    if (!trimmed.identity && !trimmed.conflict && !trimmed.goal) {
      setError('请至少补充一项，再继续匹配。');
      return;
    }
    onSubmit(trimmed);
  };

  const fieldList: Array<{
    key: keyof FollowUpFields;
    no: string;
    label: string;
    hint: string;
  }> = [
    { key: 'identity', no: '一', label: '你当前的身份 / 场景', hint: variant.fields.identity },
    { key: 'conflict', no: '二', label: '遇到的具体事件 / 核心矛盾', hint: variant.fields.conflict },
    { key: 'goal', no: '三', label: '你最终想达成的目标', hint: variant.fields.goal },
  ];

  return (
    <div className="followup narrow fade-in">
      <div className="dialog-head">
        <span className="section-label">补充信息</span>
        <span className="dialog-count">
          第 {attempt} / {maxAttempts} 次追问
        </span>
      </div>

      <div className="user-bubble">
        <span className="bubble-label">你的描述</span>
        <p>{original}</p>
      </div>

      <div className="consultant-row">
        <Seal chars="鉴" size="sm" />
        <div className="consultant-card">
          <p className="consultant-prompt">{variant.prompt}</p>
          <div className="follow-fields">
            {fieldList.map((field) => (
              <label className="follow-field" key={field.key}>
                <span className="field-no">{field.no}</span>
                <span className="field-main">
                  <span className="field-label">{field.label}</span>
                  <input
                    className="follow-input"
                    value={fields[field.key]}
                    placeholder={field.hint}
                    maxLength={300}
                    onChange={(event) => update(field.key, event.target.value)}
                  />
                </span>
              </label>
            ))}
          </div>
          {error && <p className="field-error">{error}</p>}
          <div className="follow-actions">
            <button className="btn btn-primary" type="button" onClick={submit}>
              补充并继续
              <span className="btn-arrow">→</span>
            </button>
            <button className="link-btn" type="button" onClick={onSkip}>
              不补充了，按现有描述生成（精度受限）
            </button>
          </div>
          <p className="follow-hint">
            追问最多 {maxAttempts} 次；未补充将按通用场景给出低精度建议。
          </p>
        </div>
      </div>

      <button className="back-link" type="button" onClick={onCancel}>
        ← 重新描述
      </button>
    </div>
  );
}
