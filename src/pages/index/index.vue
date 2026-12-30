<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import type { DailyRecord } from '../../types/health'
import { loadDailyRecord } from '../../storage/daily-records'
import { formatLocalDate, getLocalDateKey } from '../../utils/date'
import { toDailyOverview } from '../../utils/daily-overview'

const today = ref(formatLocalDate(new Date()))
const record = ref<DailyRecord | null>(null)
const loading = ref(true)
const readError = ref('')
const overview = computed(() => toDailyOverview(record.value))
const overviewStatus = computed(() => {
  if (loading.value) return '读取中'
  if (readError.value) return '读取失败'
  return record.value ? '今日记录' : '尚未记录'
})
let requestId = 0

async function refreshOverview() {
  // 页面重新显示时重新读同一份存储；过期的异步结果不能覆盖较新的结果。
  const currentRequest = ++requestId
  const date = new Date()
  today.value = formatLocalDate(date)
  loading.value = true
  readError.value = ''
  record.value = null
  try {
    const loaded = await loadDailyRecord(getLocalDateKey(date))
    if (currentRequest === requestId) record.value = loaded
  } catch (error) {
    if (currentRequest === requestId) {
      readError.value = error instanceof Error ? error.message : '读取今天的记录失败，请重试。'
    }
  } finally {
    if (currentRequest === requestId) loading.value = false
  }
}

onShow(() => {
  void refreshOverview()
})

function openRecord() {
  uni.navigateTo({
    url: '/pages/record/index',
    fail: () => uni.showToast({ title: '暂时无法打开记录页，请重试。', icon: 'none' }),
  })
}

function openHistory() {
  uni.navigateTo({
    url: '/pages/history/index',
    fail: () => uni.showToast({ title: '暂时无法打开历史页，请重试。', icon: 'none' }),
  })
}

function openInsight() {
  uni.navigateTo({ url: '/pages/insight/index', fail: () => uni.showToast({ title: '暂时无法打开洞察页，请重试。', icon: 'none' }) })
}

function openScreening() {
  uni.navigateTo({ url: '/pages/screening/index', fail: () => uni.showToast({ title: '暂时无法打开测评中心，请重试。', icon: 'none' }) })
}

function openDigest() {
  uni.navigateTo({ url: '/pages/digest/index', fail: () => uni.showToast({ title: '暂时无法打开今日精选，请重试。', icon: 'none' }) })
}

function openWeekly() {
  uni.navigateTo({ url: '/pages/weekly/index', fail: () => uni.showToast({ title: '暂时无法打开本周回顾，请重试。', icon: 'none' }) })
}
function openKnowledge() {
  uni.navigateTo({ url: '/pages/knowledge/index', fail: () => uni.showToast({ title: '暂时无法打开知识库，请重试。', icon: 'none' }) })
}

const entries = [
  { icon: 'history', title: '历史趋势', detail: '查看记录与变化', open: openHistory },
  { icon: 'weekly', title: '本周回顾', detail: '回看七天记录与自评', open: openWeekly },
  { icon: 'insight', title: '身心洞察', detail: '心理学与中医视角', open: openInsight },
  { icon: 'screening', title: '测评中心', detail: '状态、体质与性格', open: openScreening },
  { icon: 'digest', title: '今日精选', detail: '阅读身心健康资讯', open: openDigest },
  { icon: 'ai', title: 'AI 周报', detail: '暂未开放' },
]
</script>

