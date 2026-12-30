<script setup lang="ts">
import type { ScaleValue } from '../types/health'

const props = defineProps<{
  title: string
  direction: string
  labels: readonly string[]
  modelValue?: ScaleValue
  disabled: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [value: ScaleValue | undefined] }>()
const scores: ScaleValue[] = [1, 2, 3, 4, 5]

function select(value: ScaleValue | undefined) {
  if (!props.disabled) emit('update:modelValue', value)
}
</script>

<template>
  <view class="scale-field">
    <view class="field-heading">
      <text class="field-title" role="heading" aria-level="2">{{ title }}</text>
      <text v-if="modelValue === undefined" class="optional">未填写</text>
      <button v-else class="clear-button" role="button" :tabindex="disabled ? -1 : 0" :disabled="disabled"
        :aria-label="`清空${title}`" @click="select(undefined)" @keyup.enter.stop.prevent="select(undefined)"
        @keydown.space.prevent @keyup.space.stop.prevent="select(undefined)">清空</button>
    </view>
    <view class="score-grid" role="group" :aria-label="`${title}，${direction}`">
      <button
        v-for="score in scores"
        :key="score"
        class="score-button"
        :class="{ selected: modelValue === score }"
        role="button"
        :tabindex="disabled ? -1 : 0"
        :disabled="disabled"
        :aria-label="`${title} ${score} ${labels[score - 1]}`"
        :aria-pressed="modelValue === score"
        @click="select(score)"
        @keyup.enter.stop.prevent="select(score)"
        @keydown.space.prevent
        @keyup.space.stop.prevent="select(score)"
      >
        <text class="score-number">{{ score }}</text>
        <text class="score-label">{{ labels[score - 1] }}</text>
      </button>
    </view>
  </view>
</template>

<style scoped>
.scale-field { margin-bottom: 12px; }
.field-heading { display: flex; align-items: center; justify-content: space-between; min-height: 44px; }
.field-title { font-size: 17px; font-weight: 600; }
.optional { font-size: 13px; color: var(--muted); }
.clear-button { background: transparent; padding: 8px; text-decoration: underline; font-size: 13px; }
.score-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
.score-button { width: 100%; padding: 9px 0; background: #f0f5f0; color: #35544a; }
.score-button.selected { background: var(--accent); color: white; }
.score-number, .score-label { display: block; }
.score-number { font-size: 20px; line-height: 1.25; font-weight: 600; }
.score-label { font-size: 13px; margin-top: 3px; }
@media (max-width: 360px) {
  .score-grid { gap: 5px; }
  .score-label { font-size: 12px; }
}
</style>
