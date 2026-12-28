import { describe, expect, it } from 'vitest'
import { byRecent, fromStored, period, showDate, toStored } from './dates'
import type { Reading } from './types'

describe('읽은 시기', () => {
  it('연·월만 알면 시작은 1일, 끝은 말일', () => {
    expect(toStored({ y: '2026', m: '3', d: '' }, 'start')).toEqual({ on: '2026-03-01', precision: 'month' })
    expect(toStored({ y: '2028', m: '2', d: '' }, 'end')).toEqual({ on: '2028-02-29', precision: 'month' })
  })
  it('같은 달의 날짜 시작과 월 끝이 뒤집히지 않는다', () => {
    const a = toStored({ y: '2026', m: '3', d: '15' }, 'start'), b = toStored({ y: '2026', m: '3', d: '' }, 'end')
    expect(a.on! <= b.on!).toBe(true)
  })
  it('없는 날짜는 말일로 맞추고, 연도만 있으면 비운다', () => {
    expect(toStored({ y: '2026', m: '2', d: '31' }, 'end').on).toBe('2026-02-28')
    expect(toStored({ y: '2026', m: '', d: '' }, 'end').on).toBeNull()
  })
  it('저장한 값을 그대로 되돌린다', () => {
    expect(fromStored('2026-11-30', 'month')).toEqual({ y: '2026', m: '11', d: '' })
    expect(fromStored('2026-11-05', 'day')).toEqual({ y: '2026', m: '11', d: '5' })
    expect(showDate('2026-11-30', 'month')).toBe('2026.11')
  })
  it('기간과 순서', () => {
    const r = (o: Partial<Reading>) => ({ id: '', book_id: '', status: 'done', started_on: null, started_precision: 'day', finished_on: null, finished_precision: 'day', rating: null, review: null, created_at: '', ...o }) as Reading
    expect(period(r({ started_on: '2026-10-01', started_precision: 'month', finished_on: '2026-11-20' }))).toBe('2026.10 ~ 2026.11.20')
    const old = r({ id: 'old', finished_on: '2020-01-01' }), now = r({ id: 'now', status: 'reading', started_on: '2019-01-01' }), re = r({ id: 're', finished_on: '2026-01-01' })
    expect([old, re, now].sort(byRecent).map((x) => x.id)).toEqual(['now', 're', 'old'])
  })
})