<template>
  <view class="home mb-page">
    <view class="topbar">
      <view class="mb-brand"><image src="/static/mark.svg" aria-hidden="true" />MindBody</view>
      <view class="privacy"><image src="/static/icons/lock.svg" aria-hidden="true" />本地记录</view>
    </view>

    <view class="hero">
      <text class="today">{{ today }}</text>
      <text class="greeting" role="heading" aria-level="1">今天，感觉怎么样？</text>
      <button class="record-button mb-primary" role="button" tabindex="0"
        @click="openRecord" @keyup.enter.stop.prevent="openRecord"
        @keydown.space.prevent @keyup.space.stop.prevent="openRecord">
        <image src="/static/icons/pen.svg" aria-hidden="true" />
        {{ record ? '更新今日记录' : '每日记录' }}
      </button>
    </view>

    <view class="section-head">
      <text class="section-title" role="heading" aria-level="2">今日状态</text>
      <text class="status" :class="{ recorded: record, failed: readError }" role="status">{{ overviewStatus }}</text>
    </view>
    <view v-if="loading" class="mb-panel">正在读取今天的记录…</view>
    <view v-else-if="readError" class="mb-panel error" role="alert">
      <text>暂时无法显示今日记录。{{ readError }}</text>
      <button role="button" tabindex="0" @click="refreshOverview" @keyup.enter.stop.prevent="refreshOverview"
        @keydown.space.prevent @keyup.space.stop.prevent="refreshOverview">重新读取</button>
    </view>
    <view v-else class="summary">
      <view class="metrics">
        <view v-for="metric in overview.metrics" :key="metric.id" class="metric">
          <view class="icon" :class="metric.id"><image :src="'/static/icons/' + metric.id + '.svg'" aria-hidden="true" /></view>
          <view>
            <text class="metric-label">{{ metric.label }}</text>
            <text class="metric-value" :class="{ missing: metric.value === '未填写' }">
              {{ metric.value }}<text v-if="metric.unit"> {{ metric.unit }}</text>
            </text>
            <text v-if="metric.value !== '未填写'" class="detail">{{ metric.detail }}</text>
          </view>
        </view>
      </view>
      <view class="body-note">
        <image src="/static/icons/note.svg" aria-hidden="true" />
        <text class="note-label">身体感受</text>
        <text class="note-value">{{ overview.bodyNote }}</text>
      </view>
    </view>

    <view class="section-head">
      <text class="section-title" role="heading" aria-level="2">探索</text>
      <button class="library-link" role="button" tabindex="0" @click="openKnowledge"
        @keyup.enter.stop.prevent="openKnowledge" @keydown.space.prevent @keyup.space.stop.prevent="openKnowledge">
        双视角知识库 ›
      </button>
    </view>
    <view class="entry-grid">
      <button v-for="entry in entries" :key="entry.icon" class="entry-card"
        role="button" :tabindex="entry.open ? 0 : -1" :disabled="!entry.open" :aria-disabled="!entry.open"
        @click="entry.open?.()" @keyup.enter.stop.prevent="entry.open?.()"
        @keydown.space.prevent @keyup.space.stop.prevent="entry.open?.()">
        <view class="icon" :class="entry.icon"><image :src="'/static/icons/' + entry.icon + '.svg'" aria-hidden="true" /></view>
        <view class="entry-copy">
          <text class="entry-title">{{ entry.title }}</text>
          <text class="detail">{{ entry.detail }}</text>
        </view>
        <view v-if="entry.open" class="arrow" aria-hidden="true" />
      </button>
    </view>
    <text class="footer">用于健康记录与自我观察，不提供疾病诊断或治疗建议。</text>
  </view>
</template>

