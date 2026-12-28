import { Area, Chips, Label, Select, StarInput } from '@/components/ui'
import { daysIn, fromStored, NONE, thisMonth, toStored, type Ymd } from '@/lib/dates'
import { STATUS, type Reading, type ReadingDraft, type Status } from '@/lib/types'

export interface ReadingForm { status: Status; start: Ymd; end: Ymd; rating: number | null; review: string }
export const newReading = (): ReadingForm => ({ status: 'done', start: NONE, end: thisMonth(), rating: null, review: '' })
export const editReading = (r: Reading): ReadingForm => ({
  status: r.status, start: fromStored(r.started_on, r.started_precision), end: fromStored(r.finished_on, r.finished_precision), rating: r.rating, review: r.review ?? '',
})
const ends = (s: Status) => s === 'done' || s === 'stopped'

/** 저장할 값, 또는 고쳐야 할 까닭 */
export function readingOf(f: ReadingForm): ReadingDraft | string {
  const half = (v: Ymd) => !!v.y && !v.m
  if ((f.status !== 'want' && half(f.start)) || (ends(f.status) && half(f.end))) return '연도와 함께 월도 골라 주세요.'
  const a = toStored(f.status === 'want' ? NONE : f.start, 'start'), b = toStored(ends(f.status) ? f.end : NONE, 'end')
  if (a.on && b.on && a.on > b.on) return '끝낸 때가 시작한 때보다 빨라요.'
  return {
    status: f.status, started_on: a.on, started_precision: a.precision, finished_on: b.on, finished_precision: b.precision,
    rating: ends(f.status) ? f.rating : null, review: f.review.trim() || null,
  }
}

const now = new Date().getFullYear(), YEARS = Array.from({ length: 70 }, (_, i) => String(now - i))
function When({ label, value, onChange }: { label: string; value: Ymd; onChange: (v: Ymd) => void }) {
  const { y, m, d } = value, days = y && m ? daysIn(+y, +m) : 31
  return (
    <fieldset className="min-w-0">
      <legend><Label>{label}</Label></legend>
      <div className="grid grid-cols-[1.25fr_1fr_1fr] gap-2">
        <Select name={`${label} 연도`} value={y} onChange={(e) => onChange(e.target.value ? { ...value, y: e.target.value } : NONE)}>
          <option value="">연도 모름</option>{(y && !YEARS.includes(y) ? [y, ...YEARS] : YEARS).map((v) => <option key={v} value={v}>{v}년</option>)}
        </Select>
        <Select name={`${label} 월`} value={m} disabled={!y} onChange={(e) => onChange({ y, m: e.target.value, d: '' })}>
          <option value="">월</option>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}월</option>)}
        </Select>
        <Select name={`${label} 일`} value={d} disabled={!m} onChange={(e) => onChange({ y, m, d: e.target.value })}>
          <option value="">일 모름</option>{Array.from({ length: days }, (_, i) => <option key={i} value={i + 1}>{i + 1}일</option>)}
        </Select>
      </div>
    </fieldset>
  )
}

export function ReadingFields({ form: f, onChange, review = true }: { form: ReadingForm; onChange: (f: ReadingForm) => void; review?: boolean }) {
  const set = (p: Partial<ReadingForm>) => onChange({ ...f, ...p })
  return (
    <div className="space-y-4">
      <div><Label>상태</Label><Chips label="상태" value={f.status} options={Object.entries(STATUS) as [Status, string][]} onChange={(status) => set({ status })} /></div>
      {ends(f.status) && <When label={f.status === 'done' ? '다 읽은 때' : '그만 읽은 때'} value={f.end} onChange={(end) => set({ end })} />}
      {f.status !== 'want' && <When label={ends(f.status) ? '시작한 때 (선택)' : '시작한 때'} value={f.start} onChange={(start) => set({ start })} />}
      {ends(f.status) && <div><Label>별점 (선택)</Label><StarInput value={f.rating} onChange={(rating) => set({ rating })} /></div>}
      {review && <Area label="감상 (선택)" value={f.review} onChange={(e) => set({ review: e.target.value })} />}
    </div>
  )
}
