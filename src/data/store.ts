import type { PostgrestError } from '@supabase/supabase-js'
import { create } from 'zustand'
import { byRecent } from '@/lib/dates'
import type { Book, BookDraft, BookText, Reading, ReadingDraft } from '@/lib/types'
import { db, UserError } from './client'

const LIGHT = 'id,isbn13,title,author,publisher,genre,published_year,page_count,cover_url,source_url,created_at'
const READ = 'id,book_id,status,started_on,started_precision,finished_on,finished_precision,rating,review,created_at'

export const fail = (e: PostgrestError): never => {
  if (e.code === '23505') throw new UserError('이미 서재에 있는 책이에요.')
  if (e.code === '42501') throw new UserError('이 기기는 잠겨 있어요. 새로고침하고 비밀번호를 입력해 주세요.')
  if (e.code === '23514') throw new UserError('입력한 값을 확인해 주세요.')
  if (e.code === 'BK409') throw new UserError('그사이 다른 곳에서 요약이 바뀌었어요. 창을 닫고 다시 시도해 주세요.')
  if (e.code === 'BK422') throw new UserError('백업 파일의 내용이 올바르지 않아요.')
  if (e.code === 'BK404') throw new UserError('서재에 없는 책이에요.')
  throw new Error(e.message)
}
/** 한 번에 1,000행까지만 오므로 끝까지 이어 받는다 */
export async function all<T>(table: string, cols: string, by = 'created_at'): Promise<T[]> {
  const out: T[] = []
  for (;;) {
    const { data, error } = await db().from(table).select(cols).order(by, { ascending: false }).order('id').range(out.length, out.length + 999)
    if (error) fail(error)
    out.push(...(data as T[]))
    if (data!.length < 1000) return out
  }
}

interface State {
  state: 'idle' | 'loading' | 'ready' | 'error'
  books: Book[]
  readings: Record<string, Reading[]>
  /** 받았으면 true */ load: () => Promise<boolean>
  register: (b: BookDraft, r: ReadingDraft) => Promise<string>
  updateBook: (id: string, b: BookDraft) => Promise<void>
  deleteBook: (id: string) => Promise<void>
  saveReading: (bookId: string, r: ReadingDraft, id?: string) => Promise<void>
  deleteReading: (r: Reading) => Promise<void>
}
const group = (rs: Reading[]) => {
  const g: Record<string, Reading[]> = {}
  for (const r of rs) (g[r.book_id] ??= []).push(r)
  for (const k in g) g[k].sort(byRecent)
  return g
}

export const useBooks = create<State>((set, get) => ({
  state: 'idle', books: [], readings: {},
  async load() {
    if (get().state !== 'ready') set({ state: 'loading' })
    try {
      const [books, readings] = await Promise.all([all<Book>('books', LIGHT), all<Reading>('readings', READ)])
      set({ books, readings: group(readings), state: 'ready' })
      return true
    } catch (e) {
      console.error(e)
      if (get().state !== 'ready') set({ state: 'error' })
      return false
    }
  },
  async register(b, r) {
    const { data, error } = await db().rpc('books_register', { b, r })
    if (error) fail(error)
    await get().load()
    return data as string
  },
  async updateBook(id, b) {
    const { data, error } = await db().from('books').update(b).eq('id', id).select(LIGHT).single()
    if (error) fail(error)
    set((s) => ({ books: s.books.map((x) => (x.id === id ? (data as unknown as Book) : x)) }))
  },
  async deleteBook(id) {
    const { error } = await db().from('books').delete().eq('id', id)
    if (error) fail(error)
    set((s) => { const readings = { ...s.readings }; delete readings[id]; return { books: s.books.filter((x) => x.id !== id), readings } })
  },
  async saveReading(bookId, r, id) {
    const t = db().from('readings'), q = id ? t.update(r).eq('id', id) : t.insert({ ...r, book_id: bookId })
    const { data, error } = await q.select(READ).single()
    if (error) fail(error)
    set((s) => ({ readings: { ...s.readings, [bookId]: [...(s.readings[bookId] ?? []).filter((x) => x.id !== id), data as unknown as Reading].sort(byRecent) } }))
  },
  async deleteReading(r) {
    const { error } = await db().from('readings').delete().eq('id', r.id)
    if (error) fail(error)
    set((s) => ({ readings: { ...s.readings, [r.book_id]: s.readings[r.book_id].filter((x) => x.id !== r.id) } }))
  },
}))

/** 책소개·목차는 길어서 책을 열 때만 받는다 */
export async function loadText(id: string): Promise<BookText> {
  const { data, error } = await db().from('books').select('description,toc_raw').eq('id', id).single()
  if (error) fail(error)
  return data as BookText
}
