<script setup lang="ts">
import PageHeader from '../../components/PageHeader.vue'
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
  <view class="list-page mb-page">
    <PageHeader title="测评中心" icon="screening" @back="goHome">选择想了解的方面。结果只保存在本机，供自我观察，不构成诊断。</PageHeader>
    <view v-if="loading" class="mb-panel" role="status">正在读取本地测评记录…</view>
    <view v-else-if="readError" class="mb-panel error" role="alert"><text>{{ readError }}</text><button @click="refresh" role="button" tabindex="0" @keyup.enter.stop.prevent="refresh" @keydown.space.prevent @keyup.space.stop.prevent="refresh">重新读取</button></view>
    <view v-else>
      <view v-for="category in categories" :key="category" class="group">
        <text class="group-title" role="heading" aria-level="2">{{ categoryLabel[category] }}</text>
        <text class="group-note">{{ categoryNote[category] }}</text>
        <button v-for="scale in assessmentScales.filter(item => item.category === category)" :key="scale.id" class="mb-panel scale-card" @click="openScale(scale.id)" role="button" tabindex="0" @keyup.enter.stop.prevent="openScale(scale.id)" @keydown.space.prevent @keyup.space.stop.prevent="openScale(scale.id)">
          <view class="scale-copy">
            <text class="scale-name">{{ scale.name }}</text>
            <text class="scale-desc">{{ scale.instruction }}</text>
            <text class="scale-meta">{{ scale.items.length }} 题 · {{ historyCount[scale.id] ? `已测 ${historyCount[scale.id]} 次` : '尚未测过' }}</text>
          </view>
          <text class="scale-arrow" aria-hidden="true">›</text>
        </button>
      </view>
    </view>
  </view>
</template>

<style scoped>
.group-title, .group-note, .scale-name, .scale-desc, .scale-meta { display: block; }
.error { background: #faf0e8; color: #895437; }
.group { margin-bottom: 26px; }
.group-title { font-size: 18px; font-weight: 600; color: #43563f; }
.group-note { font-size: 13px; color: var(--muted); margin: 6px 0 12px; }
.scale-card { display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; margin-bottom: 10px; }
.scale-card:active { background: #f0f3e9; }
.scale-copy { flex: 1; min-width: 0; }
.scale-name { font-size: 16px; font-weight: 600; color: #3a4f3b; }
.scale-desc { font-size: 13px; color: var(--muted); margin-top: 4px; }
.scale-meta { font-size: 13px; color: var(--accent); font-weight: 600; margin-top: 6px; }
.scale-arrow { color: #8a977b; font-size: 20px; }
@media (hover: hover) { .scale-card:hover { border-color: #9dc6b4; } }
</style>
