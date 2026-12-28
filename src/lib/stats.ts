// 대시보드·이력 계산. 권수는 완독 이력 기준이라 다시 읽은 책은 읽은 때마다 센다
import type { Book, Reading } from './types'

export interface Done { book: Book; r: Reading; /** 이 책을 몇 번째로 읽었나 */ nth: number }
type ByBook = Record<string, Reading[]>
const at = (r: Reading) => r.finished_on ?? ''

/** 완독 이력. 최근에 끝낸 것부터, 날짜 없는 것은 맨 뒤 */
export function doneList(books: Book[], readings: ByBook): Done[] {
  return books.flatMap((book) => (readings[book.id] ?? []).filter((r) => r.status === 'done')
    .sort((a, b) => (at(a) || '0').localeCompare(at(b) || '0') || a.created_at.localeCompare(b.created_at)).map((r, i) => ({ book, r, nth: i + 1 })))
    .sort((a, b) => at(b.r).localeCompare(at(a.r)) || b.r.created_at.localeCompare(a.r.created_at))
}
export const yearOf = (r: Reading) => (r.finished_on ? +r.finished_on.slice(0, 4) : null)
export const monthOf = (r: Reading) => (r.finished_on ? +r.finished_on.slice(5, 7) : null)
export const inYear = (list: Done[], y: number) => list.filter((d) => yearOf(d.r) === y)
/** 1~12월에 끝낸 것 */
export const byMonth = (list: Done[]): Done[][] => Array.from({ length: 12 }, (_, i) => list.filter((d) => monthOf(d.r) === i + 1))
export const pages = (list: Done[]) => ({ sum: list.reduce((n, d) => n + (d.book.page_count ?? 0), 0), missing: list.filter((d) => !d.book.page_count).length })

export interface Share { name: string; count: number; percent: number }
/** 장르별 완독한 책 수(같은 책은 한 번). 많은 순으로 top 개까지, 나머지는 기타 */
export function genres(list: Done[], top = 6): Share[] {
  const count = new Map<string, number>(), books = new Map(list.map((d) => [d.book.id, d.book]))
  for (const b of books.values()) { const g = b.genre || NO_GENRE; count.set(g, (count.get(g) ?? 0) + 1) }
  const all = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko')), rest = all.length > top + 1 ? all.splice(top) : []
  if (rest.length) all.push([`그 밖의 장르 ${rest.length}개`, rest.reduce((n, [, c]) => n + c, 0)])
  return all.map(([name, c]) => ({ name, count: c, percent: Math.round((c / books.size) * 100) }))
}
export const NO_GENRE = '장르 없음'

export interface Filter { q: string; status: string; genre: string; year: string; sort: Sort }
export type Sort = 'read' | 'title' | 'published' | 'rating'
export const SORT: Record<Sort, string> = { read: '읽은 날짜순', title: '제목순', published: '발행년도순', rating: '별점순' }
/** 상태·장르·읽은 연도로 거르고 정렬한다. 검색어는 따로 본다 */
export function pick(books: Book[], readings: ByBook, f: Omit<Filter, 'q'>): Book[] {
  const rs = (b: Book) => readings[b.id] ?? [], last = (b: Book) => rs(b).reduce((m, r) => { const d = r.finished_on ?? r.started_on ?? ''; return d > m ? d : m }, ''), star = (b: Book) => rs(b).find((r) => r.rating)?.rating ?? 0
  const list = books.filter((b) => (f.status === 'all' || rs(b)[0]?.status === f.status) && (!f.genre || (b.genre || NO_GENRE) === f.genre) && (!f.year || rs(b).some((r) => r.status === 'done' && String(yearOf(r)) === f.year)))
  const newer = (a: Book, b: Book) => Number(rs(b)[0]?.status === 'reading') - Number(rs(a)[0]?.status === 'reading') || last(b).localeCompare(last(a)) || b.created_at.localeCompare(a.created_at)
  const by: Record<Sort, (a: Book, b: Book) => number> = {
    read: newer, title: (a, b) => a.title.localeCompare(b.title, 'ko', { numeric: true }),
    published: (a, b) => (b.published_year ?? 0) - (a.published_year ?? 0) || newer(a, b), rating: (a, b) => star(b) - star(a) || newer(a, b),
  }
  return list.sort(by[f.sort])
}
export const matches = (b: Book, q: string) => { const t = `${b.title} ${b.author ?? ''}`.toLowerCase(); return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => t.includes(w)) }
