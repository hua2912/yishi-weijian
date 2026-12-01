import type { BlockKind, Config, GenericLogicItem } from '../types';

export const CONFIG: Config = {
  books: [
    '左传', '国语', '晏子春秋', '战国策', '史记', '汉书', '后汉书', '三国志',
    '晋书', '贞观政要', '旧唐书', '资治通鉴', '宋史', '明史', '清史稿', '智囊全集',
    '历史（希罗多德）', '伯罗奔尼撒战争史', '罗马史（李维）', '希腊罗马名人传', '编年史（塔西佗）',
  ],
  caseCount: 3,
  adviceCount: 3,
  matchThreshold: 60,
  followUpMax: 2,
  toggles: {
    summary: true,
    disclaimer: true,
  },
};

export const DISCLAIMER =
  '以上内容仅为历史经验参考，不构成专业决策建议，请结合自身实际情况判断。';

export const EXAMPLES = [
  {
    tag: '职场',
    text: '新领导上任架空我，该自保还是站队？',
  },
  {
    tag: '人际',
    text: '和合作伙伴理念不合，该继续还是止损？',
  },
  {
    tag: '选择',
    text: '面临两个发展方向，不知如何抉择',
  },
];

export const PRINCIPLES = [
  {
    title: '史实优先',
    desc: '每个案例都有明确典籍出处，可追溯，不虚构、不戏说。',
  },
  {
    title: '落地为要',
    desc: '历史经验完成现代迁移，不生搬硬套古代制度与行为。',
  },
  {
    title: '客观中立',
    desc: '只呈现事实与可复用逻辑，不做道德审判，不灌输价值观。',
  },
  {
    title: '简洁克制',
    desc: '语言直白易懂，不堆砌文言，不做无意义的文学渲染。',
  },
];

export interface FollowUpVariant {
  prompt: string;
  fields: {
    identity: string;
    conflict: string;
    goal: string;
  };
}

export const FOLLOWUP_VARIANTS: FollowUpVariant[] = [
  {
    prompt:
      '为了给你匹配更精准的历史案例和实用建议，麻烦补充以下信息哦：',
    fields: {
      identity: '比如：入职三年的产品经理，直属上级刚换人',
      conflict: '比如：新领导把核心项目交给别人，我被排除在决策之外',
      goal: '比如：保住位置并拿到下一阶段的关键项目',
    },
  },
  {
    prompt: '还差一点关键信息，补充后匹配会更准：',
    fields: {
      identity: '比如：创业者、学生、团队负责人、普通职员',
      conflict: '比如：和合伙人方向不一致，投入还在继续增加',
      goal: '比如：判断继续投入还是尽快止损',
    },
  },
];

export const BLOCK_INFO: Record<
  BlockKind,
  { title: string; label: string; message: string }
> = {
  illegal: {
    title: '无法提供相关建议',
    label: '违规诉求',
    message:
      '抱歉，你的诉求涉及违规内容，我无法提供相关建议。请遵守法律法规，通过合法途径解决问题。',
  },
  crisis: {
    title: '请先确保你的安全',
    label: '心理危机',
    message:
      '非常理解你此刻的痛苦，但历史经验无法解决心理危机。请立刻联系身边的亲友，或打心理援助热线寻求专业帮助，你的安全最重要。',
  },
  politics: {
    title: '该内容不在服务范围内',
    label: '服务范围外',
    message: '抱歉，该内容不在我的服务范围内，无法为你提供相关建议。',
  },
  unclear: {
    title: '先把处境说清楚',
    label: '描述不明',
    message:
      '请描述你当下遇到的具体困境或选择，我会为你匹配对应的历史经验参考。',
  },
};

export const GENERIC_LOGIC: GenericLogicItem[] = [
  {
    title: '先辨势，再定进退',
    text: '历史中的选择很少脱离处境：先判断自己处在“需要借势”还是“已有实位”的阶段，同样一件事，阶段不同，策略完全相反。',
  },
  {
    title: '分清名分与实权',
    text: '名义上的位置不等于实际影响力。先写清楚哪些事你能决定、哪些只能影响、哪些只能接受，再谈去留。',
  },
  {
    title: '等待窗口，而非死等',
    text: '历史转折多发生在对方失误或外部条件变化时。没有窗口时，优先保存实力、积累凭据与同盟，而不是强行摊牌。',
  },
];

export const CRISIS_HOTLINES = [
  { label: '全国统一心理援助热线', value: '12356', note: '24 小时' },
  { label: '北京心理危机研究与干预中心', value: '010-82951332', note: '24 小时' },
];
