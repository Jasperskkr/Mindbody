<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import type { AssessmentResponse } from '../../types/screening'
import { assessmentMaxScore, assessmentSummary, computeResult, scaleById } from '../../utils/screening'
import { buildAssessmentTrend } from '../../utils/assessment-trend'
import { listAssessments, loadAssessment, saveAssessment } from '../../storage/screening'
import { getLocalDateKey } from '../../utils/date'
import { helpResources, safetyGuidance } from '../../data/help-resources'
import { mbtiPoleLabels } from '../../data/personality'
import AssessmentTrendChart from '../../components/AssessmentTrendChart.vue'

const scaleId = ref('')
const scale = computed(() => scaleById(scaleId.value))
const answers = ref<(number | null)[]>([])
const todayResult = ref<AssessmentResponse | null>(null)
const history = ref<AssessmentResponse[]>([])
const loading = ref(true)
const readError = ref('')
const feedback = ref('')
const saving = ref(false)
const showResult = ref(false)

const answeredCount = computed(() => answers.value.filter((value) => value !== null).length)
const allAnswered = computed(() => scale.value ? answeredCount.value === scale.value.items.length : false)
const result = computed(() => (showResult.value && scale.value) ? computeResult(scale.value, answers.value as number[]) : null)
const pastResults = computed(() => history.value.filter((item) => item.date !== todayResult.value?.date))
const scoreTrend = computed(() => {
  if (!scale.value) return null
  // 只展示最近 12 次，避免图表过密；完整历史仍在下方列表。
  return buildAssessmentTrend(scale.value, history.value.slice(0, 12))
})
const sortedDimensions = computed(() => {
  if (!result.value || result.value.kind !== 'dimensions') return []
  return [...result.value.dimensions].sort((a, b) => (b.normalized ?? b.raw) - (a.normalized ?? a.raw))
})
const tcmVerdict = computed(() => {
  if (!scale.value?.transform || !result.value || result.value.kind !== 'dimensions') return null
  const pinghe = result.value.dimensions.find((item) => item.dimensionId === 'pinghe')
  const others = result.value.dimensions.filter((item) => item.dimensionId !== 'pinghe')
  const pingheScore = pinghe?.normalized ?? 0
  const maxOther = Math.max(0, ...others.map((item) => item.normalized ?? 0))
  const top = others.filter((item) => (item.normalized ?? 0) >= 30).sort((a, b) => (b.normalized ?? 0) - (a.normalized ?? 0))
  return { pingheScore, maxOther, top, balanced: pingheScore >= 60 && maxOther < 40 }
})

let revision = 0

async function refresh() {
  const current = ++revision
  const active = scaleById(scaleId.value)
  loading.value = true
  readError.value = ''
  todayResult.value = null
  history.value = []
  feedback.value = ''
  showResult.value = false
  if (!active) { answers.value = []; loading.value = false; return }
  answers.value = active.items.map(() => null)
  try {
    const date = getLocalDateKey()
    const [today, all] = await Promise.all([loadAssessment(active.id, date), listAssessments(active.id)])
    if (current !== revision) return
    todayResult.value = today
    history.value = all
    if (today) { answers.value = today.answers.map((value) => value); showResult.value = true }
  } catch (reason) {
    if (current === revision) readError.value = reason instanceof Error ? reason.message : '读取测评失败，请重试。'
  } finally {
    if (current === revision) loading.value = false
  }
}

onLoad((options) => {
  scaleId.value = (options as { scaleId?: string } | undefined)?.scaleId ?? ''
  void refresh()
})

function selectAnswer(index: number, value: number) {
  if (saving.value || showResult.value) return
  answers.value[index] = answers.value[index] === value ? null : value
}

function resetForm() {
  answers.value = scale.value ? scale.value.items.map(() => null) : []
  showResult.value = false
  feedback.value = ''
}

async function submit() {
  const active = scale.value
  if (!active || saving.value) return
  if (!allAnswered.value) { feedback.value = `还有 ${active.items.length - answeredCount.value} 题未作答，请全部完成后再提交。`; return }
  saving.value = true
  feedback.value = ''
  const current = revision
  try {
    const saved = await saveAssessment({ scaleId: active.id, date: getLocalDateKey(), answers: answers.value as number[] })
    if (current !== revision) return
    todayResult.value = saved
    showResult.value = true
    feedback.value = '已保存在本机。结果仅供自我观察与参考。'
    history.value = await listAssessments(active.id)
  } catch (reason) {
    if (current === revision) feedback.value = reason instanceof Error ? reason.message : '保存失败，请重试。'
  } finally {
    if (current === revision) saving.value = false
  }
}

