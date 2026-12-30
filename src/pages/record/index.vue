<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/PageHeader.vue'
import ScaleField from '../../components/ScaleField.vue'
import { scaleLabels } from '../../data/scales'
import type { DailyRecord, DailyRecordForm } from '../../types/health'
import { loadDailyRecord, saveDailyRecord } from '../../storage/daily-records'
import { formatLocalDate, getLocalDateKey } from '../../utils/date'
import { BODY_NOTE_MAX_LENGTH, parseRecordForm } from '../../utils/record-validation'

const date = ref(getLocalDateKey())
const dateLabel = ref(formatLocalDate(new Date()))
const form = reactive<DailyRecordForm>({ sleepHours: '', bodyNote: '' })
const savedRecord = ref<DailyRecord | null>(null)
const loading = ref(true)
const saving = ref(false)
const readError = ref('')
const feedback = ref('')
const feedbackKind = ref<'success' | 'error'>('success')
const busy = computed(() => loading.value || saving.value || !!readError.value)

// 只统计填写项，不计分。睡眠输入为字符串，'0' 也属于已填写。
const filledCount = computed(() => {
  const values = [form.mood, form.stress, form.energy, form.sleepHours.trim(), form.bodyNote.trim()]
  return values.filter(value => value !== undefined && value !== '').length
})

// 改动后清除旧的“已保存”提示；实际保存的内容不会随输入自动改写。
watch(form, () => { feedback.value = '' })

async function readRecord() {
  loading.value = true
  readError.value = ''
  feedback.value = ''
  date.value = getLocalDateKey()
  dateLabel.value = formatLocalDate(new Date())
  try {
    const record = await loadDailyRecord(date.value)
    savedRecord.value = record
    Object.assign(form, {
      mood: record?.mood,
      stress: record?.stress,
      energy: record?.energy,
      sleepHours: record?.sleepHours === undefined ? '' : String(record.sleepHours),
      bodyNote: record?.bodyNote ?? '',
    })
  } catch (error) {
    readError.value = error instanceof Error ? error.message : '读取失败，请重试。'
  } finally {
    loading.value = false
  }
}

onShow(() => { void readRecord() })

async function saveRecord() {
  if (busy.value) return
  feedback.value = ''
  feedbackKind.value = 'error'
  if (date.value !== getLocalDateKey()) {
    feedback.value = '日期已变化，请刷新或重新进入记录页后填写今天的状态。'
    return
  }

  const result = parseRecordForm(form, date.value)
  if (!result.ok) {
    feedback.value = result.message
    return
  }
  saving.value = true
  try {
    savedRecord.value = await saveDailyRecord(result.value)
    feedbackKind.value = 'success'
    feedback.value = '已保存到本机。'
  } catch (error) {
    feedback.value = error instanceof Error ? error.message : '保存失败，输入内容仍保留，请重试。'
  } finally {
    saving.value = false
  }
}

function goHome() {
  // 刷新后页面栈可能只有记录页，直接指定首页比依赖浏览器历史更可靠。
  uni.reLaunch({
    url: '/pages/index/index',
    fail: () => uni.showToast({ title: '暂时无法返回首页，请重试。', icon: 'none' }),
  })
}
</script>

