const { test } = require('node:test')
const assert = require('node:assert/strict')
const { memoryStorage, createRuntime } = require('./helpers.cjs')

const runtime = createRuntime({})
const { assessmentScales } = runtime.load('src/data/assessments.ts')
const { gad7, phq9, who5 } = runtime.load('src/data/screening.ts')
const { tcmConstitution } = runtime.load('src/data/constitution.ts')
const { bigFive, mbti } = runtime.load('src/data/personality.ts')
const { scaleById, computeResult, validateAssessmentInput, validateAssessmentResponse } = runtime.load('src/utils/screening.ts')

test('every assessment is complete and has a traceable reference', () => {
  assert.equal(assessmentScales.length, 6)
  assert.deepEqual(assessmentScales.map((scale) => scale.id), ['gad7', 'phq9', 'who5', 'tcm-constitution', 'big-five', 'mbti'])
  for (const scale of assessmentScales) {
    assert.ok(scale.items.length > 0, `${scale.id} 应有题目`)
    assert.ok(scale.reference.source && scale.reference.licenseNote && scale.disclaimer, `${scale.id} 应有来源与免责说明`)
    assert.equal(new Set(scale.items.map((item) => item.id)).size, scale.items.length)
    for (const item of scale.items) {
      assert.ok(scale.dimensions.some((dimension) => dimension.id === item.dimensionId), `${scale.id}/${item.id} 维度应存在`)
      if (item.kind === 'choice') assert.ok(item.choice?.a && item.choice?.b)
    }
  }
  assert.equal(scaleById('gad7'), gad7)
  assert.equal(scaleById('nope'), undefined)
})

test('single-score computeResult sums, finds band and flags PHQ-9 crisis', () => {
  assert.equal(computeResult(gad7, [1, 2, 0, 3, 1, 1, 0]).score, 8)
  assert.equal(computeResult(gad7, [1, 2, 0, 3, 1, 1, 0]).band.label, '轻度')
  assert.equal(computeResult(phq9, [0, 0, 0, 0, 0, 0, 0, 0, 0]).crisis, false)
  assert.equal(computeResult(phq9, [0, 0, 0, 0, 0, 0, 0, 0, 1]).crisis, true)
  const well = computeResult(who5, [5, 5, 5, 5, 5])
  assert.equal(well.score, 25)
  assert.equal(well.higherIsBetter, true)
  assert.equal(well.band.label, '良好')
})

test('dimension scoring reverses items and applies TCM transform', () => {
  const bf = computeResult(bigFive, [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5])
  assert.equal(bf.dimensions.find((dimension) => dimension.dimensionId === 'extraversion').raw, 12)
  assert.equal(bf.dimensions.find((dimension) => dimension.dimensionId === 'extraversion').normalized, null)
  const tcmHigh = computeResult(tcmConstitution, tcmConstitution.items.map(() => 5))
  assert.equal(tcmHigh.dimensions.find((dimension) => dimension.dimensionId === 'pinghe').normalized, 100)
  const tcmMid = computeResult(tcmConstitution, tcmConstitution.items.map(() => 3))
  assert.equal(tcmMid.dimensions.find((dimension) => dimension.dimensionId === 'pinghe').normalized, 50)
})

test('choice scoring derives a four-letter type', () => {
  assert.equal(computeResult(mbti, mbti.items.map(() => 0)).type, 'ESTJ')
  assert.equal(computeResult(mbti, mbti.items.map(() => 1)).type, 'INFP')
  assert.equal(computeResult(mbti, mbti.items.map(() => 0)).dimensions[0].pole, 'E')
})

test('input validation rejects partial, out-of-range, unknown, and accepts choice', () => {
  assert.equal(validateAssessmentInput({ scaleId: 'nope', date: '2026-11-19', answers: [] }).ok, false)
  assert.equal(validateAssessmentInput({ scaleId: 'gad7', date: '2026-11-19', answers: [0, 1] }).ok, false)
  assert.equal(validateAssessmentInput({ scaleId: 'gad7', date: '2026-11-19', answers: [0, 9, 0, 0, 0, 0, 0] }).ok, false)
  assert.equal(validateAssessmentInput({ scaleId: 'mbti', date: '2026-11-19', answers: mbti.items.map(() => 2) }).ok, false)
  assert.equal(validateAssessmentInput({ scaleId: 'mbti', date: '2026-11-19', answers: mbti.items.map(() => 0) }).ok, true)
  const good = validateAssessmentInput({ scaleId: 'gad7', date: '2026-11-19', answers: [0, 0, 0, 0, 0, 0, 0] })
  assert.equal(good.ok, true)
  assert.equal(validateAssessmentResponse(good.value), good.value)
  assert.equal(validateAssessmentResponse({ ...good.value, answers: [0] }), null)
  assert.equal(validateAssessmentResponse(null), null)
})