function goBack() { uni.navigateBack({ fail: () => uni.navigateTo({ url: '/pages/screening/index' }) }) }
function goHome() { uni.reLaunch({ url: '/pages/index/index' }) }
</script>

<template>
  <view class="take-page" :data-scale-id="scaleId">
    <view class="nav"><button @click="goBack" role="button" tabindex="0" @keyup.enter.stop.prevent="goBack">← 测评中心</button><text class="brand">MindBody</text></view>

    <view v-if="!scale" class="panel error" role="alert"><text>未找到这个测评，请返回测评中心重新选择。</text><button @click="goBack" role="button" tabindex="0" @keyup.enter.stop.prevent="goBack">返回</button></view>
    <template v-else>
      <text class="page-title" role="heading" aria-level="1">{{ scale.name }}</text>
      <text class="disclaimer">{{ scale.disclaimer }}</text>

      <view v-if="loading" class="panel" role="status">正在读取本地测评…</view>
      <view v-else-if="readError" class="panel error" role="alert"><text>{{ readError }}</text><button @click="refresh" role="button" tabindex="0" @keyup.enter.stop.prevent="refresh">重新读取</button></view>
      <view v-else>
        <view v-if="!showResult" class="panel form">
          <text class="title" role="heading" aria-level="2">{{ scale.instruction }}</text>
          <text v-if="scale.recall" class="muted">回忆范围：{{ scale.recall }}。</text>
          <view v-for="(item, index) in scale.items" :key="item.id" class="item">
            <text class="item-text">{{ index + 1 }}. {{ item.text }}</text>
            <view v-if="item.kind === 'likert'" class="options" role="radiogroup" :aria-label="'第 ' + (index + 1) + ' 题'">
              <button v-for="option in scale.options" :key="option.value" class="option" :class="{ selected: answers[index] === option.value }" :aria-pressed="answers[index] === option.value ? 'true' : 'false'" :disabled="saving" @click="selectAnswer(index, option.value)" role="button" tabindex="0" @keyup.enter.stop.prevent="selectAnswer(index, option.value)">{{ option.label }}</button>
            </view>
            <view v-else class="options choice" role="radiogroup" :aria-label="'第 ' + (index + 1) + ' 题'">
              <button class="option" :class="{ selected: answers[index] === 0 }" :aria-pressed="answers[index] === 0 ? 'true' : 'false'" :disabled="saving" @click="selectAnswer(index, 0)" role="button" tabindex="0" @keyup.enter.stop.prevent="selectAnswer(index, 0)">{{ item.choice?.a }}</button>
              <button class="option" :class="{ selected: answers[index] === 1 }" :aria-pressed="answers[index] === 1 ? 'true' : 'false'" :disabled="saving" @click="selectAnswer(index, 1)" role="button" tabindex="0" @keyup.enter.stop.prevent="selectAnswer(index, 1)">{{ item.choice?.b }}</button>
            </view>
          </view>
          <text class="muted">{{ answeredCount }} / {{ scale.items.length }} 已作答</text>
          <view class="actions">
            <button class="primary" :disabled="saving" @click="submit" role="button" tabindex="0" @keyup.enter.stop.prevent="submit">{{ saving ? '正在保存…' : '查看结果' }}</button>
            <button class="secondary" :disabled="saving" @click="resetForm" role="button" tabindex="0" @keyup.enter.stop.prevent="resetForm">清空重填</button>
          </view>
          <text v-if="feedback" class="feedback" role="status">{{ feedback }}</text>
        </view>

        <view v-if="showResult && result" class="panel result">
          <text class="title" role="heading" aria-level="2">本次结果</text>

          <view v-if="result.kind === 'single'">
            <text class="score">{{ result.score }}<text class="score-unit"> / {{ assessmentMaxScore(scale) }}</text></text>
            <text v-if="result.band" class="band" role="status">分数区间：{{ result.band.label }}</text>
            <text v-if="result.band" class="guidance">{{ result.band.guidance }}</text>
          </view>

          <view v-else-if="result.kind === 'type'">
            <text class="score">{{ result.type }}</text>
            <view v-for="dimension in result.dimensions" :key="dimension.dimensionId" class="dimension-line">
              <text class="dim-label">{{ dimension.label }}</text>
              <text class="dim-value">{{ dimension.pole }} · {{ mbtiPoleLabels[dimension.pole ?? ''] ?? '' }}</text>
            </view>
          </view>

          <view v-else>
            <view v-if="tcmVerdict" class="tcm-verdict">
              <text class="verdict-line">{{ tcmVerdict.balanced ? '整体偏向「平和质」（各偏颇体质分数均较低）。' : '以下为偏颇体质倾向（分数越高越明显）。' }}</text>
            </view>
            <view v-for="dimension in sortedDimensions" :key="dimension.dimensionId" class="dimension-line">
              <view class="dim-head"><text class="dim-label">{{ dimension.label }}</text><text v-if="dimension.normalized !== null" class="dim-value">{{ dimension.normalized }} 分</text><text v-else class="dim-value">{{ dimension.raw }}</text></view>
              <view class="bar"><view class="bar-fill" :style="{ width: ((dimension.normalized ?? 0) + '%') }" /></view>
              <text v-if="scale.transform && dimension.dimensionId === 'pinghe'" class="muted">平和质：≥60 且其余均 <40 为「基本平和」。</text>
            </view>
            <text class="muted">分数只是量化你的主观作答，用于观察倾向，不用于诊断或比较优劣。</text>
          </view>

          <view v-if="result.crisis" class="crisis" role="alert">
            <text class="crisis-title">请留意</text>
            <text>你在「伤害自己」相关题目上不是「完全没有」。这不代表诊断，但请认真关注自己的安全；如有伤害自己或他人的念头，请立即联系可信任的人或拨打当地急救、心理援助热线。</text>
          </view>

          <text class="notice">{{ scale.disclaimer }}</text>
          <view class="referral">
            <text class="referral-title">需要帮助时</text>
            <text class="muted">{{ safetyGuidance }}</text>
            <text v-for="resource in helpResources" :key="resource.id" class="muted">{{ resource.name }} · {{ resource.contact }}</text>
          </view>
          <button class="retake" @click="resetForm" role="button" tabindex="0" @keyup.enter.stop.prevent="resetForm">重新作答</button>
        </view>

        <view class="panel history">
          <text class="title" role="heading" aria-level="2">过去的结果</text>
          <view v-if="scoreTrend && scoreTrend.count" class="trend-wrap">
            <AssessmentTrendChart :trend="scoreTrend" />
            <text v-if="history.length > scoreTrend.count" class="muted">趋势图显示最近 {{ scoreTrend.count }} 次；完整历史见下方列表。</text>
          </view>
          <text v-else-if="scale.resultKind !== 'single'" class="muted">多维或类型类测评不绘制单条分数趋势，以下保留历次结果。</text>
          <text v-if="!pastResults.length" class="muted">{{ todayResult ? '还没有更早的测评记录。' : '还没有测评记录。结果只保存在本机，不会上传。' }}</text>
          <view v-for="item in pastResults" :key="item.date" class="history-item">
            <text>{{ item.date }}</text>
            <text class="muted">{{ assessmentSummary(scale, item.answers) }}</text>
          </view>
        </view>

        <view class="panel source">
          <text class="title" role="heading" aria-level="2">测评来源</text>
          <text class="muted">{{ scale.reference.title }} · {{ scale.reference.authors }}（{{ scale.reference.year }}）</text>
          <text class="muted">{{ scale.reference.licenseNote }}</text>
          <text class="source-url" selectable>{{ scale.reference.source }}</text>
        </view>
      </view>
    </template>
  </view>
