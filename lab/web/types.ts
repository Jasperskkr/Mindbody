export type Domain = 'psychology' | 'tcm'
export const kinds = {
  public_health_guidance: '健康教育',
  traditional_text: '传统文献',
  terminology_standard: '术语标准',
  modern_research: '现代研究',
} as const

export interface Hit {
  id: string
  title: string
  matched: string[]
  kind: keyof typeof kinds
}

interface Citation extends Pick<Hit, 'title' | 'kind'> {
  id: string
  version: number
  sourceId: string
  sourceVersion: number
  summary: string
  limit: string
  professionalReview: string
  source: { title: string; publisher: string; locator: string; url: string }
  study: null | {
    authors: string; year: number; doi: string; design: string
    population: string; comparison: string; outcome: string
  }
}

export interface Experiment {
  domains: Record<Domain, {
    first: Hit[]
    reason: string
    query: string | null
    added: Hit[]
    citation: Citation | null
  }>
  status: string
  note: string
  knowledgeHash: string
  searches: number
  topK: Record<Domain, number>
}
