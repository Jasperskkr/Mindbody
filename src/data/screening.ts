import type { AssessmentScale } from '../types/screening'

const total = { id: 'total', label: '总分', description: '本测评按总分解释。' }

const frequency04 = [
  { value: 0, label: '完全没有' },
  { value: 1, label: '有几天' },
  { value: 2, label: '一半以上的日子' },
  { value: 3, label: '几乎每天' },
]

// GAD-7：Spitzer et al., 2006，免费。7 题，0–21 分。
export const gad7: AssessmentScale = {
  id: 'gad7',
  category: 'screening',
  name: '广泛性焦虑自评（GAD-7）',
  shortName: 'GAD-7',
  instruction: '请回想过去两周，你有多少时间受到以下问题的困扰？',
  recall: '过去两周',
  options: frequency04,
  dimensions: [total],
  resultKind: 'single',
  bands: [
    { min: 0, max: 4, label: '极轻微', guidance: '这个分数区间通常提示近期焦虑相关困扰不明显。继续保持自我关照，按自己的节奏观察即可。' },
    { min: 5, max: 9, label: '轻度', guidance: '这个分数区间提示可能存在轻度焦虑困扰。可以结合每日记录继续观察；如果持续或影响生活，建议与心理健康专业人员聊聊。' },
    { min: 10, max: 14, label: '中度', guidance: '这个分数区间提示可能存在中度焦虑困扰，建议考虑与心理健康专业人员谈谈。' },
    { min: 15, max: 21, label: '重度', guidance: '这个分数区间提示可能存在较明显的焦虑困扰，建议尽快联系心理健康或医疗专业人员获得支持。' },
  ],
  items: [
    { id: 'gad-nervous', text: '感到紧张、焦虑或烦躁', kind: 'likert', dimensionId: 'total' },
    { id: 'gad-worry-control', text: '无法停止或控制担忧', kind: 'likert', dimensionId: 'total' },
    { id: 'gad-worry-much', text: '对各种各样的事情担忧过多', kind: 'likert', dimensionId: 'total' },
    { id: 'gad-relax', text: '很难放松下来', kind: 'likert', dimensionId: 'total' },
    { id: 'gad-restless', text: '由于不安而无法静坐', kind: 'likert', dimensionId: 'total' },
    { id: 'gad-irritable', text: '变得容易烦恼或易被激怒', kind: 'likert', dimensionId: 'total' },
    { id: 'gad-afraid', text: '感到害怕，好像有什么可怕的事情会发生', kind: 'likert', dimensionId: 'total' },
  ],
  reference: {
    title: 'Generalized Anxiety Disorder 7-item (GAD-7) scale',
    authors: 'Spitzer RL, Kroenke K, Williams JBW, Löwe B',
    year: '2006',
    source: 'https://www.phqscreeners.com/',
    licenseNote: 'GAD-7 由 Spitzer 等（2006）开发，公开提供、可免费用于临床与自评，无需付费授权；中文条目为通行译法。',
  },
  disclaimer: 'GAD-7 是自我筛查，不是诊断。分数只反映近两周主观感受，不代表你「患有」任何疾病。',
}

