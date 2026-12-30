<script setup lang="ts">
import PageHeader from '../../components/PageHeader.vue'
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import type { DailyRecord } from '../../types/health'
import type { DailyContext } from '../../types/insight'
import type { AssessmentResponse } from '../../types/screening'
import type { CitationView } from '../../utils/insight'
import type { WeeklyReview } from '../../utils/weekly-review'
import { assessmentScales } from '../../data/assessments'
import { listDailyRecords } from '../../storage/daily-records'
import { listAssessments } from '../../storage/screening'
import { buildWeeklyReview, weeklyMetricFacts } from '../../utils/weekly-review'
import { buildDailyContext, metricIds } from '../../utils/daily-context'
import { citationFor, knowledgeCards, localInsight } from '../../utils/insight'
import { scaleById } from '../../utils/screening'
import { getLocalDateKey } from '../../utils/date'
import { helpResources, safetyGuidance } from '../../data/help-resources'
import AssessmentTrendChart from '../../components/AssessmentTrendChart.vue'

interface EducationCard {
  domain: string
  title: string
  text: string
  uncertainty: string
  citation: CitationView | null
}

const review = ref<WeeklyReview | null>(null)
const education = ref<EducationCard[]>([])
const educationBasisDate = ref('')
const loading = ref(true)
const readError = ref('')
// 使用周回顾已有的日期集合，避免另算日期时跨月或跨年错位。
const weekDays = computed(() => {
  const week = review.value
  if (!week) return []
  return [...week.recordedDates, ...week.missingDates].sort().map(date => ({
    date, recorded: week.recordedDates.includes(date),
  }))
})
const metricFacts = computed(() => review.value ? weeklyMetricFacts(review.value) : [])
const otherAssessments = computed(() => review.value
  ? review.value.assessments.filter((item) => scaleById(item.scaleId)?.resultKind !== 'single')
  : [])
const evidenceLabel: Record<string, string> = {
  public_health_guidance: '公共健康教育材料',
  terminology_standard: '术语标准',
  traditional_text: '古代传统理论文本',
  modern_research: '现代研究证据（需结合研究局限）',
}
let revision = 0

async function refresh() {
  const current = ++revision
  loading.value = true
  readError.value = ''
  review.value = null
  education.value = []
  educationBasisDate.value = ''
  try {
    const date = getLocalDateKey()
    const loaded = await Promise.all([listDailyRecords(), ...assessmentScales.map((scale) => listAssessments(scale.id))])
    if (current !== revision) return
    const records = loaded[0] as DailyRecord[]
    const responsesByScale: Record<string, AssessmentResponse[]> = {}
    assessmentScales.forEach((scale, index) => { responsesByScale[scale.id] = loaded[index + 1] as AssessmentResponse[] })
    review.value = buildWeeklyReview(records, responsesByScale, date)

    const context: DailyContext = buildDailyContext(records, date)
    const latestSample = [...context.samples].reverse().find((sample) => metricIds.some((id) => sample.values[id] !== null))
    if (latestSample) {
      const preview = localInsight({ ...context, today: latestSample.values })
      education.value = preview.perspectives.filter((view) => view.citationIds.length).map((view) => {
        const card = knowledgeCards.find((item) => item.id === view.citationIds[0])
        return { domain: view.domain, title: view.title, text: view.text, uncertainty: view.uncertainty, citation: card ? citationFor(card) : null }
      })
      educationBasisDate.value = latestSample.date
    }
  } catch (reason) {
    if (current === revision) readError.value = reason instanceof Error ? reason.message : '读取记录失败，请重试。'
  } finally {
    if (current === revision) loading.value = false
  }
}
onShow(() => { void refresh() })

