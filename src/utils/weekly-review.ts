import type { DailyRecord, TrendMetricId } from '../types/health'
import type { AssessmentResponse } from '../types/screening'
import { assessmentScales } from '../data/assessments'
import { buildHealthTrends } from './trend-analysis'
import { buildAssessmentTrend, type AssessmentScoreTrend } from './assessment-trend'
import { assessmentSummary, computeResult, validateAssessmentResponse } from './screening'
import { getLocalDateKey } from './date'

export interface WeeklyMetric {
  id: TrendMetricId
  label: string
  unit: string
  direction: string
  count: number
  average: number | null
  first: number | null
  last: number | null
  change: number | null
}

export interface WeeklyAssessmentRecord {
  date: string
  scaleId: string
  scaleName: string
  summary: string
}

export interface WeeklyReview {
  startDate: string
  endDate: string
  days: 7
  recordCount: number
  recordedDates: string[]
  missingDates: string[]
  metrics: WeeklyMetric[]
  trends: AssessmentScoreTrend[]
  assessments: WeeklyAssessmentRecord[]
  assessmentCount: number
  crisis: boolean
  empty: boolean
}

/** 纯函数：汇总最近 7 天记录与自评。缺失不补 0，单周变化不称作长期趋势，也不解释原因。 */
export function buildWeeklyReview(
  records: readonly DailyRecord[],
  responsesByScale: Record<string, readonly AssessmentResponse[]>,
  date = getLocalDateKey(),
): WeeklyReview {
  const calendar = buildHealthTrends(records, 7, date)
  const calendarDates = calendar.series[0]?.points.map((point) => point.date) ?? []
  const recordedDates = records
    .map((record) => record.date)
    .filter((recordDate) => recordDate >= calendar.startDate && recordDate <= date)
    .sort()
  const missingDates = calendarDates.filter((calendarDate) => !recordedDates.includes(calendarDate))
  const metrics: WeeklyMetric[] = calendar.series.map((series) => {
    const filled = series.points.flatMap((point) => point.value === null ? [] : [point.value])
    const first = filled[0] ?? null
    const last = filled[filled.length - 1] ?? null
    return {
      id: series.id,
      label: series.label,
      unit: series.unit,
      direction: series.direction,
      count: series.count,
      average: series.average,
      first,
      last,
      change: filled.length < 2 ? null : last! - first!,
    }
  })

  const trends: AssessmentScoreTrend[] = []
  const assessments: WeeklyAssessmentRecord[] = []
  let crisis = false
  for (const scale of assessmentScales) {
    const validResponses: AssessmentResponse[] = []
    for (const response of responsesByScale[scale.id] ?? []) {
      const valid = validateAssessmentResponse(response)
      if (!valid || valid.scaleId !== scale.id) throw new Error('无法计算每周回顾：测评记录格式异常。')
      validResponses.push(valid)
    }
    const inWindow = validResponses
      .filter((response) => response.date >= calendar.startDate && response.date <= date)
      .sort((a, b) => a.date.localeCompare(b.date))
    for (const response of inWindow) {
      const result = computeResult(scale, response.answers)
      if (result.crisis) crisis = true
      assessments.push({ date: response.date, scaleId: scale.id, scaleName: scale.name, summary: assessmentSummary(scale, response.answers) })
    }
    if (inWindow.length && scale.resultKind === 'single') {
      const trend = buildAssessmentTrend(scale, inWindow)
      if (trend) trends.push(trend)
    }
  }
  assessments.sort((a, b) => a.date.localeCompare(b.date) || a.scaleId.localeCompare(b.scaleId))

  return {
    startDate: calendar.startDate,
    endDate: date,
    days: 7,
    recordCount: calendar.recordCount,
    recordedDates,
    missingDates,
    metrics,
    trends,
    assessments,
    assessmentCount: assessments.length,
    crisis,
    empty: calendar.recordCount === 0 && assessments.length === 0,
  }
}

/** 把四个指标转换成可读的句子，保留缺失与单日样本的边界。 */
export function weeklyMetricFacts(review: WeeklyReview): string[] {
  return review.metrics.map((metric) => {
    if (metric.count === 0) return `${metric.label}：本周未填写。`
    const average = metric.average === null ? '平均暂无' : `平均 ${metric.average.toFixed(1)} ${metric.unit}`
    const change = metric.count < 2
      ? '仅填写 1 天，暂不比较变化。'
      : `首末差 ${metric.change! > 0 ? '+' : ''}${metric.change!.toFixed(1)} ${metric.unit}。`
    return `${metric.label}：本周填写 ${metric.count} / 7 天，${average}；${change}单周变化不是长期趋势，也不能说明原因。`
  })
}
