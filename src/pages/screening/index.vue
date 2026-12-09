<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import type { ScreeningResponse } from '../../types/screening'
import { gad7 } from '../../data/screening'
import { bandFor } from '../../utils/screening'
import { listScreening, loadScreening, saveScreening } from '../../storage/screening'
import { getLocalDateKey } from '../../utils/date'
import { helpResources, safetyGuidance } from '../../data/help-resources'

const scale = gad7
const answers = ref<(number | null)[]>(scale.items.map(() => null))
const todayResult = ref<ScreeningResponse | null>(null)
const history = ref<ScreeningResponse[]>([])
const loading = ref(true)
const readError = ref('')
const feedback = ref('')
const saving = ref(false)
const showResult = ref(false)

const answeredCount = computed(() => answers.value.filter((value) => value !== null).length)
const allAnswered = computed(() => answeredCount.value === scale.items.length)
const todayBand = computed(() => todayResult.value ? bandFor(scale, todayResult.value.score) : null)
const pastResults = computed(() => history.value.filter((item) => item.date !== todayResult.value?.date))

let revision = 0

async function refresh() {
  const current = ++revision
  loading.value = true
  readError.value = ''
  todayResult.value = null
  history.value = []
  feedback.value = ''
  showResult.value = false
  try {
    const date = getLocalDateKey()
    const [today, all] = await Promise.all([loadScreening(scale.id, date), listScreening(scale.id)])
    if (current !== revision) return
    todayResult.value = today
    history.value = all
    if (today) {
      answers.value = today.answers.map((value) => value)
      showResult.value = true
    }
  } catch (reason) {
    if (current === revision) readError.value = reason instanceof Error ? reason.message : '读取自评失败，请重试。'
  } finally {
    if (current === revision) loading.value = false
  }
}
onShow(() => { void refresh() })

function selectAnswer(index: number, value: number) {
  if (saving.value) return
  answers.value[index] = answers.value[index] === value ? null : value
}

function resetForm() {
  answers.value = scale.items.map(() => null)
  showResult.value = false
  feedback.value = ''
}

async function submit() {
  if (saving.value) return
  if (!allAnswered.value) { feedback.value = `还有 ${scale.items.length - answeredCount.value} 题未作答，请全部完成后再提交。`; return }
  saving.value = true
  feedback.value = ''
  const current = revision
  try {
    const saved = await saveScreening({ scaleId: scale.id, date: getLocalDateKey(), answers: answers.value as number[] })
    if (current !== revision) return
    todayResult.value = saved
    showResult.value = true
    feedback.value = '已保存在本机。这是自评筛查，不是诊断。'
    history.value = await listScreening(scale.id)
  } catch (reason) {
    if (current === revision) feedback.value = reason instanceof Error ? reason.message : '保存失败，请重试。'
  } finally {
    if (current === revision) saving.value = false
  }
}

function goHome() { uni.reLaunch({ url: '/pages/index/index' }) }
</script>

