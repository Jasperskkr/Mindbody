const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createRuntime, memoryStorage } = require('./helpers.cjs')
const run = createRuntime({})
const { knowledgeCards, knowledgeHash, retrieveCards, validateInsight, localInsight } = run.load('src/utils/insight.ts')
const { buildDailyContext } = run.load('src/utils/daily-context.ts')
const context = buildDailyContext([{ date:'2026-11-19', mood:4, createdAt:'2026-11-19T00:00:00Z', updatedAt:'2026-11-19T00:00:00Z' }], '2026-11-19')

test('per-domain Top-K retains TCM despite many psychology cards and excludes lifecycle/review failures', () => {
  const psy = knowledgeCards.find(card => card.domain === 'psychology')
  const corpus = [...knowledgeCards, ...Array.from({length:30}, (_,i)=>({...psy,id:`PSY-TEST-${i}`,keywords:['测试']})),
    {...psy,id:'PSY-ARCHIVED',lifecycle:'archived'}, {...psy,id:'PSY-REJECTED',review:{...psy.review,status:'rejected'}}]
  const result = retrieveCards(context,'combined','测试',corpus,{psychology:3,tcm:1})
  assert.equal(result.filter(card=>card.domain==='psychology').length,3)
  assert.equal(result.filter(card=>card.domain==='tcm').length,1)
  assert.ok(result.every(card=>!['PSY-ARCHIVED','PSY-REJECTED'].includes(card.id)))
  assert.deepEqual(retrieveCards(context,'combined','',[]),[])
  assert.throws(()=>retrieveCards(context,'combined','',corpus,{psychology:0,tcm:1}))
})

test('mismatched service knowledge hash prevents health POST before explicit consent', async () => {
  let posts = 0,gets = 0
  const info = {schemaVersion:1,defaultMode:'mock',llmEnabled:false,providerHost:null,model:null,storesHealthData:false,knowledgeHash:'0'.repeat(64)}
  const runtime = createRuntime({request(options) { options.method==='POST'?posts++:gets++; options.success({statusCode:200,data:info}) }})
  await assert.rejects(runtime.load('src/services/insight-api.ts').loadServiceInfo(),/知识库版本不一致/)
  assert.equal(gets,1)
  assert.equal(posts,0)
  const response = {...localInsight(context),status:'mock',knowledgeHash:'0'.repeat(64),reply:'固定测试回复'}
  assert.throws(()=>validateInsight(response,context,'combined',retrieveCards(context,'combined')),/版本不一致/)
})

test('knowledge version and authorization snapshot travel with existing insight payload without new health fields', async () => {
  let sent
  const input = {context,mode:'combined',serviceMode:'mock',question:'',consent:{granted:true,scope:'daily-summary-and-question-v1',providerHost:null,model:null}}
  const runtime = createRuntime({request(options){sent=options.data;options.success({statusCode:200,data:{...localInsight(context),status:'mock',reply:'固定测试回复'}})}})
  await runtime.load('src/services/insight-api.ts').requestInsight(input)
  assert.equal(sent.knowledgeHash,knowledgeHash)
  assert.equal(sent.context,context)
  assert.ok(knowledgeCards.every(card=>card.sourceId&&card.professionalReview.status==='not_reviewed'))
})

test('specific queries outrank broad tags and trial cards require terms in the question', () => {
  const full = buildDailyContext([{
    date: '2026-11-19', mood: 3, stress: 1, energy: 5, sleepHours: 0,
    createdAt: '2026-11-19T00:00:00Z', updatedAt: '2026-11-19T00:00:00Z',
  }], '2026-11-19')
  const cases = [
    ['压力反应', 'psychology', 'PSY-STRESS-01'],
    ['睡眠日记', 'psychology', 'PSY-DIARY-01'],
    ['社会支持', 'psychology', 'PSY-SUPPORT-01'],
    ['睡眠质量', 'psychology', 'PSY-QUALITY-01'],
    ['焦虑', 'psychology', 'PSY-WORRY-01'],
    ['睡眠研究', 'psychology', 'PSY-META-01'],
    ['睡眠研究', 'tcm', 'TCM-TRIAL-01'],
    ['四气调神', 'tcm', 'TCM-SEASONS-01'],
    ['调息', 'tcm', 'TCM-QIGONG-01'],
    ['八段锦', 'tcm', 'TCM-MOVEMENT-01'],
    ['情志', 'tcm', 'TCM-EMOTION-01'],
    ['术语标准', 'tcm', 'TCM-FRAME-01'],
  ]
  for (const [question, domain, id] of cases) {
    assert.equal(retrieveCards(full, domain, question)[0]?.id, id, question)
  }
  for (const query of ['', '压力', '睡眠', '天气']) {
    assert.ok(!retrieveCards(full, 'combined', query).some(c => c.evidenceType === 'modern_research'))
  }
})

test('library works without records or network, with independent domains and DOI lookup', async () => {
  const runtime = createRuntime({})
  const { state } = runtime.page('src/pages/knowledge/index.vue')
  assert.equal(state.sourceCount, 12)
  assert.deepEqual(state.groups.value.map(group => group.items.length), [10, 10])
  state.search.value = '睡眠研究'
  const pair = state.groups.value.map(group => group.items)
  assert.deepEqual(pair.map(items => items.length), [1, 1])
  for (const [{ card, source }] of pair) {
    assert.equal(card.sourceVersion, source.version)
    assert.equal(card.evidenceType, 'modern_research')
    assert.equal(source.study.doi, runtime.load('src/utils/insight.ts').citationFor(card).study.doi)
    assert.equal(card.professionalReview.status, 'not_reviewed')
  }
  state.toggle('PSY-META-01')
  assert.equal(state.expanded.value, 'PSY-META-01')
  state.search.value = ' 10.1016/J.SMRV.2021.101556 '
  await Promise.resolve()
  assert.equal(state.expanded.value, '')
  assert.deepEqual(state.groups.value.map(group => group.items.length), [1, 0])
  state.selected.value = 'tcm'
  assert.equal(state.groups.value[0].items.length, 0)
  state.search.value = '找不到的虚构题名'
  assert.deepEqual(state.groups.value[0].items, [])
})
