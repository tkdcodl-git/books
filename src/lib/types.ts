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
