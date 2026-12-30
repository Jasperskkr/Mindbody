<script setup lang="ts">
defineProps<{ title: string; icon: string; backLabel?: string }>()
const emit = defineEmits<{ back: [] }>()
</script>

<template>
  <view class="heading">
    <view class="nav">
      <button role="button" tabindex="0" @click="emit('back')" @keyup.enter.stop.prevent="emit('back')"
        @keydown.space.prevent @keyup.space.stop.prevent="emit('back')">
        <view class="chevron" aria-hidden="true" />{{ backLabel || '返回首页' }}
      </button>
      <view class="mb-brand"><image src="/static/mark.svg" aria-hidden="true" />MindBody</view>
    </view>
    <view class="title-row" :class="{ long: title.length > 10 }">
      <image :src="'/static/icons/' + icon + '.svg'" aria-hidden="true" />
      <text role="heading" aria-level="1">{{ title }}</text>
    </view>
    <view class="subtitle"><slot /></view>
  </view>
</template>

<style scoped>
.nav, .nav button, .title-row { display: flex; align-items: center; }
.nav { justify-content: space-between; min-height: 70px; border-bottom: 1px solid var(--line); }
.nav button { padding-left: 4px; background: transparent; gap: 7px; }
.chevron { width: 9px; height: 9px; border: solid var(--accent); border-width: 0 0 2px 2px; transform: rotate(45deg); }
.mb-brand { font-size: 18px; }
.mb-brand image { width: 25px; height: 25px; }
.title-row { gap: 10px; font-size: 28px; font-weight: 650; line-height: 1.35; margin-top: 26px; }
.title-row image { width: 30px; height: 30px; flex: none; }
.subtitle { font-size: 15px; color: var(--muted); margin: 9px 0 22px; }
@media(max-width: 720px) {
  .nav { min-height: 56px; }
  .title-row { font-size: 23px; margin-top: 18px; }
  .title-row.long { font-size: clamp(18px, 5.6vw, 23px); gap: 7px; }
  .title-row image { width: 25px; height: 25px; }
  .subtitle { font-size: 14px; margin-bottom: 16px; }
}
</style>
