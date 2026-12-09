// 标准化自评筛查的类型。自评筛查只做「用户作答 + 程序算分 + 转介」，不是诊断。
export interface ScreeningOption {
  value: number
  label: string
}

export interface ScreeningBand {
  min: number
  max: number
  label: string
  guidance: string
}

export interface ScreeningScale {
  id: string
  name: string
  shortName: string
  instruction: string
  /** 量表的回忆时间框架，例如「过去两周」。 */
  recall: string
  items: { id: string; text: string }[]
  options: ScreeningOption[]
  bands: ScreeningBand[]
  reference: { title: string; authors: string; year: string; source: string; licenseNote: string }
}

export interface ScreeningResponse {
  scaleId: string
  date: string // 设备本地日期 YYYY-MM-DD
  answers: number[]
  score: number
  createdAt: string
  updatedAt: string
}

export interface ScreeningInput {
  scaleId: string
  date: string
  answers: number[]
}
