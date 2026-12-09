import { screeningScales } from '../data/screening'
import type { ScreeningBand, ScreeningInput, ScreeningResponse, ScreeningScale } from '../types/screening'
import { isLocalDateKey } from './date'

export function scaleById(id: string): ScreeningScale | undefined {
  return screeningScales.find((scale) => scale.id === id)
}

/** 计分由程序完成，绝不交给模型或让分数被篡改。 */
export function scoreScale(scale: ScreeningScale, answers: number[]): number {
  return answers.reduce((total, value) => total + value, 0)
}

export function bandFor(scale: ScreeningScale, score: number): ScreeningBand | null {
  return scale.bands.find((band) => score >= band.min && score <= band.max) ?? null
}

export function validateScreeningInput(input: ScreeningInput): { ok: true; value: ScreeningResponse } | { ok: false; message: string } {
  const scale = scaleById(input.scaleId)
  if (!scale) return { ok: false, message: '未知的自评量表，请重新进入。' }
  if (!isLocalDateKey(input.date)) return { ok: false, message: '自评日期不正确。' }
  if (!Array.isArray(input.answers) || input.answers.length !== scale.items.length) return { ok: false, message: '请回答全部问题后再提交。' }
  const valid = scale.options.map((option) => option.value)
  if (input.answers.some((value) => !valid.includes(value))) return { ok: false, message: '答案不在有效范围内，请重新作答。' }
  const timestamp = new Date().toISOString()
  return {
    ok: true,
    value: { scaleId: scale.id, date: input.date, answers: [...input.answers], score: scoreScale(scale, input.answers), createdAt: timestamp, updatedAt: timestamp },
  }
}

/** 读回存储时再次校验，分数必须等于重新计算的结果，防止损坏或篡改被当作有效数据。 */
export function validateScreeningResponse(input: unknown): ScreeningResponse | null {
  if (!input || typeof input !== 'object') return null
  const record = input as ScreeningResponse
  const scale = scaleById(record.scaleId)
  if (!scale || !isLocalDateKey(record.date)) return null
  if (!Array.isArray(record.answers) || record.answers.length !== scale.items.length) return null
  const valid = scale.options.map((option) => option.value)
  if (record.answers.some((value) => !valid.includes(value))) return null
  if (typeof record.score !== 'number' || record.score !== scoreScale(scale, record.answers)) return null
  if (typeof record.createdAt !== 'string' || typeof record.updatedAt !== 'string') return null
  return record
}