test('assessment storage saves, reloads, lists date desc and blocks corrupt data', async () => {
  const memory = memoryStorage()
  const run = createRuntime(memory.uni)
  const storage = run.load('src/storage/screening.ts')
  const { getLocalDateKey } = run.load('src/utils/date.ts')
  const today = getLocalDateKey()
  assert.equal(await storage.loadAssessment('gad7', today), null)
  await storage.saveAssessment({ scaleId: 'gad7', date: today, answers: [1, 1, 1, 1, 1, 1, 1] })
  assert.equal((await storage.loadAssessment('gad7', today)).answers.length, 7)
  const yesterday = getLocalDateKey(new Date(Date.now() - 86400000))
  await storage.saveAssessment({ scaleId: 'gad7', date: yesterday, answers: [2, 2, 2, 2, 2, 2, 2] })
  assert.deepEqual((await storage.listAssessments('gad7')).map((item) => item.date), [today, yesterday])
  memory.data.set(`mindbody:screening:v1:gad7:${today}`, '{bad')
  await assert.rejects(storage.loadAssessment('gad7', today), /格式异常/)
})

test('take page answers all items, computes result and saves locally', async () => {
  const memory = memoryStorage()
  const run = createRuntime(memory.uni)
  const page = run.page('src/pages/screening/take.vue')
  await page.show()
  page.state.scaleId.value = 'gad7'
  await page.state.refresh()
  assert.equal(page.state.loading.value, false)
  assert.equal(page.state.allAnswered.value, false)
  await page.state.submit()
  assert.match(page.state.feedback.value, /未作答/)
  page.state.answers.value = [0, 0, 0, 0, 0, 0, 0]
  await page.state.submit()
  assert.equal(page.state.showResult.value, true)
  assert.equal(page.state.result.value.score, 0)
  assert.equal(page.state.result.value.band.label, '极轻微')
  assert.equal((await run.load('src/storage/screening.ts').listAssessments('gad7')).length, 1)
})

test('assessment progress counts zero, targets the first missing item and clears stale feedback', async () => {
  const memory = memoryStorage()
  const scrolls = []
  memory.uni.pageScrollTo = options => scrolls.push(options)
  const { state } = createRuntime(memory.uni).page('src/pages/screening/take.vue')
  state.scaleId.value = 'gad7'
  await state.refresh()
  state.selectAnswer(0, 0)
  state.selectAnswer(2, 1)
  assert.equal(state.answeredCount.value, 2)
  await state.submit()
  assert.match(state.feedback.value, /5 题未作答/)
  assert.equal(scrolls.at(-1).selector, '#question-1')
  assert.equal(memory.data.size, 0)
  state.selectAnswer(0, 0)
  assert.equal(state.answeredCount.value, 1)
  assert.equal(state.feedback.value, '')
  state.findMissing()
  assert.equal(scrolls.at(-1).selector, '#question-0')
  state.resetForm()
  assert.equal(state.answeredCount.value, 0)
  assert.equal(scrolls.at(-1).scrollTop, 0)
})

test('assessment center lists scales and counts history', async () => {
  const memory = memoryStorage()
  const run = createRuntime(memory.uni)
  const page = run.page('src/pages/screening/index.vue')
  await page.show()
  assert.equal(page.state.loading.value, false)
  assert.equal(page.state.historyCount.value.gad7, 0)
  assert.equal(page.state.historyCount.value.mbti, 0)
})

test('take page shows a score trend for single-score scales', async () => {
  const memory = memoryStorage()
  const run = createRuntime(memory.uni)
  const storage = run.load('src/storage/screening.ts')
  const { getLocalDateKey } = run.load('src/utils/date.ts')
  const today = getLocalDateKey()
  const yesterday = getLocalDateKey(new Date(Date.now() - 86400000))
  await storage.saveAssessment({ scaleId: 'gad7', date: today, answers: [0, 0, 0, 0, 0, 0, 0] })
  await storage.saveAssessment({ scaleId: 'gad7', date: yesterday, answers: [2, 2, 2, 2, 2, 2, 2] })
  const page = run.page('src/pages/screening/take.vue')
  await page.show()
  page.state.scaleId.value = 'gad7'
  await page.state.refresh()
  assert.equal(page.state.scoreTrend.value.count, 2)
  assert.deepEqual(page.state.scoreTrend.value.points.map((point) => point.score), [14, 0])
  assert.equal(page.state.scoreTrend.value.change, -14)
  assert.equal(page.state.scoreTrend.value.max, 21)
})
