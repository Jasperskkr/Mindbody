<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import StudyDetails from '../../components/StudyDetails.vue'
import { knowledgeCards, knowledgeSources } from '../../utils/insight'
import type { KnowledgeDomain } from '../../types/knowledge'

const labels = {
  public_health_guidance: '健康教育', traditional_text: '传统文献',
  terminology_standard: '术语标准', modern_research: '研究论文',
}
const domains = [
  { id: 'psychology', name: '心理学' }, { id: 'tcm', name: '中医' },
] as const
const tabs = [{ id: 'all', name: '双视角' }, ...domains] as const
const topics = ['睡眠研究', '情绪', '注意力', '作息']
const search = ref('')
const selected = ref<KnowledgeDomain | 'all'>('all')
const expanded = ref('')
const copyFeedback = ref('')

// 浏览只用正式快照，不读个人记录。来源必须同时匹配 ID 和版本。
const library = knowledgeCards.flatMap(card => {
  const source = knowledgeSources.find(s => s.id === card.sourceId && s.version === card.sourceVersion)
  if (!source) return []
  const terms = [card.title, card.content, card.id, card.sourceId, ...card.keywords, labels[card.evidenceType],
    source.title, source.publisher, source.study?.doi, source.study?.authors, source.study?.design]
  return [{ card, source, terms: terms.join(' ').toLowerCase() }]
})
const keyword = computed(() => search.value.trim().toLowerCase())
const groups = computed(() => domains
  .filter(domain => selected.value === 'all' || domain.id === selected.value)
  .map(domain => ({
    ...domain,
    items: library.filter(item => item.card.domain === domain.id && item.terms.includes(keyword.value)),
  })))
const sourceCount = new Set(library.map(item => item.source.id)).size

watch([search, selected], () => { expanded.value = '' })

function toggle(id: string) {
  copyFeedback.value = ''
  expanded.value = expanded.value === id ? '' : id
}
function copySource(id: string, url: string) {
  function done(message: string) {
    if (expanded.value === id) copyFeedback.value = message
  }
  uni.setClipboardData({
    data: url,
    success: () => done('出处链接已复制。'),
    fail: () => done('复制失败，请长按链接手动复制。'),
  })
}
function goHome() { uni.reLaunch({ url: '/pages/index/index' }) }
</script>

