import { assessmentScales } from '../data/assessments'
import type { AssessmentBand, AssessmentInput, AssessmentResponse, AssessmentResult, AssessmentScale, DimensionScore } from '../types/screening'
import { isLocalDateKey } from './date'

export function scaleById(id: string): AssessmentScale | undefined {
  return assessmentScales.find((scale) => scale.id === id)
}

function optionRange(scale: AssessmentScale): { min: number; max: number } | null {
  if (!scale.options.length) return null
  const values = scale.options.map((option) => option.value)
  return { min: Math.min(...values), max: Math.max(...values) }
}

function reverseLikert(scale: AssessmentScale, value: number): number {
  const range = optionRange(scale)
  if (!range) return value
  return range.max - value + range.min
}

function findBand(scale: AssessmentScale, score: number): AssessmentBand | null {
  return scale.bands?.find((band) => score >= band.min && score <= band.max) ?? null
}

/** 计分由程序完成，绝不交给模型；读回存储时也会重新计算。 */
export function computeResult(scale: AssessmentScale, answers: number[]): AssessmentResult {
  const higherIsBetter = scale.higherIsBetter ?? false
  const crisis = !!scale.crisisItemId && (() => {
    const index = scale.items.findIndex((item) => item.id === scale.crisisItemId)
    return index >= 0 && (answers[index] ?? 0) > 0
  })()

  if (scale.resultKind === 'single') {
    let score = 0
    scale.items.forEach((item, index) => {
      const value = answers[index] ?? 0
      score += item.reverse ? reverseLikert(scale, value) : value
    })
    return { kind: 'single', score, band: findBand(scale, score), dimensions: [], type: null, crisis, higherIsBetter }
  }

  if (scale.resultKind === 'type') {
    const dimensions: DimensionScore[] = scale.dimensions.map((dimension) => {
      const [poleA, poleB] = dimension.poles ?? ['A', 'B']
      let countA = 0, countB = 0, count = 0
      scale.items.forEach((item, index) => {
        if (item.dimensionId !== dimension.id) return
        count += 1
        if (answers[index] === 1) countB += 1
        else countA += 1
      })
      return { dimensionId: dimension.id, label: dimension.label, raw: countA, count, normalized: null, pole: countA >= countB ? poleA : poleB }
    })
    return { kind: 'type', score: null, band: null, dimensions, type: dimensions.map((dimension) => dimension.pole).join(''), crisis, higherIsBetter }
  }

  const dimensions: DimensionScore[] = scale.dimensions.map((dimension) => {
    let raw = 0, count = 0
    scale.items.forEach((item, index) => {
      if (item.dimensionId !== dimension.id) return
      count += 1
      const value = answers[index] ?? 0
      raw += item.reverse ? reverseLikert(scale, value) : value
    })
    let normalized: number | null = null
    if (scale.transform && count > 0) {
      const min = scale.options[0]?.value ?? 1
      const max = scale.options[scale.options.length - 1]?.value ?? 5
      normalized = Math.round(((raw - count * min) / (count * (max - min))) * 100)
    }
    return { dimensionId: dimension.id, label: dimension.label, raw, count, normalized, pole: null }
  })
  return { kind: 'dimensions', score: null, band: null, dimensions, type: null, crisis, higherIsBetter }
}

/** 单分量表的满分（选项最大值 × 题目数）；用于图表刻度和结果展示。 */
export function assessmentMaxScore(scale: AssessmentScale): number {
  const range = optionRange(scale)
  if (!range) return 0
  return range.max * scale.items.length
}

/** 把一条测评结果浓缩成一行文字，供历史列表与每周回顾复用。 */
export function resultSummary(result: AssessmentResult): string {
  if (result.kind === 'single') return `${result.score ?? '—'} 分${result.band ? ` · ${result.band.label}` : ''}`
  if (result.kind === 'type') return result.type ?? ''
  const top = [...result.dimensions].sort((a, b) => (b.normalized ?? b.raw) - (a.normalized ?? a.raw))[0]
  if (!top) return '暂无结果'
  return `${top.label} ${top.normalized !== null ? `${top.normalized} 分` : top.raw}`
}

export function assessmentSummary(scale: AssessmentScale, answers: number[]): string {
  return resultSummary(computeResult(scale, answers))
}

export function validAnswer(scale: AssessmentScale, value: number, index: number): boolean {
  const item = scale.items[index]
  if (!item) return false
  if (item.kind === 'choice') return value === 0 || value === 1
  return scale.options.some((option) => option.value === value)
}

export function validateAssessmentInput(input: AssessmentInput): { ok: true; value: AssessmentResponse } | { ok: false; message: string } {
  const scale = scaleById(input.scaleId)
  if (!scale) return { ok: false, message: '未知的测评，请重新进入。' }
  if (!isLocalDateKey(input.date)) return { ok: false, message: '测评日期不正确。' }
  if (!Array.isArray(input.answers) || input.answers.length !== scale.items.length) return { ok: false, message: '请回答全部题目后再提交。' }
  if (input.answers.some((value, index) => !validAnswer(scale, value, index))) return { ok: false, message: '答案不在有效范围内，请重新作答。' }
  const timestamp = new Date().toISOString()
  return { ok: true, value: { scaleId: scale.id, date: input.date, answers: [...input.answers], createdAt: timestamp, updatedAt: timestamp } }
}

/** 读回存储时再次校验答案合法性；分数不落盘，展示时按当前量表定义重新计算。 */
export function validateAssessmentResponse(input: unknown): AssessmentResponse | null {
  if (!input || typeof input !== 'object') return null
  const record = input as AssessmentResponse
  const scale = scaleById(record.scaleId)
  if (!scale || !isLocalDateKey(record.date)) return null
  if (!Array.isArray(record.answers) || record.answers.length !== scale.items.length) return null
  if (record.answers.some((value, index) => !validAnswer(scale, value, index))) return null
  if (typeof record.createdAt !== 'string' || typeof record.updatedAt !== 'string') return null
  return record
}