</template>

<style scoped>
.take-page { max-width: 760px; margin: 0 auto; padding: calc(24px + env(safe-area-inset-top)) 24px 40px; }
.take-page button { margin: 0; min-height: 44px; cursor: pointer; padding: 11px 15px; border-radius: 11px; background: #eaf0e1; color: #486343; font-size: 13px; }
.take-page button::after { border: 0; }
.nav { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 30px; }
.nav button { background: transparent; padding-left: 0; }
.brand { font-size: 22px; font-weight: 650; }
.page-title, .disclaimer, .title, .muted, .item-text, .feedback, .score, .band, .guidance, .notice, .referral-title, .source-url, .dim-label, .dim-value, .verdict-line, .crisis-title { display: block; }
.page-title { font-size: 26px; margin: 4px 0 8px; font-weight: 600; }
.disclaimer { font-size: 12px; color: #886044; background: #f8eee4; border-radius: 10px; padding: 11px 13px; margin-bottom: 22px; line-height: 1.8; }
.panel { padding: 24px; border: 1px solid #e0e6d6; border-radius: 20px; background: #fffefa; margin: 0 0 18px; min-width: 0; overflow-wrap: anywhere; }
.title { font-size: 17px; font-weight: 600; margin-bottom: 13px; }
.muted { color: #78836d; font-size: 11px; margin: 8px 0; line-height: 1.8; }
.item { padding: 16px 0; border-bottom: 1px solid #eef0e6; }
.item:last-of-type { border-bottom: 0; }
.item-text { font-size: 14px; color: #43563f; line-height: 1.6; margin-bottom: 10px; }
.options { display: flex; flex-wrap: wrap; gap: 8px; }
.option { flex: 1; min-width: 86px; padding: 9px 8px; font-size: 12px; background: #f4f6ef; color: #5a6b50; }
.option.selected { background: #dde9d0; box-shadow: inset 0 0 0 1px #8ea77c; color: #3c5736; }
.options.choice .option { min-width: 46%; }
.actions { display: flex; gap: 10px; margin-top: 18px; }
.take-page .primary { background: #49664a; color: #fffef8; flex: 1; }
.secondary { background: transparent; color: #5a6b50; }
.feedback, .error { padding: 13px; background: #f8eee4; border-radius: 11px; color: #886044; font-size: 13px; }
.result { background: #f5f8ef; border-color: #dde6cf; }
.score { font-size: 40px; font-weight: 650; color: #49664a; }
.score-unit { font-size: 15px; font-weight: 400; color: #7b886f; }
.band { font-size: 14px; font-weight: 600; color: #5c6b4f; margin-top: 6px; }
.guidance { font-size: 13px; color: #53664a; line-height: 1.8; margin-top: 10px; }
.dimension-line { padding: 9px 0; border-bottom: 1px solid #eef0e6; }
.dimension-line:last-of-type { border-bottom: 0; }
.dim-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.dim-label { font-size: 13px; color: #43563f; font-weight: 600; }
.dim-value { font-size: 13px; color: #6b7c5a; }
.bar { height: 8px; background: #e7ecd9; border-radius: 5px; margin-top: 6px; overflow: hidden; }
.bar-fill { height: 100%; background: #8ea77c; border-radius: 5px; max-width: 100%; }
.tcm-verdict { margin-bottom: 8px; }
.verdict-line { font-size: 13px; color: #5c6b4f; font-weight: 600; }
.notice { font-size: 12px; color: #886044; background: #f8eee4; border-radius: 10px; padding: 12px; margin-top: 14px; line-height: 1.8; }
.crisis { margin-top: 14px; padding: 13px; background: #fbece7; border-radius: 10px; color: #8a4a30; font-size: 13px; line-height: 1.8; }
.crisis-title { font-weight: 650; margin-bottom: 4px; }
.referral { margin-top: 16px; padding-top: 14px; border-top: 1px solid #e0e6d0; }
.referral-title { font-size: 13px; font-weight: 600; color: #5a4a33; margin-bottom: 6px; }
.retake { margin-top: 16px; width: 100%; }
.history-item { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 10px 0; border-bottom: 1px solid #eef0e6; font-size: 13px; color: #43563f; }
.history-item:last-of-type { border-bottom: 0; }
.source-url { color: #526c47; overflow-wrap: anywhere; font-size: 11px; }
button[disabled] { opacity: .55; cursor: default; }
@media(max-width: 720px) { .take-page { padding-left: 20px; padding-right: 20px; }.page-title { font-size: 24px; }.panel { padding: 20px; }.option { min-width: 70px; } }
@media(max-width: 360px) { .take-page { padding-left: 15px; padding-right: 15px; }.page-title { font-size: 21px; }.panel { padding: 16px; }.score { font-size: 34px; } }
</style>
