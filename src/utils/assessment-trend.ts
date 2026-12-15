import type { AssessmentResponse, AssessmentScale } from '../types/screening'
import { assessmentMaxScore, computeResult, validateAssessmentResponse } from './screening'

export interface AssessmentScorePoint {
  date: string
  score: number
  bandLabel: string | null
}

export interface AssessmentScoreTrend {
  scaleId: string
  label: string
  unit: '分'
  max: number
  higherIsBetter: boolean
  points: AssessmentScorePoint[]
  count: number
  latest: number | null
  change: number | null
}

/** 仅单分量表可画分数趋势；缺失的日期不补 0，也不生成健康评分。 */
export function buildAssessmentTrend(scale: AssessmentScale, responses: readonly AssessmentResponse[]): AssessmentScoreTrend | null {
  if (scale.resultKind !== 'single') return null
  const seen = new Set<string>()
  const points: AssessmentScorePoint[] = responses.map((response) => {
    const valid = validateAssessmentResponse(response)
    if (!valid || valid.scaleId !== scale.id) throw new Error('无法计算测评趋势：测评记录格式异常或量表不匹配。')
    if (seen.has(valid.date)) throw new Error('无法计算测评趋势：存在同一日期的多条记录。')
    seen.add(valid.date)
    const result = computeResult(scale, valid.answers)
    if (result.score === null) throw new Error('无法计算测评趋势：该测评没有单一分数。')
    return { date: valid.date, score: result.score, bandLabel: result.band?.label ?? null }
  }).sort((a, b) => a.date.localeCompare(b.date))
  const count = points.length
  const latest = count ? points[count - 1].score : null
  return {
    scaleId: scale.id,
    label: scale.shortName,
    unit: '分',
    max: assessmentMaxScore(scale),
    higherIsBetter: scale.higherIsBetter ?? false,
    points,
    count,
    latest,
    change: count >= 2 ? points[count - 1].score - points[0].score : null,
  }
}
