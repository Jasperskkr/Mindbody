<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { kinds, type Experiment } from './types'

const topics = ['太极和睡眠', '睡眠研究', '注意力', '社会支持', '天气预报']
const steps = [
  ['双域检索', '两边各命中了什么？', '分别在心理学和中医卡片中匹配关键词。各域独立排名，留意哪些词触发了命中。'],
  ['助手决策', '哪里还缺研究？', '查看每一侧的研究卡和可用关键词。开启补查时，每域最多再查一次，补查不会覆盖首轮结果。'],
  ['引用对读', '这两份证据能说明什么？', '每域优先选择研究卡，否则取首条。按候选 ID 取回摘要与出处，阅读局限，再判断证据能支持什么。'],
]
const domains = [
  { id: 'psychology', name: '心理学', en: 'Psychology' },
  { id: 'tcm', name: '中医', en: 'Traditional Chinese Medicine' },
] as const
const topic = ref(topics[0])
const followUp = ref(true)
const step = ref(0)
const navigation = ref<HTMLElement>()

async function showStep(index: number) {
  step.value = index
  await nextTick()
  if (window.innerWidth <= 700 || (navigation.value?.getBoundingClientRect().top ?? 0) < 0) {
    navigation.value?.scrollIntoView({ block: 'start' })
  }
}
const busy = ref(false)
const error = ref('')
const result = ref<Experiment | null>(null)
const columns = computed(() => {
  const data = result.value
  return data ? domains.map(d => ({ ...d, ...data.domains[d.id] })) : []
})
watch([topic, followUp], () => {
  result.value = null
  error.value = ''
  step.value = 0
})

async function start() {
  if (busy.value || !topic.value.trim()) return
  result.value = null
  error.value = ''
  busy.value = true
  step.value = 0
  try {
    const res = await fetch('/api/experiment', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: topic.value.trim(), followUp: followUp.value }),
    })
    const data = await res.json()
    if (res.ok) {
      result.value = data
      await showStep(0)
    } else error.value = data.message || '请从本机工作台重新打开。'
  } catch {
    error.value = '工作台暂时无法访问，请检查本机服务后重试。'
  } finally { busy.value = false }
}
</script>

