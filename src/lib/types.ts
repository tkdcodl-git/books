export type Status = 'want' | 'reading' | 'done' | 'stopped'
export type Precision = 'day' | 'month'
export const STATUS: Record<Status, string> = { done: '완독', reading: '읽는 중', want: '읽고 싶음', stopped: '중단' }

export interface BookInfo {
  isbn13: string | null; title: string; author: string | null; publisher: string | null; genre: string | null
  published_year: number | null; page_count: number | null; cover_url: string | null; source_url: string | null
}
export interface BookText { description: string | null; toc_raw: string | null }
export type BookDraft = BookInfo & BookText
export type Book = BookInfo & { id: string; created_at: string }

export interface ReadingDraft {
  status: Status
  started_on: string | null; started_precision: Precision
  finished_on: string | null; finished_precision: Precision
  rating: number | null; review: string | null
}
export type Reading = ReadingDraft & { id: string; book_id: string; created_at: string }
export interface Hit { id: string; isbn13: string | null; title: string; author: string | null; publisher: string | null; published_year: number | null; cover_url: string | null }

export type Origin = 'paste' | 'ai' | 'manual'
export const ORIGIN: Record<Origin, string> = { paste: '붙여넣기', ai: 'AI', manual: '직접 작성' }
export interface Chapter { id: string; level: number; title: string; summary: string | null; summary_source: Origin | null; updated_at: string }
export interface Memo { id: string; content: string; chapter_id: string | null }
/** 한 책의 목차·요약 전체. unsorted = 어느 장인지 정하지 못한 글 */
export interface Outline { chapters: Chapter[]; unsorted: { id: string; content: string }[]; memos: Memo[]; oneLine: string | null; points: string[] }
