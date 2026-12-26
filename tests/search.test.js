import test from 'node:test'
import assert from 'node:assert/strict'
import MiniSearch from 'minisearch'
import { miniSearch } from '../docs/.vitepress/search.js'

const docs = [
  { id: 'turn', title: '自行车模型', titles: ['运动学'], text: '曲率确定后，最小转弯半径由最大转角决定。' },
  { id: 'ekf', title: 'EKF 融合', titles: ['状态估计'], text: '预测步同时更新状态与误差协方差矩阵。' },
  { id: 'wheel', title: '轮速', titles: ['里程计'], text: '车轮半径需要标定，用Pure Pursuit跟踪直线。' }
]

/** Same indexing and query options as VitePress. */
function search(query, options = miniSearch) {
  const index = new MiniSearch({
    fields: ['title', 'titles', 'text'],
    searchOptions: { fuzzy: 0.2, prefix: true, boost: { title: 4, text: 2, titles: 1 }, ...options.searchOptions },
    ...options.options
  })
  index.addAll(docs)
  return index.search(query).map((r) => r.id).sort()
}

test('finds Chinese words inside a sentence', () => {
  assert.deepEqual(search('转弯半径'), ['turn'])
  assert.deepEqual(search('协方差'), ['ekf'])
})

test('excludes sections that match only part of the query', () => {
  assert.deepEqual(search('半径'), ['turn', 'wheel'])
  assert.deepEqual(search('车轮半径'), ['wheel'])
})

test('finds a single Chinese character at the end of a word', () => {
  assert.deepEqual(search('阵'), ['ekf'])
})

test('matches English prefixes, also next to Chinese text', () => {
  assert.deepEqual(search('purs'), ['wheel'])
  assert.deepEqual(search('pure'), ['wheel'])
})

test('tokenizer can be restored from its source without outside variables', () => {
  const { tokenize } = miniSearch.options ?? {}
  assert.equal(typeof tokenize, 'function')
  const restored = new Function(`return ${tokenize}`)()
  assert.deepEqual(search('转弯半径', { ...miniSearch, options: { tokenize: restored } }), ['turn'])
})
