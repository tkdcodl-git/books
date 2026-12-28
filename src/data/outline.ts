// 목차(장)와 요약 읽기·저장
import type { Chapter, Origin, Outline } from '@/lib/types'
import { db } from './client'
import { fail } from './store'

const COLS = 'id,level,title,summary,summary_source,updated_at'
export async function loadOutline(book: string): Promise<Outline> {
  const [c, n, b] = await Promise.all([
    db().from('chapters').select(COLS).eq('book_id', book).order('sort_order'),
    db().from('notes').select('id,content,kind,chapter_id').eq('book_id', book).order('created_at').order('id'),
    db().from('books').select('one_line_summary,key_points').eq('id', book).single(),
  ])
  for (const r of [c, n, b]) if (r.error) fail(r.error)
  return { chapters: c.data as Chapter[], unsorted: n.data!.filter((x) => x.kind === 'unsorted'), memos: n.data!.filter((x) => x.kind === 'memo'), oneLine: b.data!.one_line_summary, points: b.data!.key_points as string[] }
}
export interface SaveRow { id?: string; title: string; level: number; merged?: string[] }
export async function saveChapters(book: string, rows: SaveRow[]): Promise<void> {
  const { error } = await db().rpc('books_save_chapters', { book, rows })
  if (error) fail(error)
}
export async function saveToc(book: string, toc_raw: string): Promise<void> {
  const { error } = await db().from('books').update({ toc_raw }).eq('id', book)
  if (error) fail(error)
}
export interface Apply { items: { chapter_id: string; summary: string; mode: 'append' | 'replace'; was?: string }[]; leftovers?: string[]; source?: Origin; used?: string[]; one_line?: string; points?: string[] }
export async function applySummaries(book: string, a: Apply): Promise<void> {
  const { error } = await db().rpc('books_apply_summaries', { book, ...a })
  if (error) fail(error)
}
/** 화면에서 본 뒤로 바뀌지 않았을 때만 저장한다. 바뀌었으면 null */
export async function writeSummary(c: { id: string; updated_at: string }, text: string, source: Origin): Promise<Chapter | null> {
  const has = text.trim() !== ''
  const { data, error } = await db().from('chapters').update({ summary: has ? text : null, summary_source: has ? source : null }).eq('id', c.id).eq('updated_at', c.updated_at).select(COLS).maybeSingle()
  if (error) fail(error)
  return data as Chapter | null
}
export async function readChapter(id: string): Promise<Chapter | null> {
  const { data, error } = await db().from('chapters').select(COLS).eq('id', id).maybeSingle()
  if (error) fail(error)
  return data as Chapter | null
}
export async function saveWhole(book: string, one_line_summary: string | null, key_points: string[]): Promise<void> {
  const { error } = await db().from('books').update({ one_line_summary, key_points }).eq('id', book)
  if (error) fail(error)
}
export async function saveMemo(book_id: string, m: { content: string; chapter_id: string | null }, id?: string): Promise<void> {
  const t = db().from('notes'), { error } = await (id ? t.update(m).eq('id', id) : t.insert({ ...m, book_id, kind: 'memo' }))
  if (error) fail(error)
}
export async function deleteNote(id: string): Promise<void> {
  const { error } = await db().from('notes').delete().eq('id', id)
  if (error) fail(error)
}
