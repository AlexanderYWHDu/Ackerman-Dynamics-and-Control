import test from 'node:test'
import assert from 'node:assert/strict'
import MiniSearch from 'minisearch'
import { miniSearch } from '../docs/.vitepress/search.js'

const docs = [
  { id: 'turn', title: '自行车模型', titles: ['运动学'], text: '曲率确定后，最小转弯半径由最大转角决定。' },
  { id: 'ekf', title: 'EKF 融合', titles: ['状态估计'], text: '预测步同时更新状态与误差协方差矩阵。' },
  { id: 'wheel', title: '轮速', titles: ['里程计'], text: '车轮半径需要标定，用Pure Pursuit跟踪直线。' }
]

/** 与 VitePress 相同的建索引和查询参数；函数经源码字符串传到浏览器端。 */
function search(query, options = miniSearch) {
  const index = new MiniSearch({
    fields: ['title', 'titles', 'text'],
    searchOptions: { fuzzy: 0.2, prefix: true, boost: { title: 4, text: 2, titles: 1 }, ...options.searchOptions },
    ...options.options
  })
  index.addAll(docs)
  return index.search(query).map((r) => r.id).sort()
}

test('能搜到句子中间的中文词', () => {
  assert.deepEqual(search('转弯半径'), ['turn'])
  assert.deepEqual(search('协方差'), ['ekf'])
})

test('只匹配部分字词的段落不算结果', () => {
  assert.deepEqual(search('半径'), ['turn', 'wheel'])
  assert.deepEqual(search('车轮半径'), ['wheel'])
})

test('单个汉字在词尾也能搜到', () => {
  assert.deepEqual(search('阵'), ['ekf'])
})

test('英文词支持前缀，紧挨中文也能搜到', () => {
  assert.deepEqual(search('purs'), ['wheel'])
  assert.deepEqual(search('pure'), ['wheel'])
})

test('分词函数不依赖外部变量，可由源码还原', () => {
  const { tokenize } = miniSearch.options ?? {}
  assert.equal(typeof tokenize, 'function')
  const restored = new Function(`return ${tokenize}`)()
  assert.deepEqual(search('转弯半径', { ...miniSearch, options: { tokenize: restored } }), ['turn'])
})
