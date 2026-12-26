/**
 * 连续汉字切成相邻两字一组，其余文字按空格和标点切分。
 * 建索引时 MiniSearch 会传入 field，此时保留词尾单字，供单字查询匹配。
 * VitePress 把函数源码发到浏览器执行，因此不能引用函数外的变量。
 */
function tokenize(text, field) {
  const tokens = []
  for (const run of text.match(/\p{Script=Han}+|[^\p{Script=Han}\s\p{Z}\p{P}]+/gu) ?? []) {
    if (!/^\p{Script=Han}/u.test(run)) {
      tokens.push(run)
      continue
    }
    const chars = [...run]
    for (let i = 0; i < chars.length - 1; i++) tokens.push(chars[i] + chars[i + 1])
    if (field !== undefined || chars.length === 1) tokens.push(chars.at(-1))
  }
  return tokens
}

export const miniSearch = {
  options: { tokenize },
  // 要求命中全部字组，否则搜“转弯半径”会带出所有含“半径”的段落
  searchOptions: { combineWith: 'AND' }
}
