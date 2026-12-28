import { ApiError, handler } from '../_lib/http.js'
import { toBook, yes24 } from '../_lib/yes24.js'

/** GET /api/books/lookup?isbn=13자리 또는 ?id=YES24 상품 번호(ISBN 이 없는 세트 등) */
export const GET = handler(async (req) => {
  const p = new URL(req.url).searchParams, isbn = (p.get('isbn') ?? '').replace(/\D/g, ''), id = p.get('id') ?? ''
  const by = /^\d{13}$/.test(isbn) ? { searchType: 'ISBN13', query: isbn } : /^\d{1,12}$/.test(id) ? { searchType: 'ItemId', query: id } : null
  if (!by) throw new ApiError(400, 'ISBN 13자리를 확인해 주세요.')
  const { items } = await yes24('itemDetail', { ...by, detail: 'Y' })
  if (!items[0]) throw new ApiError(404, '책 정보를 찾지 못했어요. 직접 입력해 주세요.')
  return toBook(items[0])
})
