<script setup lang="ts">
import type { Study } from '../types/knowledge'

defineProps<{ study: Study }>()
</script>

<template>
  <view class="study">
    <text class="design">{{ study.design }}</text>
    <text>研究对象　{{ study.population }}</text>
    <text>比较方式　{{ study.comparison }}</text>
    <text>测量指标　{{ study.outcome }}</text>
    <text>{{ study.authors }} · {{ study.year }}</text>
    <text selectable>DOI {{ study.doi }}</text>
  </view>
</template>

<style scoped>
.study { padding: 14px; margin: 12px 0; background: #f2f6f2; border-radius: 12px; color: var(--muted); font-size: 13px; overflow-wrap: anywhere; }
.study text { display: block; margin-top: 5px; }
.study .design { font-weight: 600; color: var(--ink); margin-top: 0; }
</style>
