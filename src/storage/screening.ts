import type { AssessmentInput, AssessmentResponse } from '../types/screening'
import { validateAssessmentInput, validateAssessmentResponse } from '../utils/screening'

const PREFIX = 'mindbody:screening:v1:'

export class ScreeningStorageError extends Error {
  constructor(
    public readonly code: 'INVALID_RECORD' | 'READ_FAILED' | 'WRITE_FAILED' | 'CORRUPT_RECORD',
    message: string,
  ) {
    super(message)
    this.name = 'ScreeningStorageError'
  }
}

function storageKey(scaleId: string, date: string): string {
  return `${PREFIX}${scaleId}:${date}`
}

async function storageKeys(): Promise<string[]> {
  return new Promise<string[]>((resolve, reject) => {
    uni.getStorageInfo({ success: (result) => resolve(result.keys), fail: reject })
  }).catch(() => { throw new ScreeningStorageError('READ_FAILED', '读取本地测评失败，请重试。') })
}

async function readStored(scaleId: string, date: string): Promise<AssessmentResponse> {
  const raw = await new Promise<unknown>((resolve, reject) => {
    uni.getStorage({ key: storageKey(scaleId, date), success: (result) => resolve(result.data), fail: reject })
  }).catch(() => { throw new ScreeningStorageError('READ_FAILED', `${date}：读取本地测评失败，请重试。`) })
  try {
    if (typeof raw !== 'string') throw new Error()
    const envelope = JSON.parse(raw)
    if (envelope?.version !== 1) throw new Error()
    const response = validateAssessmentResponse(envelope.response)
    if (!response || response.scaleId !== scaleId || response.date !== date) throw new Error()
    return response
  } catch {
    throw new ScreeningStorageError('CORRUPT_RECORD', `${date}：本地测评格式异常，原数据未改动。`)
  }
}

export async function loadAssessment(scaleId: string, date: string): Promise<AssessmentResponse | null> {
  const key = storageKey(scaleId, date)
  if (!(await storageKeys()).includes(key)) return null
  return readStored(scaleId, date)
}

export async function saveAssessment(input: AssessmentInput): Promise<AssessmentResponse> {
  const result = validateAssessmentInput(input)
  if (!result.ok) throw new ScreeningStorageError('INVALID_RECORD', result.message)
  const existing = await loadAssessment(result.value.scaleId, result.value.date)
  const response: AssessmentResponse = { ...result.value, createdAt: existing?.createdAt ?? result.value.createdAt, updatedAt: new Date().toISOString() }
  await new Promise<void>((resolve, reject) => {
    uni.setStorage({
      key: storageKey(response.scaleId, response.date),
      data: JSON.stringify({ version: 1, response }),
      success: () => resolve(),
      fail: () => reject(new Error()),
    })
  }).catch(() => { throw new ScreeningStorageError('WRITE_FAILED', '保存测评失败，请检查本地存储空间后重试。') })
  return response
}

export async function listAssessments(scaleId: string): Promise<AssessmentResponse[]> {
  const prefix = `${PREFIX}${scaleId}:`
  const dates = (await storageKeys()).filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length)).sort().reverse()
  return Promise.all(dates.map((date) => readStored(scaleId, date)))
}
