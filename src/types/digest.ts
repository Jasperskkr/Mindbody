// 每日精选（digest）的类型。内容由本地抓取脚本生成，只收录标题/链接/来源/原创导读，不复制正文。
export type DigestCategory = 'psychology' | 'wellness' | 'tcm'

export interface DigestSource {
  id: string
  name: string
  category: DigestCategory
  rssUrl: string
  evidenceLabel: string
  licenseNote: string
}

export interface DigestEntry {
  id: string
  sourceId: string
  sourceName: string
  category: DigestCategory
  title: string
  url: string
  publishedAt: string | null
  /** 原创一句话导读（模板生成），不是原文摘要。 */
  intro: string
  evidenceLabel: string
}

export interface DigestDay {
  schemaVersion: 1
  date: string | null
  generatedAt: string | null
  entries: DigestEntry[]
}
