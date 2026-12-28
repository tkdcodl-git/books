// 연도·월별 독서 이력
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge, Button, Card, Cover, Empty, Source, Stars, Title } from '@/components/ui'
import { useBooks } from '@/data/store'
import { period } from '@/lib/dates'
import { go } from '@/lib/route'
import { doneList } from '@/lib/stats'
import type { Book, Reading } from '@/lib/types'
import { ReadingSheet } from './ReadingSheet'

interface Item { book: Book; r: Reading; nth: number }
export function History() {
  const { books, readings } = useBooks(), [add, setAdd] = useState(false)
  const { now, years, undated } = useMemo(() => {
    const nth = new Map(doneList(books, readings).map((d) => [d.r.id, d.nth]))
    const list: Item[] = books.flatMap((book) => (readings[book.id] ?? []).filter((r) => r.status !== 'want').map((r) => ({ book, r, nth: nth.get(r.id) ?? 1 })))
    const ended = list.filter((i) => i.r.status !== 'reading' && i.r.finished_on).sort((a, b) => b.r.finished_on!.localeCompare(a.r.finished_on!) || b.r.created_at.localeCompare(a.r.created_at))
    const years = new Map<string, Map<string, Item[]>>()
    for (const i of ended) {
      const [y, m] = i.r.finished_on!.split('-'), months = years.get(y) ?? new Map<string, Item[]>()
      years.set(y, months.set(m, [...(months.get(m) ?? []), i]))
    }
    return { now: list.filter((i) => i.r.status === 'reading').sort((a, b) => (b.r.started_on ?? '').localeCompare(a.r.started_on ?? '')), years: [...years], undated: list.filter((i) => i.r.status !== 'reading' && !i.r.finished_on) }
  }, [books, readings])
  return (
    <div className="space-y-4">
      <div className="flex min-h-9 items-center justify-between"><h1 className="text-[17px] font-bold">독서 이력</h1>{books.length > 0 && <Button small onClick={() => setAdd(true)}><Plus className="size-4" aria-hidden />재독 추가</Button>}</div>
      {!now.length && !years.length && !undated.length && <Empty title="아직 이력이 없어요">책을 추가하거나 다 읽은 때를 적으면 여기에 쌓여요.</Empty>}
      {now.length > 0 && <Card><Title>읽는 중</Title><Lines items={now} /></Card>}
      {years.map(([y, months]) => (
        <Card key={y}>
          <Title action={<span className="text-[13px] font-semibold text-dim">완독 {[...months.values()].flat().filter((i) => i.r.status === 'done').length}권</span>}>{y}년</Title>
          {[...months].map(([m, items]) => <div key={m} className="flex gap-3 border-t py-1 first-of-type:border-t-0"><h3 className="w-8 shrink-0 pt-4 text-[13px] font-bold text-dim">{+m}월</h3><Lines items={items} /></div>)}
        </Card>
      ))}
      {undated.length > 0 && <Card><Title>날짜 없음</Title><Lines items={undated} /></Card>}
      {books.length > 0 && <Source />}
      <ReadingSheet open={add} target={null} onClose={() => setAdd(false)} />
    </div>
  )
}
const Lines = ({ items }: { items: Item[] }) => (
  <ul className="min-w-0 flex-1 divide-y">{items.map(({ book, r, nth }) => (
    <li key={r.id}><button type="button" onClick={() => go(`#/book/${book.id}/log`)} className="press flex w-full items-center gap-3 py-2.5 text-left">
      <Cover src={book.cover_url} title={book.title} className="w-10 rounded" />
      <span className="min-w-0 flex-1"><span className="line-clamp-2 text-[15px] leading-5 font-semibold">{book.title}</span><span className="mt-0.5 block text-xs text-dim">{period(r)}</span></span>
      <span className="flex shrink-0 flex-col items-end gap-1">{r.status !== 'done' ? <Badge status={r.status} /> : nth > 1 && <span className="text-xs font-semibold text-up">{nth}번째</span>}<Stars n={r.rating} /></span>
    </button></li>))}</ul>
)