function goHome() { uni.reLaunch({ url: '/pages/index/index' }) }
function openRecord() { uni.navigateTo({ url: '/pages/record/index', fail: () => uni.showToast({ title: '无法打开记录页，请重试。', icon: 'none' }) }) }
function openScreening() { uni.navigateTo({ url: '/pages/screening/index', fail: () => uni.showToast({ title: '无法打开测评中心，请重试。', icon: 'none' }) }) }
</script>

<template>
  <view class="weekly-page mb-page mb-wide">
    <PageHeader title="本周回顾" icon="weekly" @back="goHome">一起看看近七天的记录和自评。仅在本机统计，不推断原因。</PageHeader>
    <view v-if="loading" class="mb-panel" role="status">正在读取本周记录…</view>
    <view v-else-if="readError" class="mb-panel error" role="alert"><text>{{ readError }}</text><button @click="refresh" role="button" tabindex="0" @keyup.enter.stop.prevent="refresh" @keydown.space.prevent @keyup.space.stop.prevent="refresh">重新读取</button></view>
    <view v-else-if="!review || review.empty" class="mb-panel empty">
      <text class="mb-title">这一周还没有记录，也没有测评。</text>
      <text class="mb-muted">可以从任意一项感受开始，不必填写全部内容。</text>
      <view class="empty-actions"><button class="mb-primary" @click="openRecord" role="button" tabindex="0" @keyup.enter.stop.prevent="openRecord" @keydown.space.prevent @keyup.space.stop.prevent="openRecord">记录今天</button><button class="secondary" @click="openScreening" role="button" tabindex="0" @keyup.enter.stop.prevent="openScreening" @keydown.space.prevent @keyup.space.stop.prevent="openScreening">去测评中心</button></view>
    </view>
    <view v-else>
      <view class="mb-panel overview">
        <text class="mb-title" role="heading" aria-level="2">{{ review.startDate }} 至 {{ review.endDate }}</text>
        <text class="lede">本周记录了 {{ review.recordCount }} / 7 天。</text>
        <view class="week-days">
          <view v-for="day in weekDays" :key="day.date" class="day" :class="{ recorded: day.recorded }"
            :aria-label="day.date + (day.recorded ? ' 已记录' : ' 未记录')">
            <text>{{ day.date.slice(5).replace('-', '/') }}</text>
            <text class="day-status">{{ day.recorded ? '✓' : '–' }}</text>
          </view>
        </view>
        <text class="legend">✓ 已记录　– 未记录，缺失不按 0 计算</text>
        <text v-for="fact in metricFacts" :key="fact" class="fact">{{ fact }}</text>
        <text class="mb-muted">平均值只算该项已填写的天数；单周变化不是长期趋势，也不能说明原因。</text>
      </view>

      <view class="mb-panel assessment-panel">
        <text class="mb-title" role="heading" aria-level="2">本周测评</text>
        <text v-if="!review.assessmentCount" class="mb-muted">本周还没有做自评。可以到测评中心做一次状态筛查。</text>
        <template v-else>
          <view v-if="review.trends.length" class="trend-list">
            <AssessmentTrendChart v-for="trend in review.trends" :key="trend.scaleId" :trend="trend" />
          </view>
          <view v-if="otherAssessments.length">
            <text class="sub-title">本周其他测评</text>
            <view v-for="item in otherAssessments" :key="`${item.date}-${item.scaleId}`" class="assessment-item">
              <text>{{ item.date }}</text><text class="mb-muted">{{ item.scaleName }} · {{ item.summary }}</text>
            </view>
          </view>
          <text class="mb-muted">测评分数只用于自我观察，不是诊断；不同量表分数不可直接比较。</text>
        </template>
      </view>

      <view class="mb-panel education">
        <text class="mb-title" role="heading" aria-level="2">本周可读</text>
        <text v-if="!education.length" class="mb-muted">本周记录里暂无可匹配的教育内容（可能只写了备注，或还没有带分值的记录）。</text>
        <template v-else>
          <text class="mb-muted">根据本周最近一次记录（{{ educationBasisDate }}）匹配的教育内容，不是针对个人的建议。</text>
          <view v-for="item in education" :key="item.domain" class="edu-card">
            <text class="edu-title">{{ item.title }}</text>
            <text class="edu-text">{{ item.text }}</text>
            <text v-if="item.citation" class="edu-meta">来源：{{ item.citation.sourceTitle }} · {{ item.citation.locator }}</text>
            <text v-if="item.citation" class="edu-meta">{{ evidenceLabel[item.citation.evidenceType] ?? '' }}</text>
            <text class="edu-meta">局限：{{ item.uncertainty }}</text>
          </view>
        </template>
      </view>

      <view v-if="review.crisis" class="mb-panel crisis" role="alert">
        <text class="crisis-title">请留意</text>
        <text>本周的 PHQ-9 自评中，你在「伤害自己」相关题目上不是「完全没有」。这不代表诊断，但请认真关注自己的安全；如有伤害自己或他人的念头，请立即联系可信任的人或拨打当地急救、心理援助热线。</text>
      </view>
    </view>

    <view v-if="!loading && !readError" class="mb-panel help">
      <text class="mb-title" role="heading" aria-level="2">需要帮助时</text>
      <text class="mb-muted">{{ safetyGuidance }}</text>
      <text v-for="resource in helpResources" :key="resource.id" class="mb-muted">{{ resource.name }} · {{ resource.contact }}</text>
    </view>
    <text class="footnote">本页由程序根据本机记录与自评计算，不上传、不调用 AI，不构成诊断、治疗或建议。单周变化不是长期趋势，也不能说明原因。</text>
  </view>
