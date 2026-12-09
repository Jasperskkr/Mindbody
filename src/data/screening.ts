import type { ScreeningScale } from '../types/screening'

// GAD-7 是 Pfizer 公开提供的免费筛查工具（Spitzer et al., 2006），条目为通行中文译法。
// 只做自我筛查，不是诊断；分数提示用于引导求助，不构成临床判断。
export const gad7: ScreeningScale = {
  id: 'gad7',
  name: '广泛性焦虑自评（GAD-7）',
  shortName: 'GAD-7',
  instruction: '请回想过去两周，你有多少时间受到以下问题的困扰？',
  recall: '过去两周',
  items: [
    { id: 'nervous', text: '感到紧张、焦虑或烦躁' },
    { id: 'worry-control', text: '无法停止或控制担忧' },
    { id: 'worry-much', text: '对各种各样的事情担忧过多' },
    { id: 'relax', text: '很难放松下来' },
    { id: 'restless', text: '由于不安而无法静坐' },
    { id: 'irritable', text: '变得容易烦恼或易被激怒' },
    { id: 'afraid', text: '感到害怕，好像有什么可怕的事情会发生' },
  ],
  options: [
    { value: 0, label: '完全没有' },
    { value: 1, label: '有几天' },
    { value: 2, label: '一半以上的日子' },
    { value: 3, label: '几乎每天' },
  ],
  bands: [
    { min: 0, max: 4, label: '极轻微', guidance: '这个分数区间通常提示近期焦虑相关困扰不明显。继续保持自我关照，按自己的节奏观察即可。' },
    { min: 5, max: 9, label: '轻度', guidance: '这个分数区间提示可能存在轻度焦虑困扰。可以结合每日记录继续观察；如果持续或影响生活，建议与心理健康专业人员聊聊。' },
    { min: 10, max: 14, label: '中度', guidance: '这个分数区间提示可能存在中度焦虑困扰，建议考虑与心理健康专业人员谈谈。' },
    { min: 15, max: 21, label: '重度', guidance: '这个分数区间提示可能存在较明显的焦虑困扰，建议尽快联系心理健康或医疗专业人员获得支持。' },
  ],
  reference: {
    title: 'Generalized Anxiety Disorder 7-item (GAD-7) scale',
    authors: 'Spitzer RL, Kroenke K, Williams JBW, Löwe B',
    year: '2006',
    source: 'https://www.phqscreeners.com/',
    licenseNote: 'GAD-7 由 Spitzer 等（2006）开发，公开提供、可免费用于临床与自评，无需付费授权；中文条目为通行译法。',
  },
}

export const screeningScales: ScreeningScale[] = [gad7]
