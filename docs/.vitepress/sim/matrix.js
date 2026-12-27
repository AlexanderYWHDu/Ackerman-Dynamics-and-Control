// Small dense matrices as arrays of rows. Vectors are plain arrays.

export const zeros = (n, m) => Array.from({ length: n }, () => new Array(m).fill(0))
export const identity = (n) => zeros(n, n).map((row, i) => { row[i] = 1; return row })
export const diagonal = (values) => identity(values.length).map((row, i) => row.map((v) => v * values[i]))
export const transpose = (A) => A[0].map((_, j) => A.map((row) => row[j]))
export const add = (A, B, k = 1) => A.map((row, i) => row.map((v, j) => v + k * B[i][j]))
export const scale = (A, k) => A.map((row) => row.map((v) => k * v))
export const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s }
export const times = (A, x) => A.map((row) => dot(row, x))
export function multiply(A, B) {
  const columns = transpose(B)
  return A.map((row) => columns.map((column) => dot(row, column)))
}

/** Solves A X = B for a matrix B by Gaussian elimination with row pivoting. */
export function solve(A, B) {
  const n = A.length
  const M = A.map((row, i) => [...row, ...B[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let i = 0; i < n; i++) {
      if (i === c) continue
      const f = M[i][c] / M[c][c]
      if (f) for (let j = c; j < M[i].length; j++) M[i][j] -= f * M[c][j]
    }
  }
  return M.map((row, i) => row.slice(n).map((v) => v / row[i]))
}

/** Matrix exponential: the power series of a scaled-down matrix, then repeated squaring. */
export function exponential(A) {
  const size = Math.max(...A.map((row) => row.reduce((s, v) => s + Math.abs(v), 0)))
  const halvings = Math.max(0, Math.ceil(Math.log2(size || 1)) + 1)
  const S = scale(A, 2 ** -halvings)
  let term = identity(A.length)
  let sum = term
  for (let k = 1; k <= 14; k++) {
    term = scale(multiply(term, S), 1 / k)
    sum = add(sum, term)
  }
  for (let i = 0; i < halvings; i++) sum = multiply(sum, sum)
  return sum
}