</template>

<style scoped>
.lede, .fact, .sub-title, .edu-title, .edu-text, .edu-meta, .crisis-title, .footnote { display: block; }
.lede { font-size: 14px; color: #43563f; margin-bottom: 6px; }
.week-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; margin: 14px 0 8px; }
.day { text-align: center; font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
.day-status { display: block; margin: 4px auto; line-height: 30px; width: 30px; border-radius: 50%; background: white; font-size: 17px; }
.recorded .day-status { background: var(--accent); color: white; }
.legend { display: block; font-size: 13px; color: var(--muted); }
.fact { padding-top: 9px; border-top: 1px solid var(--line); font-size: 14px; color: #53664a; margin: 9px 0; line-height: 1.7; }
.error { background: #faf0e8; color: #895437; }
.empty { background: #f5f8ef; }
.empty-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
.empty-actions .secondary { background: transparent; color: #5a6b50; }
.sub-title { font-size: 13px; font-weight: 600; color: #5c6b4f; margin: 16px 0 6px; }
.trend-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-bottom: 14px; }
.assessment-item { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 9px 0; border-bottom: 1px solid #eef0e6; font-size: 13px; color: #43563f; }
.assessment-item:last-of-type { border-bottom: 0; }
.edu-card { padding: 14px; border: 1px solid #e7ebdf; border-radius: 13px; background: #fbfcf7; margin-top: 10px; }
.edu-title { font-size: 14px; font-weight: 600; color: #3a4f3b; }
.edu-text { font-size: 13px; color: #53664a; line-height: 1.8; margin-top: 6px; }
.edu-meta { font-size: 13px; color: var(--muted); line-height: 1.7; margin-top: 6px; }
.crisis { background: #fbece7; border-color: #f0d6c8; color: #8a4a30; font-size: 13px; line-height: 1.8; }
.crisis-title { font-weight: 650; margin-bottom: 4px; }
.footnote { font-size: 13px; color: var(--muted); margin-top: 16px; line-height: 1.7; }
.overview { background: linear-gradient(140deg, #e6f4ea, white 70%); }
@media (max-width: 720px) {
  .trend-list { grid-template-columns: minmax(0, 1fr); }
  .empty-actions button { flex: 1 1 auto; }
}
</style>