<template>
  <header>
    <div class="brand">
      <img src="./book.svg" width="35" height="35" alt="">
      MindBody <span>Research Lab</span>
    </div>
    <span class="local">本机实验</span>
  </header>
  <main>
    <div class="intro">
      <div>
        <small>V0.95　/　第一课</small>
        <h1>双领域检索实验</h1>
        <p>用一个主题，分别查找心理学和中医资料。</p>
      </div>
      <svg class="paths" viewBox="0 0 275 88" aria-hidden="true" fill="none" stroke-width="1.6">
        <path d="M5 44 C72 44 61 10 119 10 S205 44 268 44" stroke="#217461"/>
        <path d="M5 44 C72 44 61 78 119 78 S205 44 268 44" stroke="#b8612c"/>
        <g stroke="#c3c6b8" stroke-dasharray="3 5"><path d="M119 10V78M5 44H268"/></g>
        <circle cx="119" cy="10" r="6" fill="#217461"/><circle cx="119" cy="78" r="6" fill="#ba622d"/>
        <g stroke="#244a43" fill="#faf8ef"><circle cx="6" cy="44" r="5"/><circle cx="268" cy="44" r="5"/></g>
      </svg>
    </div>
    <form @submit.prevent="start">
      <div class="line">
        <label for="topic">研究主题</label>
        <label class="toggle"><input v-model="followUp" type="checkbox" :disabled="busy">允许助手补查</label>
      </div>
      <div class="search">
        <input id="topic" v-model="topic" type="text" autocomplete="off" maxlength="100" placeholder="输入公开主题" :disabled="busy">
        <button class="primary" :disabled="busy || !topic.trim()">{{ busy ? '检索中…' : '运行实验' }} <span>→</span></button>
      </div>
      <div class="presets">
        <button v-for="t in topics" :key="t" type="button" :disabled="busy" :aria-pressed="topic === t" @click="topic = t">{{ t }}</button>
      </div>
      <p class="hint">只输入公开主题。运行时仅提交给本机服务，不读取健康记录，不调用模型。</p>
      <p v-if="error" role="alert">{{ error }}</p>
    </form>
    <section v-if="!result" class="guide">
      <h2>先做一个预测</h2>
      <p>哪一侧会先找到研究卡？另一侧会补查吗？</p>
      <div class="lessons">
        <div v-for="([title, heading], i) in steps" :key="title">
          <small>0{{ i + 1 }}　{{ title }}</small>
          <strong>{{ heading }}</strong>
        </div>
      </div>
    </section>
    <section v-else>
      <nav ref="navigation" aria-label="实验回放">
        <button v-for="([label], i) in steps" :key="label" :aria-pressed="step === i" @click="showStep(i)">
          <span>0{{ i+1 }}</span> {{ label }}
        </button>
      </nav>
      <div aria-live="polite">
        <h2>{{ steps[step][1] }}</h2>
        <p>{{ steps[step][2] }}</p>
        <div v-if="step === 2" class="note"><strong>{{ result.status }}</strong> · {{ result.note }}</div>
      </div>
      <div class="grid">
        <article v-for="d in columns" :key="d.id" :class="d.id">
          <h3>{{ d.name }} <small>{{ d.en }}</small></h3>
          <template v-if="step === 0">
            <p class="info">首轮命中 {{ d.first.length }} / {{ result.topK[d.id] }} 张</p>
            <div v-for="hit in d.first" :key="hit.id" class="hit">
              <small>{{ kinds[hit.kind] }} · {{ hit.id }}</small>
              <h4>{{ hit.title }}</h4>
              <p>命中词　{{ hit.matched.join('、') }}</p>
            </div>
            <p v-if="!d.first.length">本域没有匹配卡片。</p>
          </template>
          <template v-else-if="step === 1">
            <h4>{{ d.query ? '补查「' + d.query + '」' : '停止检索' }}</h4>
            <p>{{ d.reason }}</p>
            <div v-for="hit in d.added" :key="hit.id" class="hit">
              <small>新增研究 · {{ hit.id }}</small>
              <h4>{{ hit.title }}</h4>
              <p>命中词　{{ hit.matched.join('、') }}</p>
            </div>
            <p v-if="d.query && !d.added.length">补查未新增研究卡。</p>
          </template>
          <template v-else-if="d.citation">
            <small>{{ d.citation.id }} · v{{ d.citation.version }} · {{ d.added.length ? '补查' : '首轮' }}</small>
            <h4>{{ d.citation.title }}</h4>
            <p class="summary"><strong>{{ kinds[d.citation.kind] }}　</strong>{{ d.citation.summary }}</p>
            <dl v-if="d.citation.study">
              <dt>设计</dt><dd>{{ d.citation.study.design }}</dd>
              <dt>人群</dt><dd>{{ d.citation.study.population }}</dd>
              <dt>对照</dt><dd>{{ d.citation.study.comparison }}</dd>
              <dt>指标</dt><dd>{{ d.citation.study.outcome }}</dd>
            </dl>
            <p class="limit"><strong>局限　</strong>{{ d.citation.limit }}</p>
            <div class="source">
              <small>{{ d.citation.sourceId }} · v{{ d.citation.sourceVersion }}</small>
              <a :href="d.citation.source.url" target="_blank" rel="noopener noreferrer">{{ d.citation.source.title }} ↗</a>
              <p>{{ d.citation.source.publisher }}</p>
              <p v-if="d.citation.study">{{ d.citation.study.authors }} ({{ d.citation.study.year }}) · DOI {{ d.citation.study.doi }}</p>
              <p>定位　{{ d.citation.source.locator }}</p>
              <p>来源已核对 · {{ d.citation.professionalReview === 'approved' ? '已专业审核' : '尚未专业审核' }}</p>
            </div>
          </template>
          <p v-else>无候选，未生成引文。</p>
        </article>
      </div>
      <div class="end">
        <small>共检索 {{ result.searches }} 次 · 快照 {{ result.knowledgeHash.slice(0, 12) }}</small>
        <button class="primary" @click="showStep((step + 1) % 3)">{{ ['查看助手决策 →', '对读引用 →', '回看首轮 ↺'][step] }}</button>
      </div>
    </section>
    <footer>关键词检索 · 规则调度 · 模板对读　/　仅供研究学习</footer>
  </main>
</template>
