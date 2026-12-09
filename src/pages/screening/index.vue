<script setup lang="ts">
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { assessmentScales, categoryLabel, categoryNote } from '../../data/assessments'
import type { AssessmentCategory } from '../../types/screening'
import { listAssessments } from '../../storage/screening'

const historyCount = ref<Record<string, number>>({})
const loading = ref(true)
const readError = ref('')

const categories: AssessmentCategory[] = ['screening', 'constitution', 'personality']

async function refresh() {
  loading.value = true
  readError.value = ''
  try {
    const counts: Record<string, number> = {}
    for (const scale of assessmentScales) {
      counts[scale.id] = (await listAssessments(scale.id)).length
    }
    historyCount.value = counts
  } catch (reason) {
    readError.value = reason instanceof Error ? reason.message : '读取测评记录失败，请重试。'
  } finally {
    loading.value = false
  }
}
onShow(() => { void refresh() })

function openScale(id: string) {
  uni.navigateTo({ url: `/pages/screening/take?scaleId=${id}`, fail: () => uni.showToast({ title: '暂时无法打开测评，请重试。', icon: 'none' }) })
}
function goHome() { uni.reLaunch({ url: '/pages/index/index' }) }
</script>

<template>
  <view class="list-page">
    <view class="nav"><button @click="goHome" role="button" tabindex="0" @keyup.enter.stop.prevent="goHome">← 返回首页</button><text class="brand">MindBody</text></view>
    <text class="eyebrow">ASSESSMENTS FOR SELF-UNDERSTANDING</text>
    <text class="page-title" role="heading" aria-level="1">测评中心</text>
    <text class="intro">用经过筛选的自评工具了解自己的状态与倾向。所有结果仅供自我观察与参考，<text class="strong">不构成诊断</text>；健康相关的测评都附带求助转介。</text>

    <view v-if="loading" class="panel" role="status">正在读取本地测评记录…</view>
    <view v-else-if="readError" class="panel error" role="alert"><text>{{ readError }}</text><button @click="refresh" role="button" tabindex="0" @keyup.enter.stop.prevent="refresh">重新读取</button></view>
    <view v-else>
      <view v-for="category in categories" :key="category" class="group">
        <text class="group-title" role="heading" aria-level="2">{{ categoryLabel[category] }}</text>
        <text class="group-note">{{ categoryNote[category] }}</text>
        <button v-for="scale in assessmentScales.filter(item => item.category === category)" :key="scale.id" class="scale-card" @click="openScale(scale.id)" role="button" tabindex="0" @keyup.enter.stop.prevent="openScale(scale.id)">
          <view class="scale-copy">
            <text class="scale-name">{{ scale.name }}</text>
            <text class="scale-desc">{{ scale.instruction }}</text>
            <text class="scale-meta">{{ scale.items.length }} 题 · {{ historyCount[scale.id] ? `已测 ${historyCount[scale.id]} 次` : '尚未测过' }}</text>
          </view>
          <text class="scale-arrow" aria-hidden="true">↗</text>
        </button>
      </view>
    </view>
  </view>
</template>

<style scoped>
.list-page { max-width: 760px; margin: 0 auto; padding: calc(24px + env(safe-area-inset-top)) 24px 40px; }
.list-page button { margin: 0; min-height: 44px; cursor: pointer; padding: 11px 15px; border-radius: 11px; background: #eaf0e1; color: #486343; font-size: 13px; }
.list-page button::after { border: 0; }
.nav { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 35px; }
.nav button { background: transparent; padding-left: 0; }
.brand { font-size: 22px; font-weight: 650; }
.eyebrow, .page-title, .intro, .group-title, .group-note, .scale-name, .scale-desc, .scale-meta { display: block; }
.eyebrow { font-size: 10px; letter-spacing: 1.5px; color: #7b886f; }
.page-title { font-size: 27px; margin: 10px 0; font-weight: 600; }
.intro { font-size: 13px; color: #75806c; margin-bottom: 26px; line-height: 1.8; }
.intro .strong { font-weight: 650; color: #5c6b4f; }
.panel { padding: 24px; border: 1px solid #e0e6d6; border-radius: 20px; background: #fffefa; margin: 0 0 18px; min-width: 0; overflow-wrap: anywhere; }
.error { background: #faf0e8; color: #895437; }
.group { margin-bottom: 26px; }
.group-title { font-size: 16px; font-weight: 600; color: #43563f; }
.group-note { font-size: 11px; color: #7b856f; margin: 6px 0 12px; }
.scale-card { display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; background: #fffefa; border: 1px solid #e3e7db; border-radius: 16px; padding: 16px 18px; margin-bottom: 10px; }
.scale-card:active { background: #f0f3e9; }
.scale-copy { flex: 1; min-width: 0; }
.scale-name { font-size: 15px; font-weight: 600; color: #3a4f3b; }
.scale-desc { font-size: 12px; color: #7a8371; margin-top: 4px; }
.scale-meta { font-size: 11px; color: #97a087; margin-top: 6px; }
.scale-arrow { color: #8a977b; font-size: 20px; }
@media(max-width: 720px) { .list-page { padding-left: 20px; padding-right: 20px; }.page-title { font-size: 24px; } }
@media(max-width: 360px) { .list-page { padding-left: 15px; padding-right: 15px; }.page-title { font-size: 21px; } }
</style>
