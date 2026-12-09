import type { AssessmentScale } from '../types/screening'

const agree5 = [
  { value: 1, label: '非常不符合' },
  { value: 2, label: '比较不符合' },
  { value: 3, label: '不确定' },
  { value: 4, label: '比较符合' },
  { value: 5, label: '非常符合' },
]

// 大五人格（精简版，基于公开的 IPIP / Mini-IPIP 大五模型）。
// 五个维度各 4 题，反向题已标记；分数越高表示该特质越明显。
export const bigFive: AssessmentScale = {
  id: 'big-five',
  category: 'personality',
  name: '大五人格自评（Big Five）',
  shortName: '大五人格',
  instruction: '请根据你「通常」是怎样的（而不是你希望成为的样子），选择最符合的选项。',
  options: agree5,
  resultKind: 'dimensions',
  dimensions: [
    { id: 'extraversion', label: '外向性', description: '高：健谈、精力充沛、喜欢社交；低：安静、内敛。', lowLabel: '内向', highLabel: '外向' },
    { id: 'agreeableness', label: '宜人性', description: '高：富有同情心、信任他人、乐于合作；低：更务实、直接。', lowLabel: '直接', highLabel: '亲和' },
    { id: 'conscientiousness', label: '尽责性', description: '高：自律、有条理、可靠；低：随性、灵活。', lowLabel: '随性', highLabel: '自律' },
    { id: 'neuroticism', label: '情绪稳定性', description: '高：情绪波动大、易紧张；低：情绪平稳、放松。', lowLabel: '平稳', highLabel: '易波动' },
    { id: 'openness', label: '开放性', description: '高：好奇、有想象力、喜欢新事物；低：务实、传统。', lowLabel: '务实', highLabel: '开放' },
  ],
  items: [
    { id: 'e1', text: '我是聚会中的活跃分子', kind: 'likert', dimensionId: 'extraversion' },
    { id: 'e2', text: '我不太爱说话', kind: 'likert', dimensionId: 'extraversion', reverse: true },
    { id: 'e3', text: '我和别人在一起时很自在', kind: 'likert', dimensionId: 'extraversion' },
    { id: 'e4', text: '我通常待在人群后面', kind: 'likert', dimensionId: 'extraversion', reverse: true },

    { id: 'a1', text: '我同情他人的感受', kind: 'likert', dimensionId: 'agreeableness' },
    { id: 'a2', text: '我对别人的问题不感兴趣', kind: 'likert', dimensionId: 'agreeableness', reverse: true },
    { id: 'a3', text: '我能感受到别人的情绪', kind: 'likert', dimensionId: 'agreeableness' },
    { id: 'a4', text: '我对他人的事不感兴趣', kind: 'likert', dimensionId: 'agreeableness', reverse: true },

    { id: 'c1', text: '我马上把该做的事做完', kind: 'likert', dimensionId: 'conscientiousness' },
    { id: 'c2', text: '我常常忘记把东西放回原处', kind: 'likert', dimensionId: 'conscientiousness', reverse: true },
    { id: 'c3', text: '我喜欢做事有条理', kind: 'likert', dimensionId: 'conscientiousness' },
    { id: 'c4', text: '我常常把事情弄得一团糟', kind: 'likert', dimensionId: 'conscientiousness', reverse: true },

    { id: 'n1', text: '我常常情绪波动', kind: 'likert', dimensionId: 'neuroticism' },
    { id: 'n2', text: '我大部分时间都很放松', kind: 'likert', dimensionId: 'neuroticism', reverse: true },
    { id: 'n3', text: '我容易心烦意乱', kind: 'likert', dimensionId: 'neuroticism' },
    { id: 'n4', text: '我很少感到忧郁', kind: 'likert', dimensionId: 'neuroticism', reverse: true },

    { id: 'o1', text: '我有丰富的想象力', kind: 'likert', dimensionId: 'openness' },
    { id: 'o2', text: '我对抽象概念不感兴趣', kind: 'likert', dimensionId: 'openness', reverse: true },
    { id: 'o3', text: '我很难理解抽象概念', kind: 'likert', dimensionId: 'openness', reverse: true },
    { id: 'o4', text: '我不擅长想象事物', kind: 'likert', dimensionId: 'openness', reverse: true },
  ],
  reference: {
    title: 'International Personality Item Pool / Mini-IPIP（大五人格）',
    authors: 'Donnellan MB, Oswald FL, Baird BM, Lucas RE',
    year: '2006',
    source: 'https://ipip.ori.org/',
    licenseNote: 'IPIP 题库为公开免费使用；此处为精简 20 题参考版（中文通行译法），非临床或人事决策工具。',
  },
  disclaimer: '大五人格是特质自评，描述一般倾向，不是诊断，也不能据此评判优劣。结果会随情境与时间变化。',
}

