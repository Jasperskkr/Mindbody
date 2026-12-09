// 测评中心（自评）的类型。所有测评只做「用户作答 + 程序计分 + 参考/转介」，不是诊断。
export type AssessmentCategory = 'screening' | 'constitution' | 'personality'
export type AssessmentItemKind = 'likert' | 'choice'
export type AssessmentResultKind = 'single' | 'dimensions' | 'type'

export interface AssessmentOption { value: number; label: string }
export interface AssessmentBand { min: number; max: number; label: string; guidance: string }

export interface AssessmentItem {
  id: string
  text: string
  kind: AssessmentItemKind
  dimensionId: string
  /** likert 反向计分（例如大五人格的反向题）。 */
  reverse?: boolean
  /** choice 型题目的两个选项：a 对应维度第一个 pole，b 对应第二个。 */
  choice?: { a: string; b: string }
}

export interface AssessmentDimension {
  id: string
  label: string
  description: string
  /** choice 型维度的两个端点，如 MBTI 的 ['E', 'I']。 */
  poles?: [string, string]
  /** likert 维度的高/低分含义（如大五人格）。 */
  lowLabel?: string
  highLabel?: string
}

export interface AssessmentScale {
  id: string
  category: AssessmentCategory
  name: string
  shortName: string
  instruction: string
  recall?: string
  items: AssessmentItem[]
  options: AssessmentOption[]
  dimensions: AssessmentDimension[]
  resultKind: AssessmentResultKind
  bands?: AssessmentBand[]
  /** 单分是否「越高越好」（如 WHO-5 幸福感）。默认 false（越高越需关注）。 */
  higherIsBetter?: boolean
  /** 多维度是否按「转化分」计（如中医体质 0–100）。 */
  transform?: boolean
  /** 危机提示对应的题目 id（如 PHQ-9 第 9 题）。 */
  crisisItemId?: string
  reference: { title: string; authors: string; year: string; source: string; licenseNote: string }
  disclaimer: string
}

export interface AssessmentResponse {
  scaleId: string
  date: string // 设备本地日期 YYYY-MM-DD
  answers: number[] // likert：选项值；choice：0=a、1=b
  createdAt: string
  updatedAt: string
}

export interface AssessmentInput {
  scaleId: string
  date: string
  answers: number[]
}

export interface DimensionScore {
  dimensionId: string
  label: string
  raw: number
  count: number
  /** 转化分（0–100）或 null。 */
  normalized: number | null
  /** choice 型维度胜出的 pole。 */
  pole: string | null
}

export interface AssessmentResult {
  kind: AssessmentResultKind
  score: number | null
  band: AssessmentBand | null
  dimensions: DimensionScore[]
  type: string | null
  crisis: boolean
  higherIsBetter: boolean
}
