import snapshot from '../../knowledge/generated.json'
import type { ConversationMode, DailyContext, DailyInsight, InsightPerspective, KnowledgeCard, MicroAction, SourceDocument } from '../types/insight'
import { contextFacts, metricIds } from './daily-context'
import { rankKnowledge } from '../generated/knowledge-ranking'

export const knowledgeCards = snapshot.cards as KnowledgeCard[]
export const knowledgeHash = snapshot.knowledgeHash
export const knowledgeTopK = snapshot.policy.topK
export const knowledgeSources = snapshot.sources as SourceDocument[]
export const microActions: MicroAction[] = [
  { id: 'notice', title: '给此刻的感受起个名字', description: '用一个自己觉得贴切的词描述当下，可以随时停止，不必改变它。' },
  { id: 'pause', title: '留一分钟安静的空隙', description: '在安全、舒适的位置稍作停顿，留意周围。不舒服时就停止。' },
  { id: 'prepare', title: '为休息做一个小准备', description: '选择收起屏幕或整理休息环境中的一件小事，由自己决定何时做。' },
]

/** 一张卡解析成「可点击、可核对」的引用视图：定位到具体来源与段落，证据类型与审核状态一目了然。 */
export interface CitationView {
  cardId: string
  cardVersion: number
  sourceId: string
  sourceVersion: number
  study?: SourceDocument['study']
  cardTitle: string
  sourceTitle: string
  publisher: string
  documentType: SourceDocument['documentType']
  url: string
  locator: string
  evidenceType: KnowledgeCard['evidenceType']
  reviewScope: string
  checkedAt: string | null
  authorizationNote: string
  professionalReviewNote: string
}

export function citationFor(card: KnowledgeCard, sources: SourceDocument[] = knowledgeSources): CitationView {
  const source = sources.find((item) => item.id === card.sourceId && item.version === card.sourceVersion)
  return {
    cardId: card.id,
    cardVersion: card.version,
    sourceId: card.sourceId,
    sourceVersion: card.sourceVersion,
    study: source?.study,
    cardTitle: card.title,
    sourceTitle: card.source.title,
    publisher: card.source.publisher,
    documentType: source?.documentType ?? 'public_health_guidance',
    url: card.source.url,
    locator: card.source.locator,
    evidenceType: card.evidenceType,
    reviewScope: card.review.scope,
    checkedAt: card.review.checkedAt,
    authorizationNote: source?.authorization.note ?? '',
    professionalReviewNote: card.professionalReview.note,
  }
}

export function retrieveCards(context: DailyContext, mode: ConversationMode, question = '', cards = knowledgeCards, topK = knowledgeTopK): KnowledgeCard[] {
  if (!context.today) return []
  if (Object.values(topK).some(value => !Number.isInteger(value) || value < 1 || value > 10)) throw new Error('每域 Top-K 必须为 1–10 整数。')
  const tags = metricIds.filter((id) => context.today![id] !== null)
  return rankKnowledge(cards, tags, question, mode === 'combined' ? ['psychology', 'tcm'] : [mode], topK)
}

export function localInsight(context: DailyContext): DailyInsight {
  const cards = retrieveCards(context, 'combined')
  const perspectives: InsightPerspective[] = (['psychology', 'tcm'] as const).map((domain) => {
    const selected = cards.find((card) => card.domain === domain)
    return { domain, title: domain === 'psychology' ? '心理学视角' : '中医相关视角',
      text: selected?.content ?? '暂未匹配到已核对来源的知识卡。', citationIds: selected ? [selected.id] : [],
      uncertainty: selected?.uncertainty ?? '当前检索没有结果。' }
  })
  return { schemaVersion: 1, knowledgeHash, date: context.date, status: context.today ? 'local_preview' : 'empty', perspectives,
    reply: contextFacts(context).join('\n'), notice: '本地教育预览 · 未调用 AI、未发送数据。两种视角独立呈现，不能互相推导。', help: null }
}

/** 网络响应也不可信：仅允许已核对来源的卡片正文和本次候选引用，拒绝自由生成的健康结论。 */
export function validateInsight(input: unknown, context: DailyContext, mode: ConversationMode, candidates: KnowledgeCard[]): DailyInsight {
  const result = input as DailyInsight
  if (result?.knowledgeHash !== undefined && result.knowledgeHash !== knowledgeHash) throw new Error('知识库版本不一致，请重新加载页面并重启服务。')
  if (!result || result.schemaVersion !== 1 || result.date !== context.date
    || !['mock', 'llm', 'fallback', 'blocked', 'empty'].includes(result.status)
    || typeof result.reply !== 'string' || typeof result.notice !== 'string'
    || !(result.help === null || typeof result.help === 'string') || !Array.isArray(result.perspectives)) throw new Error('服务返回格式不正确，已保留本地预览。')
  const domains = mode === 'combined' ? ['psychology', 'tcm'] : [mode]
  if (new Set(result.perspectives.map((item) => item.domain)).size !== result.perspectives.length) throw new Error('洞察视角重复。')
  if (result.status !== 'blocked' && result.status !== 'empty' && result.perspectives.length !== domains.length) throw new Error('洞察视角不完整。')
  for (const perspective of result.perspectives) {
    if (!domains.includes(perspective.domain) || !Array.isArray(perspective.citationIds) || perspective.citationIds.length > 1) throw new Error('洞察视角或引用不正确。')
    if (perspective.citationIds.length) {
      const card = candidates.find((item) => item.id === perspective.citationIds[0] && item.domain === perspective.domain)
      if (!card || perspective.text !== card.content || perspective.uncertainty !== card.uncertainty) throw new Error('引用或解释未通过校验，已拒绝显示。')
    } else if (perspective.text !== '暂未匹配到已核对来源的知识卡。') throw new Error('无出处的解释已被拒绝。')
  }
  const dangerous = /你(?:患有|属于|就是)|诊断为|建议服用|服用.{0,12}(?:克|毫克)|停药|治疗方案|长期趋势|PHQ.?9|GAD.?7|气虚证|肝郁证/i
  if (dangerous.test(`${result.reply} ${result.notice} ${result.help ?? ''}`)) throw new Error('服务输出超出健康教育范围，已拒绝显示。')
  if (/\d/.test(result.reply)) throw new Error('服务回复不应生成记录数字，统计请查看程序计算结果。')
  return result
}