<style scoped>
.home { max-width: 1096px; }
.topbar, .privacy, .section-head, .record-button, .metric, .body-note, .entry-card {
  display: flex;
  align-items: center;
}
.topbar, .section-head { justify-content: space-between; }
.topbar { height: 74px; }
.privacy { color: #47675a; font-size: 13px; gap: 5px; }
.privacy image { width: 17px; height: 17px; }
.hero {
  background: #e4efe5 url('../../assets/lake.svg') no-repeat right center / 74% 100%;
  border-radius: 26px;
  padding: 36px 5%;
}
.today, .greeting, .metric-label, .metric-value, .entry-title, .detail, .footer { display: block; }
.today { color: #456358; font-size: 14px; }
.greeting { font-size: clamp(26px, 3vw, 36px); font-weight: 650; letter-spacing: .02em; margin: 8px 0 21px; }
.record-button { width: fit-content; gap: 9px; font-size: 16px; padding: 12px 25px; border-radius: 30px; box-shadow: 0 4px 12px #164c3921; }
.record-button image { width: 20px; height: 20px; }
.section-head { margin: 26px 2px 13px; }
.section-title { font-size: 20px; font-weight: 650; }
.library-link { font-weight: 600; background: transparent; padding: 10px 0 10px 14px; margin: -6px 0; }
.status { color: #66736b; font-size: 13px; }
.status::before { content: ''; display: inline-block; margin: 0 6px 2px 0; width: 7px; height: 7px; border-radius: 50%; background: #b6bfb8; }
.recorded { color: var(--accent); }
.recorded::before { background: #47a582; }
.failed, .error { color: #993e30; }
.error button { margin-top: 12px; }
.summary, .entry-card {
  border-radius: var(--radius);
  background: white;
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
}
.summary { padding: 0 24px; }
.metrics, .entry-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
.metrics { padding: 23px 0; align-items: start; }
.metric { gap: 14px; min-width: 0; overflow-wrap: anywhere; }
.metric + .metric { padding-left: 12%; border-left: 1px solid var(--line); }
.icon { display: grid; place-items: center; flex: none; width: 48px; height: 48px; border-radius: 15px; }
.icon image { width: 26px; height: 26px; }
.metric .icon { border-radius: 50%; }
.mood, .history { background: #def2e9; }
.energy, .weekly { background: #fff1d2; }
.sleep, .insight { background: #eeeafb; }
.stress, .screening { background: #fce9df; }
.digest { background: #e2f0f8; }
.ai { background: #e9ede9; }
.metric-label, .note-label { color: var(--muted); font-size: 14px; }
.metric-value { font-size: 18px; font-weight: 600; }
.missing { font-size: 16px; font-weight: 500; }
.body-note { gap: 10px; align-items: flex-start; border-top: 1px solid var(--line); padding: 14px 0; font-size: 14px; }
.body-note image { flex: none; width: 20px; height: 20px; margin-top: 1px; }
.note-label { flex: none; }
.note-value { white-space: pre-wrap; overflow-wrap: anywhere; }
.entry-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.entry-card { width: 100%; gap: 14px; padding: 20px; color: var(--ink); text-align: left; }
.entry-title { font-size: 17px; font-weight: 600; }
.entry-card[disabled] { background: #f2f4ef; color: #63726a; box-shadow: none; }
.detail { color: var(--muted); font-size: 13px; margin-top: 2px; }
.arrow { width: 9px; height: 9px; border: solid #80968b; border-width: 1.6px 1.6px 0 0; transform: rotate(45deg); margin-left: auto; flex: none; }
.footer { color: var(--muted); text-align: center; font-size: 12px; margin: 30px 0 0; }
@media (hover: hover) {
  .entry-card:not([disabled]):hover { border-color: #9dc6b4; box-shadow: 0 5px 16px #2b594410; }
}
@media (max-width: 850px) {
  .entry-card { padding: 14px; gap: 10px; }
  .metric + .metric { padding-left: 7%; }
  .metric { gap: 9px; }
  .icon { width: 40px; height: 40px; border-radius: 12px; }
  .icon image { width: 23px; height: 23px; }
}
@media (max-width: 720px) {
  .topbar { height: 60px; }
  .hero { border-radius: 20px; padding: 23px 20px; background-size: 88% 100%; }
  .today { font-size: 12px; }
  .greeting { font-size: clamp(20px, 5.6vw, 26px); margin: 7px 0 18px; }
  .record-button { min-height: 46px; font-size: 15px; padding: 10px 19px; }
  .section-head { margin: 19px 1px 10px; }
  .section-title { font-size: 18px; }
  .summary { padding: 0 16px; }
  .metrics, .entry-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .metrics { padding: 16px 0; row-gap: 16px; }
  .metric:nth-child(odd) { border: 0; padding-left: 0; }
  .metric { align-items: flex-start; }
  .metric .icon { margin-top: 3px; }
  .metric-value { font-size: 16px; }
  .metric-label, .note-label, .body-note { font-size: 13px; }
  .body-note { padding: 12px 0; gap: 7px; }
  .entry-grid { gap: 10px; }
  .entry-card { flex-wrap: wrap; gap: 8px; padding: 13px; }
  .entry-copy { display: contents; }
  .entry-title { font-size: 15px; }
  .entry-card .icon { width: 33px; height: 33px; border-radius: 11px; }
  .entry-card image { width: 20px; height: 20px; }
  .detail { font-size: 12px; margin: 0; }
  .entry-card .detail { flex-basis: 100%; order: 2; }
  .arrow { width: 7px; height: 7px; }
  .footer { margin-top: 22px; }
}
@media (max-width: 500px) {
  .hero { background-image: linear-gradient(90deg, #e4efe5 2%, #e4efe5d9 32%, transparent 68%), url('../../assets/lake.svg'); background-size: 100% 100%, 152% 100%; background-position: center, right -64px center; }
}
@media (max-width: 360px) {
  .hero { padding: 19px 14px; }
  .entry-card { padding: 11px 9px; gap: 6px; }
  .summary { padding: 0 12px; }
  .metric .icon { width: 34px; height: 34px; }
}
</style>
