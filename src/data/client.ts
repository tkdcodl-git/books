// Supabase 연결과 기기 열쇠. 열쇠는 비밀번호를 맞힌 기기에만 있고, 요청마다 머리글로 보낸다
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { BookDraft, Hit } from '@/lib/types'

const KEY = 'books.deviceKey'
/** 아직 저장되지 않은 장 요약의 임시 보관 자리(이 기기에만) */
export const DRAFT = 'books.draft.'
export const configured = !!(__SUPABASE_URL__ && __SUPABASE_KEY__)
const readKey = () => { try { return localStorage.getItem(KEY) ?? '' } catch { return '' } }

let sb: SupabaseClient | null = null
export function db(): SupabaseClient {
  const key = readKey()
  return (sb ??= createClient(__SUPABASE_URL__, __SUPABASE_KEY__, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: key ? { 'x-books-key': key } : {} } }))
}
export function setKey(key: string | null) {
  if (key) localStorage.setItem(KEY, key); else { localStorage.removeItem(KEY); for (const k of Object.keys(localStorage)) if (k.startsWith(DRAFT)) localStorage.removeItem(k) }
  sb = null
}

/** 화면에 그대로 보여 줄 수 있는 오류 */
export class UserError extends Error {}
export const say = (e: unknown, fallback: string) =>
  e instanceof UserError ? e.message : !navigator.onLine ? '인터넷 연결을 확인하고 다시 시도해 주세요.' : fallback

async function api<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(path, { headers: { 'x-books-key': readKey() }, signal })
  const body = await res.json().catch(() => null)
  if (!res.ok || !body) throw new UserError(body?.error ?? '책 정보를 받지 못했어요. 잠시 뒤 다시 시도해 주세요.')
  return body as T
}
export const searchBooks = (q: string, page: number, signal?: AbortSignal) =>
  api<{ items: Hit[]; more: boolean }>(`/api/books/search?${new URLSearchParams({ q, page: String(page) })}`, signal)
export const lookupBook = (h: Pick<Hit, 'id' | 'isbn13'>, signal?: AbortSignal) =>
  api<BookDraft>(`/api/books/lookup?${new URLSearchParams(h.isbn13 ? { isbn: h.isbn13 } : { id: h.id })}`, signal)
