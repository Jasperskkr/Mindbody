const { test } = require('node:test')
const assert = require('node:assert/strict')
const { memoryStorage, createRuntime } = require('./helpers.cjs')

const entries = [
  { id: '1', sourceId: 's', sourceName: '示例源', category: 'psychology', title: '心理好文', url: 'https://e.com/1', publishedAt: null, intro: '导读', evidenceLabel: '心理' },
  { id: '2', sourceId: 's', sourceName: '示例源', category: 'wellness', title: '健康好文', url: 'https://e.com/2', publishedAt: null, intro: '导读', evidenceLabel: '健康' },
]

test('digest page shows entries grouped by category and copies links', async () => {
  const memory = memoryStorage()
  const run = createRuntime(memory.uni, { 'src/services/digest-api.ts': { loadDigest: async () => ({ schemaVersion: 1, date: '2026-12-10', generatedAt: 'x', entries }) } })
  const page = run.page('src/pages/digest/index.vue')
  await page.show()
  assert.equal(page.state.loading.value, false)
  assert.equal(page.state.digest.value.entries.length, 2)
  assert.equal(page.state.byCategory.value.psychology.length, 1)
  assert.equal(page.state.byCategory.value.wellness.length, 1)
  page.state.copyLink('https://e.com/1')
  assert.deepEqual(memory.clips, ['https://e.com/1'])
  assert.equal(page.state.copiedUrl.value, entries[0].url)
  assert.match(page.state.copyFeedback.value, /已复制/)
  await page.show()
  assert.equal(page.state.copiedUrl.value, '')
})

test('digest page shows empty and error states', async () => {
  const memory = memoryStorage()
  const run = createRuntime(memory.uni, { 'src/services/digest-api.ts': { loadDigest: async () => ({ schemaVersion: 1, date: null, generatedAt: null, entries: [] }) } })
  const page = run.page('src/pages/digest/index.vue')
  await page.show()
  assert.equal(page.state.isEmpty.value, true)

  const memory2 = memoryStorage()
  const run2 = createRuntime(memory2.uni, { 'src/services/digest-api.ts': { loadDigest: async () => { throw new Error('synthetic offline') } } })
  const page2 = run2.page('src/pages/digest/index.vue')
  await page2.show()
  assert.match(page2.state.error.value, /synthetic offline/)
})
