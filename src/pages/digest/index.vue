<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import type { DigestCategory, DigestDay, DigestEntry } from '../../types/digest'
import { loadDigest } from '../../services/digest-api'

const digest = ref<DigestDay | null>(null)
const loading = ref(true)
const error = ref('')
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
  copyFeedback.value = ''
  uni.setClipboardData({ data: url, success: () => { copyFeedback.value = '已复制链接，可粘贴到浏览器查看原文。' }, fail: () => { copyFeedback.value = '复制失败，可长按选中链接手动复制。' } })
}
function goHome() { uni.reLaunch({ url: '/pages/index/index' }) }
</script>

<template>
  <view class="digest-page">
    <view class="nav"><button @click="goHome" role="button" tabindex="0" @keyup.enter.stop.prevent="goHome">← 返回首页</button><text class="brand">MindBody</text></view>
    <text class="eyebrow">A LITTLE GOOD READING, EVERY DAY</text>
    <text class="page-title" role="heading" aria-level="1">今日精选</text>
    <text class="intro">每天从经过筛选的公开来源里，挑几条身心健康相关的好内容。只收录标题与链接、附一句导读，<text class="strong">不复制正文</text>，点击链接去原文阅读。</text>

    <view v-if="loading" class="panel" role="status">正在读取今日精选…</view>
    <view v-else-if="error" class="panel error" role="alert"><text>{{ error }}</text><button @click="refresh" role="button" tabindex="0" @keyup.enter.stop.prevent="refresh">重新读取</button></view>
    <view v-else-if="isEmpty" class="panel empty">
      <text class="title">还没有今日精选</text>
      <text class="muted">在本机运行 <text class="code">pnpm digest:fetch</text> 抓取并生成精选后，回到这里刷新即可。内容只保存在本机。</text>
    </view>
    <view v-else>
      <text v-if="digest?.date" class="muted date-line">日期：{{ digest.date }}</text>
      <view v-for="category in categories" :key="category" class="group">
        <template v-if="byCategory[category].length">
          <text class="group-title" role="heading" aria-level="2">{{ categoryLabel[category] }}精选</text>
          <view v-for="entry in byCategory[category]" :key="entry.id" class="entry">
            <text class="entry-title">{{ entry.title }}</text>
            <text class="entry-meta">{{ entry.sourceName }} · {{ entry.evidenceLabel }}<text v-if="entry.publishedAt"> · {{ entry.publishedAt }}</text></text>
            <text class="entry-intro">{{ entry.intro }}</text>
            <view class="entry-actions"><text class="entry-url" selectable>{{ entry.url }}</text><button class="copy" @click="copyLink(entry.url)" role="button" tabindex="0" @keyup.enter.stop.prevent="copyLink(entry.url)">复制链接</button></view>
          </view>
        </template>
      </view>
      <text v-if="copyFeedback" class="feedback" role="status">{{ copyFeedback }}</text>
      <text class="footnote">内容来自公开 RSS 源，仅供科普参考，不构成诊断、治疗或建议；请自行核对原文与来源可信度。</text>
    </view>
  </view>
</template>

<style scoped>
.digest-page { max-width: 760px; margin: 0 auto; padding: calc(24px + env(safe-area-inset-top)) 24px 40px; }
.digest-page button { margin: 0; min-height: 44px; cursor: pointer; padding: 11px 15px; border-radius: 11px; background: #eaf0e1; color: #486343; font-size: 13px; }
.digest-page button::after { border: 0; }
.nav { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 35px; }
.nav button { background: transparent; padding-left: 0; }
.brand { font-size: 22px; font-weight: 650; }
.eyebrow, .page-title, .intro, .title, .muted, .date-line, .group-title, .entry-title, .entry-meta, .entry-intro, .entry-url, .feedback, .footnote { display: block; }
.eyebrow { font-size: 10px; letter-spacing: 1.5px; color: #7b886f; }
.page-title { font-size: 27px; margin: 10px 0; font-weight: 600; }
.intro { font-size: 13px; color: #75806c; margin-bottom: 26px; line-height: 1.8; }
.intro .strong, .code { font-weight: 650; color: #5c6b4f; }
.panel { padding: 24px; border: 1px solid #e0e6d6; border-radius: 20px; background: #fffefa; margin: 0 0 18px; min-width: 0; overflow-wrap: anywhere; }
.title { font-size: 17px; font-weight: 600; margin-bottom: 10px; }
.muted { color: #78836d; font-size: 11px; margin: 8px 0; line-height: 1.8; }
.error { background: #faf0e8; color: #895437; }
.empty { background: #f5f8ef; }
.date-line { margin-bottom: 14px; }
.group { margin-bottom: 22px; }
.group-title { font-size: 15px; font-weight: 600; color: #43563f; margin-bottom: 10px; }
.entry { padding: 16px; border: 1px solid #e7ebdf; border-radius: 14px; background: #fffefa; margin-bottom: 10px; }
.entry-title { font-size: 14px; font-weight: 600; color: #3a4f3b; line-height: 1.5; }
.entry-meta { font-size: 11px; color: #97a087; margin-top: 6px; }
.entry-intro { font-size: 12px; color: #6b7c5a; margin-top: 8px; line-height: 1.7; }
.entry-actions { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
.entry-url { flex: 1; min-width: 0; font-size: 11px; color: #526c47; overflow-wrap: anywhere; }
.copy { flex-shrink: 0; padding: 6px 10px; font-size: 11px; background: #e8efdf; color: #54704a; }
.feedback { padding: 11px; background: #f0f3e8; border-radius: 10px; color: #5a6b50; font-size: 12px; margin-top: 8px; }
.footnote { font-size: 11px; color: #7c8476; margin-top: 16px; line-height: 1.7; }
@media(max-width: 720px) { .digest-page { padding-left: 20px; padding-right: 20px; }.page-title { font-size: 24px; }.panel { padding: 20px; } }
@media(max-width: 360px) { .digest-page { padding-left: 15px; padding-right: 15px; }.page-title { font-size: 21px; }.panel { padding: 16px; } }
</style>
