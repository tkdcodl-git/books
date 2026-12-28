// 요약 검색, 백업과 복원
import { db, UserError } from './client'
import { all, fail } from './store'

export interface Found { book_id: string; chapter_id: string | null; title: string; snippet: string }
export async function searchSummaries(q: string): Promise<Found[]> {
  const { data, error } = await db().rpc('books_search', { q })
  if (error) fail(error)
  return data as Found[]
}

export interface Backup { app: 'books'; version: 1; saved_at: string; books: { title: string }[]; readings: unknown[]; chapters: unknown[]; notes: unknown[] }
export async function makeBackup(): Promise<Backup> {
  const [books, readings, chapters, notes] = await Promise.all([all<{ title: string }>('books', '*', 'id'), all('readings', '*', 'id'), all('chapters', '*', 'id'), all('notes', '*', 'id')])
  return { app: 'books', version: 1, saved_at: new Date().toISOString(), books, readings, chapters, notes }
}
export function readBackup(text: string): Backup {
  let d: Backup
  try { d = JSON.parse(text) } catch { throw new UserError('백업 파일이 아니에요. 이 앱에서 내려받은 JSON 파일을 골라 주세요.') }
  if (d?.app !== 'books' || !['books', 'readings', 'chapters', 'notes'].every((k) => Array.isArray(d[k as 'books']))) throw new UserError('백업 파일이 아니에요. 이 앱에서 내려받은 JSON 파일을 골라 주세요.')
  if (d.version !== 1) throw new UserError('이 앱보다 새로운 백업 파일이에요. 앱을 새로고침하고 다시 시도해 주세요.')
  return d
}
/** 넣은 책 수를 돌려준다. 하나라도 잘못되면 아무것도 바뀌지 않는다 */
export async function restore(data: Backup, wipe: boolean): Promise<number> {
  const { data: n, error } = await db().rpc('books_restore', { data, wipe })
  if (error) fail(error)
  return n as number
}