// MBTI 风格性格探索：基于荣格四维度的原创迫选题，非官方 MBTI 量表。
// 每题选 A 或 B，统计每个维度倾向，拼成四字母组合。
export const mbtiPoleLabels: Record<string, string> = {
  E: '外向', I: '内向', S: '实感', N: '直觉', T: '思考', F: '情感', J: '判断', P: '知觉',
}

export const mbti: AssessmentScale = {
  id: 'mbti',
  category: 'personality',
  name: '性格探索（MBTI 风格）',
  shortName: 'MBTI 风格',
  instruction: '每题选择一个更符合你的选项。没有对错，凭第一反应作答即可。',
  options: [],
  resultKind: 'type',
  dimensions: [
    { id: 'ei', label: '精力来源', description: '外向（E）：从人际互动中获得能量；内向（I）：从独处中获得能量。', poles: ['E', 'I'] },
    { id: 'sn', label: '获取信息', description: '实感（S）：关注具体事实与细节；直觉（N）：关注可能性与整体联系。', poles: ['S', 'N'] },
    { id: 'tf', label: '做决定', description: '思考（T）：偏重逻辑与客观；情感（F）：偏重感受与和谐。', poles: ['T', 'F'] },
    { id: 'jp', label: '生活方式', description: '判断（J）：喜欢计划与确定；知觉（P）：喜欢灵活与开放。', poles: ['J', 'P'] },
  ],
  items: [
    { id: 'ei1', text: '在聚会中，你通常更倾向于？', kind: 'choice', dimensionId: 'ei', choice: { a: '主动结识新朋友', b: '和少数熟悉的人待在一起' } },
    { id: 'ei2', text: '你更常通过哪种方式整理思路？', kind: 'choice', dimensionId: 'ei', choice: { a: '与人交谈', b: '独自思考' } },
    { id: 'ei3', text: '哪种情况更贴近你？', kind: 'choice', dimensionId: 'ei', choice: { a: '独处太久会感到没劲', b: '长时间社交后需要独处恢复' } },
    { id: 'ei4', text: '你更倾向于？', kind: 'choice', dimensionId: 'ei', choice: { a: '先行动、再思考', b: '先思考、再行动' } },

    { id: 'sn1', text: '你更关注？', kind: 'choice', dimensionId: 'sn', choice: { a: '具体的事实和细节', b: '事情背后的可能性和联系' } },
    { id: 'sn2', text: '你更相信？', kind: 'choice', dimensionId: 'sn', choice: { a: '亲身经历', b: '直觉和想象' } },
    { id: 'sn3', text: '你更喜欢？', kind: 'choice', dimensionId: 'sn', choice: { a: '经过验证、按部就班的做法', b: '尝试有创意的新方法' } },
    { id: 'sn4', text: '你更关注？', kind: 'choice', dimensionId: 'sn', choice: { a: '当下', b: '未来' } },

    { id: 'tf1', text: '做决定时，你更看重？', kind: 'choice', dimensionId: 'tf', choice: { a: '逻辑和一致性', b: '他人的感受与和谐' } },
    { id: 'tf2', text: '你更重视？', kind: 'choice', dimensionId: 'tf', choice: { a: '公正客观', b: '体贴同情' } },
    { id: 'tf3', text: '在分歧中，你倾向于？', kind: 'choice', dimensionId: 'tf', choice: { a: '指出逻辑上的漏洞', b: '照顾关系和氛围' } },
    { id: 'tf4', text: '你认为？', kind: 'choice', dimensionId: 'tf', choice: { a: '对错比人情更重要', b: '和谐比输赢更重要' } },

    { id: 'jp1', text: '你更喜欢？', kind: 'choice', dimensionId: 'jp', choice: { a: '提前做好计划', b: '保持灵活、见机行事' } },
    { id: 'jp2', text: '面对任务，你习惯？', kind: 'choice', dimensionId: 'jp', choice: { a: '尽早完成', b: '到最后期限前完成' } },
    { id: 'jp3', text: '你更喜欢？', kind: 'choice', dimensionId: 'jp', choice: { a: '明确的安排和收尾', b: '保留更多开放的选择' } },
    { id: 'jp4', text: '哪种更让你安心？', kind: 'choice', dimensionId: 'jp', choice: { a: '做出决定后', b: '保留更多可能性' } },
  ],
  reference: {
    title: 'MBTI 风格四维度（基于荣格心理类型）',
    authors: '原创迫选条目（参考荣格心理类型框架）',
    year: '2026',
    source: '自编参考条目（非官方 MBTI 量表）',
    licenseNote: '官方 MBTI 量表为专有工具；此处为原创、非官方的四维度自我探索，仅供娱乐与自我认识参考。',
  },
  disclaimer: '这是性格自我探索（风格参考），不是官方 MBTI，也不是心理测量或诊断。性格倾向无好坏之分，结果会随情境变化，不能用于人事或临床决策。',
}

export const personalityScales: AssessmentScale[] = [bigFive, mbti]
