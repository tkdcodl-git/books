import type { Precision, Reading, ReadingDraft } from './types'

/** 화면에서 고른 연·월·일. 일이 비면 '연·월만 앎' */
export interface Ymd { y: string; m: string; d: string }
export const NONE: Ymd = { y: '', m: '', d: '' }
export type Stored = { on: string | null; precision: Precision }

const two = (n: number | string) => String(n).padStart(2, '0')
export const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()

/** 연·월만 알면 시작은 1일, 끝은 말일로 둔다 — '3월 15일 시작 · 3월 끝' 이 뒤집힌 날짜가 되지 않게 */
export function toStored({ y, m, d }: Ymd, edge: 'start' | 'end'): Stored {
  if (!y || !m) return { on: null, precision: 'day' }
  const last = daysIn(+y, +m)
  if (d) return { on: `${y}-${two(m)}-${two(Math.min(+d, last))}`, precision: 'day' }
  return { on: `${y}-${two(m)}-${edge === 'start' ? '01' : two(last)}`, precision: 'month' }
}
export function fromStored(on: string | null, precision: Precision): Ymd {
  if (!on) return NONE
  const [y, m, d] = on.split('-')
  return { y, m: String(+m), d: precision === 'day' ? String(+d) : '' }
}
/** 2026.11.20 또는 2026.11 */
export const showDate = (on: string | null, precision: Precision) => (on ? on.slice(0, precision === 'day' ? 10 : 7).replaceAll('-', '.') : '')

export const thisMonth = (now = new Date()): Ymd => ({ y: String(now.getFullYear()), m: String(now.getMonth() + 1), d: '' })

/** '2026.10 ~ 2026.11.20' */
export function period(r: ReadingDraft): string {
  const a = showDate(r.started_on, r.started_precision), b = showDate(r.finished_on, r.finished_precision)
  if (a && b) return a === b ? a : `${a} ~ ${b}`
  return a ? `${a} ~` : b
}
const at = (r: Reading) => r.finished_on ?? r.started_on ?? ''
/** 최근 이력이 먼저. 읽는 중은 맨 앞, 날짜가 같으면 나중에 적은 것이 앞 */
export const byRecent = (a: Reading, b: Reading) =>
  Number(b.status === 'reading') - Number(a.status === 'reading') || at(b).localeCompare(at(a)) || b.created_at.localeCompare(a.created_at)
