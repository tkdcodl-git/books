import { ApiError, handler } from '../_lib/http.js'
import { toHit, yes24 } from '../_lib/yes24.js'

/** GET /api/books/search?q=제목·저자·ISBN&page=1 */
export const GET = handler(async (req) => {
  const p = new URL(req.url).searchParams
  let q = (p.get('q') ?? '').trim().slice(0, 100)
  if (!q) throw new ApiError(400, '검색어를 입력해 주세요.')
  if (/^[\d\s-]+$/.test(q) && q.replace(/\D/g, '').length === 13) q = q.replace(/\D/g, '')
  const page = Math.min(50, Math.max(1, Number(p.get('page')) || 1)), size = 20
  const { items, total } = await yes24('itemList', { query: q, category: 'BOOK', page: String(page), pageSize: String(size) })
  return { items: items.map(toHit), more: page * size < total }
})
