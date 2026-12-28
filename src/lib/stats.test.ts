import { describe, expect, it } from 'vitest'
import { byMonth, doneList, genres, inYear, pages, pick } from './stats'
import type { Book, Reading } from './types'

const B = (id: string, p: Partial<Book> = {}): Book => ({ id, isbn13: null, title: id, author: null, publisher: null, genre: null, published_year: null, page_count: null, cover_url: null, source_url: null, created_at: '2026-01-01', ...p })
const R = (book_id: string, finished_on: string | null, p: Partial<Reading> = {}): Reading => ({ id: book_id + finished_on, book_id, status: 'done', started_on: null, started_precision: 'day', finished_on, finished_precision: 'day', rating: null, review: null, created_at: '2026-01-01', ...p })
const books = [B('가', { genre: '소설', page_count: 100, published_year: 2001 }), B('나', { genre: '인문' }), B('다', { genre: '소설', published_year: 2020 })]
const readings = { 가: [R('가', '2026-03-31'), R('가', '2024-01-05', { rating: 3 })], 나: [R('나', '2026-03-02', { rating: 5 })], 다: [R('다', null, { status: 'reading', started_on: '2026-02-01' })] }
const f = { status: 'all', genre: '', year: '', sort: 'read' as const }

describe('통계', () => {
  const done = doneList(books, readings)
  it('완독만, 최근 순, 몇 번째인지', () => expect(done.map((d) => d.book.id + d.nth)).toEqual(['가2', '나1', '가1']))
  it('연도·월·쪽수', () => { const y = inYear(done, 2026); expect([y.length, byMonth(y)[2].length, pages(y)]).toEqual([2, 2, { sum: 100, missing: 1 }]) })
  it('장르는 책마다 한 번', () => expect(genres(done)).toEqual([{ name: '소설', count: 1, percent: 50 }, { name: '인문', count: 1, percent: 50 }]))
  it('많은 장르는 묶는다', () => expect(genres(doneList(Array.from({ length: 9 }, (_, i) => B(`${i}`, { genre: `g${i}` })), Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`${i}`, [R(`${i}`, '2026-01-01')]]))), 6).at(-1)).toEqual({ name: '그 밖의 장르 3개', count: 3, percent: 33 }))
  it('거르기·정렬', () => {
    const ids = (p: object) => pick(books, readings, { ...f, ...p }).map((b) => b.id).join('')
    expect([ids({}), ids({ genre: '소설' }), ids({ year: '2024' }), ids({ status: 'reading' }), ids({ sort: 'title' }), ids({ sort: 'published' }), ids({ sort: 'rating' })]).toEqual(['다가나', '다가', '가', '다', '가나다', '다가나', '나가다'])
  })
})