// PHQ-9：Kroenke, Spitzer, Williams, 2001，免费。9 题，0–27 分；第 9 题与自伤相关，需额外关注。
export const phq9: AssessmentScale = {
  id: 'phq9',
  category: 'screening',
  name: '抑郁自评（PHQ-9）',
  shortName: 'PHQ-9',
  instruction: '请回想过去两周，你有多少时间受到以下问题的困扰？',
  recall: '过去两周',
  options: frequency04,
  dimensions: [total],
  resultKind: 'single',
  crisisItemId: 'phq9-selfharm',
  bands: [
    { min: 0, max: 4, label: '极轻微', guidance: '这个分数区间通常提示近期抑郁相关困扰不明显。继续保持自我关照，按自己的节奏观察即可。' },
    { min: 5, max: 9, label: '轻度', guidance: '这个分数区间提示可能存在轻度抑郁困扰。可以结合每日记录继续观察；如果持续或影响生活，建议与心理健康专业人员聊聊。' },
    { min: 10, max: 14, label: '中度', guidance: '这个分数区间提示可能存在中度抑郁困扰，建议考虑与心理健康专业人员谈谈。' },
    { min: 15, max: 19, label: '中重度', guidance: '这个分数区间提示可能存在较明显的抑郁困扰，建议尽快联系心理健康或医疗专业人员。' },
    { min: 20, max: 27, label: '重度', guidance: '这个分数区间提示可能存在明显抑郁困扰，建议尽快联系心理健康或医疗专业人员获得支持。' },
  ],
  items: [
    { id: 'phq9-anhedonia', text: '做事时提不起劲或没有兴趣', kind: 'likert', dimensionId: 'total' },
    { id: 'phq9-depressed', text: '感到心情低落、沮丧或绝望', kind: 'likert', dimensionId: 'total' },
    { id: 'phq9-sleep', text: '入睡困难、睡不安稳或睡眠过多', kind: 'likert', dimensionId: 'total' },
    { id: 'phq9-energy', text: '感觉疲倦或没有活力', kind: 'likert', dimensionId: 'total' },
    { id: 'phq9-appetite', text: '食欲不振或吃得太多', kind: 'likert', dimensionId: 'total' },
    { id: 'phq9-worth', text: '觉得自己很糟，或觉得自己很失败，或让自己、家人失望', kind: 'likert', dimensionId: 'total' },
    { id: 'phq9-concentrate', text: '做事时难以集中注意力，例如阅读或看影视时', kind: 'likert', dimensionId: 'total' },
    { id: 'phq9-psychomotor', text: '动作或说话缓慢到别人能察觉，或相反——烦躁、坐立不安', kind: 'likert', dimensionId: 'total' },
    { id: 'phq9-selfharm', text: '有不如死掉或用某种方式伤害自己的念头', kind: 'likert', dimensionId: 'total' },
  ],
  reference: {
    title: 'Patient Health Questionnaire-9 (PHQ-9)',
    authors: 'Kroenke K, Spitzer RL, Williams JBW',
    year: '2001',
    source: 'https://www.phqscreeners.com/',
    licenseNote: 'PHQ-9 公开提供、可免费用于临床与自评，无需付费授权；中文条目为通行译法。',
  },
  disclaimer: 'PHQ-9 是自我筛查，不是诊断。分数只反映近两周主观感受，不代表你「患有」抑郁症。',
}

const who5Options = [
  { value: 5, label: '一直如此' },
  { value: 4, label: '大部分时间' },
  { value: 3, label: '超过一半时间' },
  { value: 2, label: '少于一半时间' },
  { value: 1, label: '有时候' },
  { value: 0, label: '从来没有' },
]

// WHO-5：世界卫生组织，免费。5 题，原始分 0–25（×4 得 0–100），分数越高幸福感越好。
export const who5: AssessmentScale = {
  id: 'who5',
  category: 'screening',
  name: '主观幸福感自评（WHO-5）',
  shortName: 'WHO-5',
  instruction: '请回想过去两周，以下描述在你身上出现的频率是？',
  recall: '过去两周',
  options: who5Options,
  dimensions: [total],
  resultKind: 'single',
  higherIsBetter: true,
  bands: [
    { min: 0, max: 12, label: '明显偏低', guidance: '原始分落在这一区间提示近期幸福感偏低。若持续情绪低落、失去兴趣，建议与心理健康专业人员谈谈。' },
    { min: 13, max: 17, label: '偏低', guidance: '原始分落在这一区间提示幸福感偏低。可以结合每日记录观察；如果持续或影响生活，建议与专业人员聊聊。' },
    { min: 18, max: 22, label: '尚可', guidance: '原始分落在这一区间提示幸福感总体尚可。继续保持让你感到愉快的节奏。' },
    { min: 23, max: 25, label: '良好', guidance: '原始分落在这一区间提示近期幸福感良好。按自己的节奏继续关照自己。' },
  ],
  items: [
    { id: 'who5-cheerful', text: '我感到愉快、心情舒畅', kind: 'likert', dimensionId: 'total' },
    { id: 'who5-calm', text: '我感到宁静和放松', kind: 'likert', dimensionId: 'total' },
    { id: 'who5-active', text: '我感到精力充沛、富有活力', kind: 'likert', dimensionId: 'total' },
    { id: 'who5-fresh', text: '我醒来时感到神清气爽、休息充分', kind: 'likert', dimensionId: 'total' },
    { id: 'who5-interest', text: '我的日常生活充满了让我感兴趣的事物', kind: 'likert', dimensionId: 'total' },
  ],
  reference: {
    title: 'WHO-5 Well-Being Index',
    authors: 'World Health Organization (WHO)',
    year: '1998',
    source: 'https://www.who.int/',
    licenseNote: 'WHO-5 由世界卫生组织提供，可免费用于筛查与自评；中文条目为通行译法。',
  },
  disclaimer: 'WHO-5 是幸福感自评，不是诊断。低分提示可能需要关注，但不代表你「患有」任何疾病。',
}

export const screeningScales: AssessmentScale[] = [gad7, phq9, who5]
