import type { AssessmentCategory, AssessmentScale } from '../types/screening'
import { screeningScales } from './screening'
import { constitutionScales } from './constitution'
import { personalityScales } from './personality'

export const assessmentScales: AssessmentScale[] = [...screeningScales, ...constitutionScales, ...personalityScales]

export const categoryLabel: Record<AssessmentCategory, string> = {
  screening: '状态筛查',
  constitution: '中医体质',
  personality: '性格探索',
}

export const categoryNote: Record<AssessmentCategory, string> = {
  screening: '自评筛查，非诊断；分数提示用于引导关注与求助。',
  constitution: '体质辨识仅供参考，非诊断，不据此辨证开方。',
  personality: '性格自我探索，非心理测量、非临床结论。',
}
