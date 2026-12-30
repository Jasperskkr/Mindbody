<script setup lang="ts">
import PageHeader from '../../components/PageHeader.vue'
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import type { DigestCategory, DigestDay, DigestEntry } from '../../types/digest'
import { loadDigest } from '../../services/digest-api'

const digest = ref<DigestDay | null>(null)
const loading = ref(true)
const error = ref('')
const copiedUrl = ref('')
const copyFeedback = ref('')

const categoryLabel: Record<DigestCategory, string> = { psychology: '心理', wellness: '健康', tcm: '中医' }
const categories: DigestCategory[] = ['psychology', 'wellness', 'tcm']

const byCategory = computed(() => {
  const map: Record<DigestCategory, DigestEntry[]> = { psychology: [], wellness: [], tcm: [] }
  for (const entry of digest.value?.entries ?? []) map[entry.category]?.push(entry)
  return map
})
const isEmpty = computed(() => !loading.value && !error.value && (!digest.value?.entries || digest.value.entries.length === 0))

let revision = 0

async function refresh() {
  const current = ++revision
  loading.value = true
  error.value = ''
  copiedUrl.value = ''
  digest.value = null
  try {
    const next = await loadDigest()
    if (current === revision) digest.value = next
  } catch (reason) {
    if (current === revision) error.value = reason instanceof Error ? reason.message : '读取每日精选失败，请重试。'
  } finally {
    if (current === revision) loading.value = false
  }
}
onShow(() => { void refresh() })

function copyLink(url: string) {
  copiedUrl.value = url
  copyFeedback.value = ''
  function showFeedback(message: string) {
    if (copiedUrl.value === url) copyFeedback.value = message
  }
  uni.setClipboardData({
    data: url,
    success: () => showFeedback('已复制链接，可粘贴到浏览器查看原文。'),
    fail: () => showFeedback('复制失败，可长按选中链接手动复制。'),
  })
}

function goHome() { uni.reLaunch({ url: '/pages/index/index' }) }
</script>

<template>
  <view class="digest-page mb-page">
    <PageHeader title="今日精选" icon="digest" @back="goHome">来自公开来源的标题和导读。复制链接后，在浏览器中阅读原文。</PageHeader>
    <view v-if="loading" class="mb-panel" role="status">正在读取今日精选…</view>
    <view v-else-if="error" class="mb-panel error" role="alert"><text>{{ error }}</text><button @click="refresh" role="button" tabindex="0" @keyup.enter.stop.prevent="refresh" @keydown.space.prevent @keyup.space.stop.prevent="refresh">重新读取</button></view>
    <view v-else-if="isEmpty" class="mb-panel empty">
      <text class="mb-title">还没有今日精选</text>
      <text class="mb-muted">在本机运行 <text class="code">pnpm digest:fetch</text> 抓取并生成精选后，回到这里刷新即可。内容只保存在本机。</text>
      <button role="button" tabindex="0" @click="refresh" @keyup.enter.stop.prevent="refresh" @keydown.space.prevent @keyup.space.stop.prevent="refresh">重新读取</button>
    </view>
    <view v-else>
      <text v-if="digest?.date" class="mb-muted date-line">日期：{{ digest.date }}</text>
      <view v-for="category in categories" :key="category" class="group">
        <template v-if="byCategory[category].length">
          <text class="group-title" role="heading" aria-level="2">{{ categoryLabel[category] }}精选</text>
          <view v-for="entry in byCategory[category]" :key="entry.id" class="mb-panel entry">
            <text class="entry-title">{{ entry.title }}</text>
            <text class="entry-meta">{{ entry.sourceName }} · {{ entry.evidenceLabel }}<text v-if="entry.publishedAt"> · {{ entry.publishedAt }}</text></text>
            <text class="entry-intro">{{ entry.intro }}</text>
            <view class="entry-actions"><text class="entry-url" selectable>{{ entry.url }}</text><button class="copy" @click="copyLink(entry.url)" role="button" tabindex="0" @keyup.enter.stop.prevent="copyLink(entry.url)" @keydown.space.prevent @keyup.space.stop.prevent="copyLink(entry.url)">复制链接</button></view>
            <text v-if="copiedUrl === entry.url && copyFeedback" class="feedback" role="status">{{ copyFeedback }}</text>
          </view>
        </template>
      </view>
      <text class="footnote">内容来自公开 RSS 源，仅供科普参考，不构成诊断、治疗或建议；请自行核对原文与来源可信度。</text>
    </view>
  </view>
</template>

<style scoped>
.date-line, .group-title, .entry-title, .entry-meta, .entry-intro, .entry-url, .feedback, .footnote { display: block; }
.code { font-weight: 650; color: #5c6b4f; }
.error { background: #faf0e8; color: #895437; }
.empty { background: #f5f8ef; }
.date-line { margin-bottom: 14px; }
.group { margin-bottom: 22px; }
.group-title { font-size: 15px; font-weight: 600; color: #43563f; margin-bottom: 10px; }
.entry-title { font-size: 14px; font-weight: 600; color: #3a4f3b; line-height: 1.5; }
.entry-meta { font-size: 13px; color: var(--muted); margin-top: 6px; }
.entry-intro { font-size: 13px; color: var(--muted); margin-top: 8px; line-height: 1.7; }
.entry-actions { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
.entry-url { flex: 1; min-width: 0; font-size: 13px; color: #526c47; overflow-wrap: anywhere; }
.copy { flex-shrink: 0; padding: 6px 10px; font-size: 13px; background: #e8efdf; color: #54704a; }
.feedback { padding: 11px; background: #f0f3e8; border-radius: 10px; color: #5a6b50; font-size: 13px; margin-top: 8px; }
.footnote { font-size: 13px; color: var(--muted); margin-top: 16px; line-height: 1.7; }
</style>