<template>
  <view class="record-page mb-page">
    <PageHeader title="每日记录" icon="mood" @back="goHome">{{ dateLabel }}</PageHeader>

    <view v-if="loading" class="mb-panel message-card" role="status">正在读取今天的本地记录…</view>
    <view v-else-if="readError" class="mb-panel message-card error-card" role="alert">
      <text class="mb-title">暂时无法读取</text>
      <text>{{ readError }}</text>
      <button
        class="retry-button" role="button" tabindex="0"
        @click="readRecord" @keyup.enter.stop.prevent="readRecord"
        @keydown.space.prevent @keyup.space.stop.prevent="readRecord"
      >重新读取</button>
    </view>

    <view v-else class="mb-panel form-card">
      <text class="mb-muted">{{ savedRecord ? '已读取今天的记录，再次保存将更新原记录。' : '任选一项开始，未填写的项目会保持空白。' }}</text>

      <ScaleField
        v-model="form.mood" title="情绪" direction="1 很低落 → 5 很愉快，分数越高情绪越愉快。"
        :labels="scaleLabels.mood" :disabled="busy"
      />
      <ScaleField
        v-model="form.stress" title="压力" direction="1 很放松 → 5 很强，分数越高压力越强。"
        :labels="scaleLabels.stress" :disabled="busy"
      />
      <ScaleField
        v-model="form.energy" title="精力" direction="1 很疲惫 → 5 很充沛，分数越高精力越充沛。"
        :labels="scaleLabels.energy" :disabled="busy"
      />

      <view class="text-field">
        <view class="field-heading"><text class="field-title">睡眠时长</text><text class="optional">可跳过</text></view>
        <view class="sleep-input-wrap">
          <input
            v-model="form.sleepHours" class="sleep-input" type="text" inputmode="decimal"
            aria-label="睡眠时长（小时）" placeholder="例如 7.5" :maxlength="20" :disabled="busy"
          />
          <text class="input-unit">小时</text>
        </view>
        <text class="empty-hint">昨晚睡眠可填 0–24 小时，支持小数。0 表示没有睡眠。</text>
      </view>

      <view class="text-field body-field">
        <view class="field-heading"><text class="field-title">身体感受</text><text class="optional">可跳过</text></view>
        <textarea
          v-model="form.bodyNote" class="body-input" aria-label="身体感受"
          placeholder="例如：今天散步后，身体感觉轻松了一些。"
          :maxlength="BODY_NOTE_MAX_LENGTH" :disabled="busy" :auto-height="true"
        />
        <text class="character-count">{{ form.bodyNote.length }} / {{ BODY_NOTE_MAX_LENGTH }}</text>
      </view>

      <view class="save-bar">
        <view v-if="feedback" class="feedback" :class="feedbackKind" :role="feedbackKind === 'error' ? 'alert' : 'status'" aria-live="polite">
          {{ feedback }}
        </view>
        <view class="save-row">
          <button v-if="feedback && feedbackKind === 'success'" class="return-home" role="button" tabindex="0"
            @click="goHome" @keyup.enter.stop.prevent="goHome" @keydown.space.prevent @keyup.space.stop.prevent="goHome">返回首页</button>
          <text v-else class="count">已填 {{ filledCount }} / 5 项</text>
          <button class="mb-primary save-button" role="button" :tabindex="busy ? -1 : 0" :disabled="busy" :loading="saving"
            @click="saveRecord" @keyup.enter.stop.prevent="saveRecord"
            @keydown.space.prevent @keyup.space.stop.prevent="saveRecord"
          >{{ saving ? '正在保存…' : '保存今天的记录' }}</button>
        </view>
      </view>
    </view>

    <view class="privacy-note">
      <text class="privacy-title">这份记录，留在你身边。</text>
      <text>保存只写入当前浏览器或设备；身心洞察仅在你另行明确授权后传输必要摘要。清理浏览器数据或更换浏览器后，记录可能无法找回；本地存储未加密。</text>
      <text class="overview-note">保存成功后返回首页，即可在今日概览中看到这份记录。</text>
    </view>
  </view>
</template>

<style scoped>
.record-page { max-width: 700px; }
.field-heading, .sleep-input-wrap, .save-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.field-heading { margin: 20px 0 9px; }
.field-title { font-size: 17px; font-weight: 600; }
.optional, .empty-hint, .character-count, .privacy-note { font-size: 13px; color: var(--muted); }
.sleep-input-wrap, .body-input { box-sizing: border-box; width: 100%; padding: 12px; font-size: 16px; border: 1px solid #cddcd2; border-radius: 12px; background: #fafbf8; }
.sleep-input { flex: 1; min-width: 0; font-size: 16px; }
.input-unit { color: var(--muted); }
.body-input { min-height: 100px; line-height: 1.65; }
.sleep-input-wrap:focus-within, .body-input:focus-within { outline: 2px solid var(--accent); }
.empty-hint, .character-count, .privacy-note text { display: block; margin-top: 6px; }
.character-count { text-align: right; }
.form-card { padding-bottom: 0; }
.save-bar { padding: 14px 0; background: white; margin-top: 12px; border-top: 1px solid var(--line); }
.count { font-size: 14px; color: var(--muted); }
.save-button { flex: 1; max-width: 300px; padding: 12px 6px; font-size: 16px; }
.return-home { padding: 10px; }
.feedback { font-size: 14px; padding-bottom: 8px; }
.error, .error-card { color: #983d2b; }
.success { color: var(--accent); }
.retry-button { margin-top: 12px; }
.privacy-title { font-weight: 600; color: var(--ink); }
@media (max-width: 720px) and (min-height: 460px) {
  .save-bar {
    position: sticky;
    bottom: 0;
    z-index: 4;
    margin-inline: -12px;
    padding: 12px 12px calc(12px + env(safe-area-inset-bottom));
    box-shadow: 0 -12px 12px -14px #2c423d44;
    border-radius: 0 0 15px 15px;
  }
  .sleep-input-wrap, .body-input, .form-card button { scroll-margin-bottom: 108px; }
}
</style>
