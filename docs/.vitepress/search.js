/**
 * Splits Chinese text into overlapping character pairs and other text at spaces and punctuation.
 * MiniSearch passes `field` only when indexing. The last character is then kept as its own token
 * so that single-character queries can match it.
 * VitePress sends the function source to the browser, so it must not use outside variables.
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
  // Require every term to match, otherwise longer queries return loosely related sections
  searchOptions: { combineWith: 'AND' }
}
