import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Columns } from '@/components/Columns'
import { Button, Card, Cover, Empty, IconButton, Source, Title } from '@/components/ui'
import { useBooks } from '@/data/store'
import { showDate } from '@/lib/dates'
import { go } from '@/lib/route'
import { byMonth, doneList, genres, inYear, pages, yearOf } from '@/lib/stats'
import type { Book } from '@/lib/types'

export function Dashboard({ onAdd }: { onAdd: () => void }) {
  const { books, readings } = useBooks(), now = new Date().getFullYear(), [year, setYear] = useState(now), [month, setMonth] = useState<number | null>(null)
  const done = useMemo(() => doneList(books, readings), [books, readings])
  if (!books.length) return <Empty title="아직 책이 없어요" action={<Button kind="primary" small onClick={onAdd}><Plus className="size-4" aria-hidden />책 추가</Button>}>책을 추가하면 독서 기록이 여기에 모여요.</Empty>
  const current = inYear(done, now), page = pages(current), reading = books.filter((b) => readings[b.id]?.[0]?.status === 'reading'), again = done.length - new Set(done.map((d) => d.book.id)).size
  const months = byMonth(inYear(done, year)), first = Math.min(now, ...done.map((d) => yearOf(d.r) ?? now)), share = genres(done), most = share[0]?.count ?? 1
  const step = (n: number) => { setYear(year + n); setMonth(null) }
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 min-[769px]:grid-cols-4">
        <Tile label="올해 읽은 책" value={current.length} unit="권" />
        <Tile label="누적" value={done.length} unit="권" note={again ? `재독 ${again}번 포함` : ''} />
        <Tile label="올해 읽은 쪽수" value={page.sum} unit="쪽" note={page.missing ? `쪽수 없는 ${page.missing}권 제외` : ''} />
        <Tile label="읽는 중" value={reading.length} unit="권" />
      </dl>
      {reading.length > 0 && <Card><Title>읽는 중</Title><Row books={reading.map((b) => ({ key: b.id, book: b, note: readings[b.id][0].started_on ? `${showDate(readings[b.id][0].started_on, readings[b.id][0].started_precision)} 시작` : '' }))} /></Card>}
      <div className="grid gap-4 min-[769px]:grid-cols-2">
        <Card>
          <Title action={<div className="flex items-center"><IconButton icon={ChevronLeft} label="이전 해" disabled={year <= first} onClick={() => step(-1)} className="disabled:opacity-30" /><span className="min-w-14 text-center text-[13px] font-semibold">{year}년</span><IconButton icon={ChevronRight} label="다음 해" disabled={year >= now} onClick={() => step(1)} className="disabled:opacity-30" /></div>}>월별 독서량</Title>
          <Columns label={`${year}년 월별 읽은 권수`} values={months.map((m) => m.length)} value={month} onPick={setMonth} />
          {month !== null && <div className="mt-3 border-t pt-3"><p className="mb-2 text-[13px] font-semibold">{month + 1}월 {months[month].length}권</p>{months[month].map((d) => <button key={d.r.id} type="button" onClick={() => go(`#/book/${d.book.id}`)} className="press block min-h-9 w-full truncate text-left text-[13px] text-dim">{d.book.title}</button>)}</div>}
        </Card>
        <Card>
          <Title>장르별 비중</Title>
          {!share.length ? <Empty title="완독한 책이 없어요" /> : (
            <ul className="space-y-3">{share.map((g) => (
              <li key={g.name} title={`${g.name} ${g.count}권`}>
                <p className="mb-1.5 flex justify-between gap-3 text-[13px]"><span className="min-w-0 truncate">{g.name}<span className="ml-1.5 text-xs text-dim">{g.count}권</span></span><b className="font-semibold">{g.percent}%</b></p>
                <i aria-hidden className="block h-2 rounded-r-[4px] bg-up" style={{ width: `${(g.count / most) * 100}%` }} />
              </li>))}</ul>
          )}
        </Card>
      </div>
      {done.length > 0 && <Card><Title action={<Button small onClick={() => go('#/history')}>전체 이력</Button>}>최근 읽은 책</Title><Row books={done.slice(0, 8).map((d) => ({ key: d.r.id, book: d.book, note: showDate(d.r.finished_on, d.r.finished_precision) }))} /></Card>}
      <Source />
    </div>
  )
}
function Tile({ label, value, unit, note }: { label: string; value: number; unit: string; note?: ReactNode }) {
  return <div className="rounded-card border border-white/[.07] bg-[#282828]/60 p-4"><dt className="text-xs font-semibold text-dim">{label}</dt><dd className="mt-1 text-[22px] leading-7 font-bold">{value.toLocaleString()}<span className="ml-0.5 text-[13px] font-semibold text-dim">{unit}</span>{note && <span className="block text-[11px] leading-4 font-medium text-dim">{note}</span>}</dd></div>
}
/** 옆으로 넘기는 표지 줄 */
function Row({ books }: { books: { key: string; book: Book; note: string }[] }) {
  return (
    <ul className="-mx-4 flex gap-3 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none]">{books.map(({ key, book, note }) => (
      <li key={key} className="w-[84px] shrink-0"><button type="button" onClick={() => go(`#/book/${book.id}`)} className="press block w-full text-left"><Cover src={book.cover_url} title={book.title} /><span className="mt-1.5 line-clamp-2 text-xs leading-4 font-semibold">{book.title}</span><span className="mt-0.5 block text-[11px] text-dim">{note}</span></button></li>))}</ul>
  )
}
