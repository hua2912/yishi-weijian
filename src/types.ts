export type View = 'home' | 'followup' | 'analyzing' | 'result' | 'blocked';

export type BlockKind = 'illegal' | 'crisis' | 'politics' | 'unclear';

export type Scenario = '职场' | '人际' | '学业' | '创业' | '人生选择';

export interface CaseRecord {
  id: string;
  name: string;
  person: string;
  era: string;
  book: string;
  citation: string;
  chapter: string;
  background: string;
  similarity: string[];
  actionAndOutcome: string;
  lesson: string;
  excerpt: string;
  excerptNote?: string;
  adviceTitle: string;
  advice: string;
  coreExperience: string;
  tags: string[];
  scenario: Scenario;
  baseScore: number;
  // 语境门槛：输入必须命中该正则，案例才允许参与匹配（如“功成身退”类要求成功语境）
  guard?: RegExp;
}

export interface MatchedCase extends CaseRecord {
  score: number;
}

export interface AdviceItem {
  priority: number;
  title: string;
  text: string;
  caseRef: number | null;
}

export interface GenericLogicItem {
  title: string;
  text: string;
}

export interface AnalysisTags {
  scenario: string;
  conflict: string;
  difficulty: string;
  goal: string;
  options: string[];
}

export interface AnalysisResult {
  kind: 'result';
  id: string;
  mode: 'local';
  situation: string;
  books?: string[];
  lowMatch: boolean;
  lowMatchNote?: string;
  lowPrecision: boolean;
  tags: AnalysisTags;
  summary: string;
  cases: MatchedCase[];
  genericLogic: GenericLogicItem[];
  advices: AdviceItem[];
  disclaimer: string;
  careNote?: string;
  matchScore: number;
  createdAt: number;
}

export interface BlockedResult {
  kind: 'blocked';
  type: BlockKind;
  title: string;
  label: string;
  message: string;
}

export interface ReportPath {
  name: string;
  rate: number;
  sample: string;
}

export interface ReportRisk {
  title: string;
  text: string;
  caseRef: number | null;
}

export interface ReportPhase {
  label: string;
  horizon: string;
  items: string[];
}

export interface Report {
  paths: ReportPath[];
  risks: ReportRisk[];
  phases: ReportPhase[];
  generatedAt: number;
}

export interface SessionState {
  text: string;
  books?: string[];
  followUps: number;
  lowPrecision: boolean;
}

export interface Config {
  books: string[];
  caseCount: number;
  adviceCount: number;
  matchThreshold: number;
  followUpMax: number;
  toggles: {
    summary: boolean;
    disclaimer: boolean;
  };
}

export type FeedbackChoice = 'useful' | 'useless' | 'mismatch';

export interface FeedbackEntry {
  resultId: string;
  choice: FeedbackChoice;
  createdAt: number;
  situation: string;
}