<template>
  <view class="mb-page mb-wide">
    <PageHeader title="双视角知识库" icon="digest" @back="goHome">
      {{ library.length }} 张卡 · {{ sourceCount }} 个来源。只在本机检索，不读取你的记录。
    </PageHeader>
    <view class="search-box">
      <input v-model="search" type="text" confirm-type="search" :maxlength="140"
        placeholder="搜索主题、来源或 DOI" aria-label="搜索知识库" />
      <button v-if="search" role="button" tabindex="0" @click="search = ''"
        @keyup.enter.stop.prevent="search = ''" @keydown.space.prevent @keyup.space.stop.prevent="search = ''">清空</button>
    </view>
    <view class="topics" role="group" aria-label="快速查阅">
      <button v-for="topic in topics" :key="topic" role="button" tabindex="0" :aria-pressed="search === topic"
        @click="search = topic" @keyup.enter.stop.prevent="search = topic"
        @keydown.space.prevent @keyup.space.stop.prevent="search = topic">{{ topic }}</button>
    </view>
    <view class="tabs" role="group" aria-label="阅读范围">
      <button v-for="tab in tabs" :key="tab.id" role="button"
        tabindex="0" :class="{ active: selected === tab.id }" :aria-pressed="selected === tab.id"
        @click="selected = tab.id" @keyup.enter.stop.prevent="selected = tab.id"
        @keydown.space.prevent @keyup.space.stop.prevent="selected = tab.id">{{ tab.name }}</button>
    </view>
    <view class="guide">
      <text v-if="keyword === '睡眠研究' && selected === 'all'">对照阅读时，先找出两篇论文的研究对象、对照组和测量指标。哪篇研究测量了心理健康？哪篇比较了两种运动？</text>
      <text v-else>先看材料类型，再看原文和局限。来源核对不等于专业审核。两个领域讨论同一主题，不能据此推导彼此的理论或个人诊断。</text>
    </view>
    <view class="columns" :class="{ single: groups.length === 1 }">
      <view v-for="group in groups" :key="group.id" :class="group.id">
        <text class="group-title" role="heading" aria-level="2">{{ group.name }} · {{ group.items.length }}</text>
        <view v-if="!group.items.length" class="mb-panel mb-muted" role="status">这一领域暂无匹配卡片。可以换个关键词或清空搜索。</view>
        <view v-for="{ card, source } in group.items" :key="card.id" class="mb-panel card">
          <view class="meta">
            <text class="kind">{{ labels[card.evidenceType] }}</text>
            <text>{{ card.professionalReview.status === 'approved' ? '已记录专业审核' : '未经过专业审核' }}</text>
          </view>
          <text class="mb-title" role="heading" aria-level="3">{{ card.title }}</text>
          <text class="body">{{ card.content }}</text>
          <StudyDetails v-if="source.study" :study="source.study" />
          <text class="limits">局限　{{ card.uncertainty }}</text>
          <text class="publisher">{{ source.publisher }}</text>
          <button class="toggle" role="button" tabindex="0" :aria-expanded="expanded === card.id"
            @click="toggle(card.id)" @keyup.enter.stop.prevent="toggle(card.id)"
            @keydown.space.prevent @keyup.space.stop.prevent="toggle(card.id)">
            {{ expanded === card.id ? '收起出处 ↑' : '查看出处与核对记录 ↓' }}
          </button>
          <view v-if="expanded === card.id" class="citation" role="region" :aria-label="card.title + '的出处'">
            <text class="source-title">{{ source.title }}</text>
            <text>定位　{{ card.sourceLocator }}</text>
            <text>来源　{{ source.id }} v{{ source.version }} · {{ source.verification.checkedAt }}</text>
            <text>{{ source.verification.note }}</text>
            <text>卡片　{{ card.id }} v{{ card.version }} · {{ card.review.checkedAt }}</text>
            <text>{{ card.review.scope }}</text>
            <text>专业审核　{{ card.professionalReview.note }}</text>
            <text>授权　{{ source.authorization.note }}</text>
            <text selectable>{{ source.url }}</text>
            <button role="button" tabindex="0" @click="copySource(card.id, source.url)"
              @keyup.enter.stop.prevent="copySource(card.id, source.url)" @keydown.space.prevent
              @keyup.space.stop.prevent="copySource(card.id, source.url)">复制出处链接</button>
            <text v-if="copyFeedback" role="status">{{ copyFeedback }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.search-box, .topics, .tabs, .meta { display: flex; align-items: center; gap: 8px; }
.search-box { background: white; border: 1px solid #cddcd2; border-radius: 14px; padding: 0 4px 0 14px; }
.search-box:focus-within { outline: 2px solid var(--accent); }
.search-box input { flex: 1; min-width: 0; height: 52px; font-size: 16px; }
.topics { flex-wrap: wrap; margin: 8px 0 14px; gap: 4px; }
.topics button { padding: 8px 12px; background: transparent; }
.topics button[aria-pressed="true"] { background: var(--soft); }
.tabs { padding: 4px; background: var(--soft); border-radius: 15px; }
.tabs button { flex: 1; padding-inline: 5px; }
.tabs .active { background: var(--accent); color: white; font-weight: 600; }
.guide { margin: 16px 0; font-size: 14px; color: var(--muted); }
.columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
.columns.single { grid-template-columns: minmax(0, 1fr); }
.group-title { display: block; margin: 6px 0 12px; font-size: 19px; font-weight: 650; }
.meta { justify-content: space-between; font-size: 12px; margin-bottom: 12px; color: var(--muted); }
.kind { padding: 4px 9px; border-radius: 8px; background: #e0f0eb; color: #226354; }
.tcm .kind { background: #f9edd8; color: #835621; }
.body { line-height: 1.85; }
.limits, .publisher, .citation text { display: block; margin: 10px 0; font-size: 14px; color: var(--muted); }
.limits { padding-left: 12px; border-left: 3px solid #dec79e; }
.publisher { padding-top: 12px; border-top: 1px solid var(--line); font-size: 13px; }
.toggle { width: 100%; }
.citation .source-title { font-weight: 600; color: var(--ink); }
@media(max-width: 720px) {
  .columns { grid-template-columns: minmax(0, 1fr); gap: 0; }
  .topics button { font-size: 13px; padding-inline: 7px; }
}
</style>
