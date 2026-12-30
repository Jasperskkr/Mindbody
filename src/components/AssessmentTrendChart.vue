<script setup lang="ts">
import { computed, ref } from 'vue'
import type { AssessmentScoreTrend } from '../utils/assessment-trend'

const props = defineProps<{ trend: AssessmentScoreTrend }>()
const expanded = ref(false)
const latest = computed(() => props.trend.points.length ? props.trend.points[props.trend.points.length - 1] : null)
const direction = computed(() => {
  const meaning = props.trend.higherIsBetter
    ? '分数越高，提示相关状态越好（如幸福感）。'
    : '分数越高，提示相关困扰可能越明显。'
  return `${props.trend.label}：0–${props.trend.max} 分；${meaning}仅供自我观察，不是诊断。`
})
const chartSummary = computed(() => `${props.trend.label}分数趋势，共 ${props.trend.count} 次测评。`)
function barHeight(score: number) {
  if (props.trend.max <= 0) return '0%'
  return `${Math.max(0, Math.min(100, score / props.trend.max * 100))}%`
}
function showDate(index: number) {
  const last = props.trend.points.length - 1
  return index === 0 || index === Math.floor(last / 2) || index === last
}
function toggle() { expanded.value = !expanded.value }
</script>

<template>
  <view class="trend-card">
    <view class="heading"><text class="title" role="heading" aria-level="3">{{ trend.label }} 分数趋势</text><text class="unit">{{ trend.unit }}</text></view>
    <text class="direction">{{ direction }}</text>
    <view class="summary">
      <text>已测 {{ trend.count }} 次</text>
      <text v-if="latest">最近 {{ latest.score }} 分{{ latest.bandLabel ? ` · ${latest.bandLabel}` : '' }}</text>
      <text v-if="trend.change !== null">首末 {{ trend.change > 0 ? '+' : '' }}{{ trend.change }} 分</text>
    </view>
    <view v-if="trend.count" class="chart" role="img" :aria-label="chartSummary">
      <view class="axis" aria-hidden="true"><text>{{ trend.max }}</text><text>0</text></view>
      <view class="plot" aria-hidden="true">
        <view v-for="(point, index) in trend.points" :key="point.date" class="column">
          <view class="bar" :style="{ height: barHeight(point.score) }" />
          <text v-if="showDate(index)" class="date-label" :class="{ first: index === 0, last: index === trend.points.length - 1 }">{{ point.date.slice(5) }}</text>
        </view>
      </view>
    </view>
    <text v-if="!trend.count" class="insufficient">还没有测评结果，暂时没有趋势数据。</text>
    <text v-else-if="trend.count === 1" class="insufficient">仅有 1 次测评，暂不足以观察变化。</text>
    <button class="values-button" role="button" tabindex="0" :aria-expanded="expanded" :aria-label="`${expanded ? '收起' : '查看'}${trend.label}历次分数`" @click="toggle" @keyup.enter.stop.prevent="toggle" @keydown.space.prevent @keyup.space.stop.prevent="toggle">{{ expanded ? '收起历次分数 ↑' : '查看历次分数 ↓' }}</button>
    <view v-if="expanded" class="values" role="table" :aria-label="`${trend.label}历次分数`">
      <view class="value-row" role="row"><text role="columnheader">日期</text><text role="columnheader">分数（{{ trend.unit }}）</text><text role="columnheader">区间</text></view>
      <view v-for="point in trend.points" :key="point.date" class="value-row" role="row"><text role="cell">{{ point.date }}</text><text role="cell">{{ point.score }}</text><text role="cell">{{ point.bandLabel ?? '—' }}</text></view>
    </view>
    <text class="note">分数会随当天状态与作答变化，只用于自我观察；不同量表分数不可直接比较，也不构成诊断。</text>
  </view>
</template>

<style scoped>
.trend-card { padding: 20px; border: 1px solid #e0e6d6; border-radius: 17px; background: #fbfcf7; min-width: 0; }
.trend-card button { margin: 8px 0 0; }
.trend-card button::after { border: 0; }
.heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.title { font-size: 16px; font-weight: 600; color: #3e593e; }
.unit { color: var(--muted); font-size: 12px; }
.direction, .note, .insufficient { display: block; color: var(--muted); font-size: 12px; margin-top: 8px; line-height: 1.7; }
.summary { display: flex; gap: 8px; justify-content: space-between; flex-wrap: wrap; color: #5f7256; font-size: 12px; margin-top: 16px; }
.chart { display: flex; gap: 10px; height: 140px; margin: 18px 0 28px; }
.axis { display: flex; flex-direction: column; justify-content: space-between; color: var(--muted); font-size: 12px; width: 18px; flex-shrink: 0; }
.plot { display: flex; gap: 3px; flex: 1; min-width: 0; border-bottom: 1px solid #ccd5c0; background: repeating-linear-gradient(to top,transparent 0,transparent calc(50% - 1px),#e8eddf calc(50% - 1px),#e8eddf 50%); }
.column { flex: 1; position: relative; min-width: 0; }
.bar { position: absolute; bottom: 0; width: 100%; max-width: 20px; left: 50%; transform: translateX(-50%); background: #629e88; border-radius: 4px 4px 0 0; min-height: 3px; }
.date-label { position: absolute; bottom: -24px; left: 50%; transform: translateX(-50%); white-space: nowrap; font-size: 12px; color: var(--muted); }
.date-label.first { left: 0; transform: none; }
.date-label.last { left: auto; right: 0; transform: none; }
.insufficient { padding: 10px; border-radius: 8px; background: #f1f4e9; }
.values-button { background: transparent; padding: 11px 0; min-height: 44px; color: #566f49; font-size: 12px; cursor: pointer; margin-top: 8px; }
.values { border-top: 1px solid #e5eadc; font-size: 12px; color: var(--muted); }
.value-row { display: flex; justify-content: space-between; gap: 10px; border-bottom: 1px solid #eff2e9; padding: 7px 0; overflow-wrap: anywhere; }
.note { font-size: 12px; }
@media (max-width: 360px) { .trend-card { padding: 15px; } .plot { gap: 2px; } }
</style>
