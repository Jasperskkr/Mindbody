const { test } = require('node:test')
const assert = require('node:assert/strict')
const { memoryStorage, createRuntime } = require('./helpers.cjs')

const stamp = '2026-12-10T00:00:00.000Z'
const record = (date, fields) => ({ date, ...fields, createdAt: stamp, updatedAt: stamp })
const assessment = (scaleId, date, answers) => ({ scaleId, date, answers, createdAt: stamp, updatedAt: stamp })
const runtime = createRuntime({})
const { buildWeeklyReview } = runtime.load('src/utils/weekly-review.ts')
const { buildAssessmentTrend } = runtime.load('src/utils/assessment-trend.ts')
const { assessmentMaxScore, assessmentSummary } = runtime.load('src/utils/screening.ts')
const { gad7, who5 } = runtime.load('src/data/screening.ts')

test('weekly review counts records, missing days and metric summaries with zero and missing', () => {
  const records = [
    record('2026-12-09', { mood: 4, sleepHours: 0 }),
    record('2026-12-04', { mood: 2 }),
    record('2026-12-01', { mood: 1 }),
  ]
  const review = buildWeeklyReview(records, {}, '2026-12-10')
  assert.equal(review.startDate, '2026-12-04')
  assert.equal(review.endDate, '2026-12-10')
  assert.equal(review.recordCount, 2)
  assert.deepEqual(review.recordedDates, ['2026-12-04', '2026-12-09'])
  assert.deepEqual(review.missingDates, ['2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-10'])
  const mood = review.metrics.find((metric) => metric.id === 'mood')
  assert.equal(mood.count, 2)
  assert.equal(mood.average, 3)
  assert.equal(mood.first, 2)
  assert.equal(mood.last, 4)
  assert.equal(mood.change, 2)
  const sleep = review.metrics.find((metric) => metric.id === 'sleepHours')
  assert.equal(sleep.count, 1)
  assert.equal(sleep.average, 0)
  assert.equal(sleep.change, null)
  const energy = review.metrics.find((metric) => metric.id === 'energy')
  assert.equal(energy.count, 0)
  assert.equal(energy.average, null)
  assert.equal(review.empty, false)
})

test('weekly review reports empty week without inventing values', () => {
  const review = buildWeeklyReview([], {}, '2026-12-10')
  assert.equal(review.empty, true)
  assert.equal(review.recordCount, 0)
  assert.equal(review.missingDates.length, 7)
  assert.equal(review.assessmentCount, 0)
  assert.equal(review.crisis, false)
  assert.equal(review.trends.length, 0)
  assert.ok(review.metrics.every((metric) => metric.count === 0 && metric.average === null))
})

test('weekly review builds assessment trends in window and flags PHQ-9 crisis', () => {
  const gadResponses = [
    assessment('gad7', '2026-12-04', [1, 0, 0, 0, 0, 0, 0]),
    assessment('gad7', '2026-12-09', [3, 2, 1, 0, 0, 0, 0]),
    assessment('gad7', '2026-12-01', [3, 3, 3, 3, 3, 3, 3]),
  ]
  const phqResponses = [assessment('phq9', '2026-12-08', [0, 0, 0, 0, 0, 0, 0, 0, 1])]
  const review = buildWeeklyReview([], { gad7: gadResponses, phq9: phqResponses }, '2026-12-10')
  const trend = review.trends.find((item) => item.scaleId === 'gad7')
  assert.equal(trend.count, 2)
  assert.deepEqual(trend.points.map((point) => point.date), ['2026-12-04', '2026-12-09'])
  assert.deepEqual(trend.points.map((point) => point.score), [1, 6])
  assert.equal(trend.change, 5)
  assert.equal(trend.max, 21)
  const phqTrend = review.trends.find((item) => item.scaleId === 'phq9')
  assert.equal(phqTrend.count, 1)
  assert.equal(phqTrend.change, null)
  assert.equal(review.assessmentCount, 3)
  assert.equal(review.crisis, true)
  assert.ok(review.assessments.every((item) => item.date >= review.startDate))
})

test('weekly review and trend reject malformed assessment records', () => {
  assert.throws(() => buildWeeklyReview([], { gad7: [assessment('gad7', '2026-12-09', [0])] }, '2026-12-10'), /测评记录格式异常/)
  assert.throws(() => buildAssessmentTrend(gad7, [assessment('gad7', '2026-12-09', [0])]), /测评记录格式异常/)
  assert.equal(buildAssessmentTrend(who5, []).max, 25)
  assert.equal(assessmentMaxScore(who5), 25)
  assert.equal(assessmentMaxScore(gad7), 21)
  assert.equal(assessmentSummary(gad7, [1, 0, 0, 0, 0, 0, 0]), '1 分 · 极轻微')
})

test('weekly page reads local records and assessments and exposes failure state', async () => {
  const memory = memoryStorage()
  const run = createRuntime(memory.uni)
  const recordsStorage = run.load('src/storage/daily-records.ts')
  const screeningStorage = run.load('src/storage/screening.ts')
  const { getLocalDateKey } = run.load('src/utils/date.ts')
  const today = getLocalDateKey()
  await recordsStorage.saveDailyRecord({ date: today, mood: 4, sleepHours: 0 })
  await screeningStorage.saveAssessment({ scaleId: 'gad7', date: today, answers: [1, 0, 0, 0, 0, 0, 0] })
  const page = run.page('src/pages/weekly/index.vue')
  await page.show()
  assert.equal(page.state.loading.value, false)
  assert.equal(page.state.review.value.recordCount, 1)
  assert.equal(page.state.weekDays.value.length, 7)
  assert.deepEqual(page.state.weekDays.value.at(-1), { date: today, recorded: true })
  assert.equal(page.state.weekDays.value.filter(day => !day.recorded).length, 6)
  assert.equal(page.state.review.value.assessmentCount, 1)
  assert.equal(page.state.review.value.trends[0].scaleId, 'gad7')
  assert.equal(page.state.review.value.metrics.find((metric) => metric.id === 'mood').last, 4)
  memory.state.readFailure = true
  await page.show()
  assert.ok(page.state.readError.value)
  assert.equal(page.state.review.value, null)
  assert.deepEqual(page.state.weekDays.value, [])
  memory.state.readFailure = false
})