<template>
  <view class="screening-page">
    <view class="nav"><button @click="goHome" role="button" tabindex="0" @keyup.enter.stop.prevent="goHome">← 返回首页</button><text class="brand">MindBody</text></view>
    <text class="eyebrow">A SHORT SELF-CHECK, NOT A DIAGNOSIS</text>
    <text class="page-title" role="heading" aria-level="1">{{ scale.name }}</text>
    <text class="intro">这是一份广泛使用的自我筛查问卷。它帮助你了解近期的焦虑困扰程度，<text class="strong">不能用来诊断疾病</text>；只有合格的专业人员才能做出诊断。</text>

    <view v-if="loading" class="panel" role="status">正在读取本地自评…</view>
    <view v-else-if="readError" class="panel error" role="alert"><text>{{ readError }}</text><button @click="refresh" role="button" tabindex="0" @keyup.enter.stop.prevent="refresh">重新读取</button></view>
    <view v-else>
      <view class="panel form">
        <text class="title" role="heading" aria-level="2">{{ scale.instruction }}</text>
        <text class="muted">回忆范围：{{ scale.recall }}。每题选择一个最符合的选项。</text>
        <view v-for="(item, index) in scale.items" :key="item.id" class="item">
          <text class="item-text">{{ index + 1 }}. {{ item.text }}</text>
          <view class="options" role="radiogroup" :aria-label="'第 ' + (index + 1) + ' 题'">
            <button v-for="option in scale.options" :key="option.value" class="option" :class="{ selected: answers[index] === option.value }" :aria-pressed="answers[index] === option.value ? 'true' : 'false'" :disabled="saving" @click="selectAnswer(index, option.value)" role="button" tabindex="0" @keyup.enter.stop.prevent="selectAnswer(index, option.value)">{{ option.label }}</button>
          </view>
        </view>
        <text class="muted">{{ answeredCount }} / {{ scale.items.length }} 已作答</text>
        <view class="actions">
          <button class="primary" :disabled="saving" @click="submit" role="button" tabindex="0" @keyup.enter.stop.prevent="submit">{{ saving ? '正在保存…' : '查看结果' }}</button>
          <button class="secondary" :disabled="saving" @click="resetForm" role="button" tabindex="0" @keyup.enter.stop.prevent="resetForm">清空重填</button>
        </view>
        <text v-if="feedback" class="feedback" role="status">{{ feedback }}</text>
      </view>

      <view v-if="showResult && todayResult && todayBand" class="panel result">
        <text class="title" role="heading" aria-level="2">本次自评结果</text>
        <text class="score">{{ todayResult.score }}<text class="score-unit"> / {{ scale.items.length * 3 }}</text></text>
        <text class="band" role="status">分数区间：{{ todayBand.label }}</text>
        <text class="guidance">{{ todayBand.guidance }}</text>
        <text class="notice">重要：GAD-7 是自我筛查，不是诊断。分数只反映你近两周的主观感受，不代表你「患有」任何疾病。</text>
        <view class="referral">
          <text class="referral-title">需要帮助时</text>
          <text class="muted">{{ safetyGuidance }}</text>
          <text v-for="resource in helpResources" :key="resource.id" class="muted">{{ resource.name }} · {{ resource.contact }}</text>
        </view>
      </view>

      <view class="panel history">
        <text class="title" role="heading" aria-level="2">过去的结果</text>
        <text v-if="!pastResults.length" class="muted">还没有过去的自评记录。结果只保存在本机，不会上传。</text>
        <view v-for="result in pastResults" :key="result.date" class="history-item">
          <text>{{ result.date }}</text>
          <text class="muted">{{ result.score }} 分 · {{ bandFor(scale, result.score)?.label ?? '' }}</text>
        </view>
      </view>

      <view class="panel source">
        <text class="title" role="heading" aria-level="2">量表来源</text>
        <text class="muted">{{ scale.reference.title }} · {{ scale.reference.authors }}（{{ scale.reference.year }}）</text>
        <text class="muted">{{ scale.reference.licenseNote }}</text>
        <text class="source-url" selectable>{{ scale.reference.source }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.screening-page { max-width: 760px; margin: 0 auto; padding: calc(24px + env(safe-area-inset-top)) 24px 40px; }
.screening-page button { margin: 0; min-height: 44px; cursor: pointer; padding: 11px 15px; border-radius: 11px; background: #eaf0e1; color: #486343; font-size: 13px; }
.screening-page button::after { border: 0; }
.nav { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 35px; }
.nav button { background: transparent; padding-left: 0; }
.brand { font-size: 22px; font-weight: 650; }
.eyebrow, .page-title, .intro, .title, .muted, .item-text, .feedback, .score, .band, .guidance, .notice, .referral-title, .source-url, .history-item text { display: block; }
.eyebrow { font-size: 10px; letter-spacing: 1.5px; color: #7b886f; }
.page-title { font-size: 27px; margin: 10px 0; font-weight: 600; }
.intro { font-size: 13px; color: #75806c; margin-bottom: 26px; line-height: 1.8; }
.intro .strong { font-weight: 650; color: #5c6b4f; }
.panel { padding: 24px; border: 1px solid #e0e6d6; border-radius: 20px; background: #fffefa; margin: 0 0 18px; min-width: 0; overflow-wrap: anywhere; }
.title { font-size: 17px; font-weight: 600; margin-bottom: 13px; }
.muted { color: #78836d; font-size: 11px; margin: 8px 0; line-height: 1.8; }
.item { padding: 16px 0; border-bottom: 1px solid #eef0e6; }
.item:last-of-type { border-bottom: 0; }
.item-text { font-size: 14px; color: #43563f; line-height: 1.6; margin-bottom: 10px; }
.options { display: flex; flex-wrap: wrap; gap: 8px; }
.option { flex: 1; min-width: 86px; padding: 9px 8px; font-size: 12px; background: #f4f6ef; color: #5a6b50; }
.option.selected { background: #dde9d0; box-shadow: inset 0 0 0 1px #8ea77c; color: #3c5736; }
.actions { display: flex; gap: 10px; margin-top: 18px; }
.screening-page .primary { background: #49664a; color: #fffef8; flex: 1; }
.secondary { background: transparent; color: #5a6b50; }
.feedback, .error { padding: 13px; background: #f8eee4; border-radius: 11px; color: #886044; font-size: 13px; }
.result { background: #f5f8ef; border-color: #dde6cf; }
.score { font-size: 40px; font-weight: 650; color: #49664a; }
.score-unit { font-size: 15px; font-weight: 400; color: #7b886f; }
.band { font-size: 14px; font-weight: 600; color: #5c6b4f; margin-top: 6px; }
.guidance { font-size: 13px; color: #53664a; line-height: 1.8; margin-top: 10px; }
.notice { font-size: 12px; color: #886044; background: #f8eee4; border-radius: 10px; padding: 12px; margin-top: 14px; line-height: 1.8; }
.referral { margin-top: 16px; padding-top: 14px; border-top: 1px solid #e0e6d0; }
.referral-title { font-size: 13px; font-weight: 600; color: #5a4a33; margin-bottom: 6px; }
.history-item { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 10px 0; border-bottom: 1px solid #eef0e6; font-size: 13px; color: #43563f; }
.history-item:last-of-type { border-bottom: 0; }
.source-url { color: #526c47; overflow-wrap: anywhere; font-size: 11px; }
button[disabled] { opacity: .55; cursor: default; }
@media(max-width: 720px) { .screening-page { padding-left: 20px; padding-right: 20px; }.page-title { font-size: 24px; }.panel { padding: 20px; }.options { flex-wrap: wrap; }.option { min-width: 70px; } }
@media(max-width: 360px) { .screening-page { padding-left: 15px; padding-right: 15px; }.page-title { font-size: 21px; }.panel { padding: 16px; }.score { font-size: 34px; } }
</style>
