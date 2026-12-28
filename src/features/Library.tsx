import { LayoutGrid, List, Plus, Search, SearchX, TriangleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge, Bone, Button, Chips, Cover, Empty, IconButton, Input, Source, Stars } from '@/components/ui'
import { useBooks } from '@/data/store'
import { period } from '@/lib/dates'
import { go } from '@/lib/route'
import { STATUS, type Status } from '@/lib/types'

const VIEW = 'books.view'
const GRID = 'grid grid-cols-3 gap-x-3 gap-y-5 min-[480px]:grid-cols-4 min-[769px]:grid-cols-6 min-[1200px]:grid-cols-8'

export function Library({ onAdd }: { onAdd: () => void }) {
  const { state, books, readings, load } = useBooks()
  const [q, setQ] = useState(''), [status, setStatus] = useState<Status | 'all'>('all')
  const [view, setView] = useState(() => (localStorage.getItem(VIEW) === 'list' ? 'list' : 'grid'))
  const flip = () => { const v = view === 'grid' ? 'list' : 'grid'; localStorage.setItem(VIEW, v); setView(v) }
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    return books.filter((b) => (status === 'all' || readings[b.id]?.[0]?.status === status) && words.every((w) => `${b.title} ${b.author ?? ''}`.toLowerCase().includes(w)))
  }, [books, readings, q, status])

  if (state === 'error') return <Empty icon={TriangleAlert} title="서재를 불러오지 못했어요" action={<Button small onClick={load}>다시 시도</Button>}>인터넷 연결을 확인하고 다시 시도해 주세요.</Empty>
  if (state !== 'ready') return <div role="status" aria-label="불러오는 중" className={GRID}>{Array.from({ length: 9 }, (_, i) => <div key={i} className="space-y-2"><Bone className="aspect-[2/3]" /><Bone className="h-3 w-4/5" /></div>)}</div>
  if (!books.length) return <Empty title="아직 책이 없어요" action={<Button kind="primary" small onClick={onAdd}><Plus className="size-4" aria-hidden />책 추가</Button>}>제목이나 저자로 찾아 첫 책을 추가해 보세요.</Empty>
  return (
    <div className="space-y-4">
      <div className="relative"><Search className="pointer-events-none absolute top-3.5 left-3.5 size-4 text-dim" aria-hidden /><Input type="search" aria-label="서재 검색" placeholder="제목, 저자" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" /></div>
      <Chips label="상태 필터" value={status} onChange={setStatus} options={[['all', '전체'], ...(Object.entries(STATUS) as [Status, string][])]} />
      <div className="flex items-center justify-between"><p className="text-xs text-dim">{shown.length === books.length ? `${books.length}권` : `${shown.length}권 / 전체 ${books.length}권`}</p><IconButton icon={view === 'grid' ? List : LayoutGrid} label={view === 'grid' ? '목록으로 보기' : '표지로 보기'} onClick={flip} className="-mr-2" /></div>
      {!shown.length ? <Empty icon={SearchX} title="조건에 맞는 책이 없어요">검색어나 상태를 바꿔 보세요.</Empty> : view === 'grid' ? (
        <ul className={GRID}>
          {shown.map((b) => { const r = readings[b.id]?.[0]; return (
            <li key={b.id} className="min-w-0"><button type="button" onClick={() => go(`#/book/${b.id}`)} className="press block w-full text-left">
              <Cover src={b.cover_url} title={b.title} /><span className="mt-2 line-clamp-2 text-[13px] leading-[18px] font-semibold">{b.title}</span>
              <span className="mt-1 flex items-center gap-1.5">{r && <Badge status={r.status} />}<Stars n={r?.rating ?? null} /></span>
            </button></li>) })}
        </ul>
      ) : (
        <ul className="divide-y">
          {shown.map((b) => { const r = readings[b.id]?.[0]; return (
            <li key={b.id}><button type="button" onClick={() => go(`#/book/${b.id}`)} className="press flex w-full items-center gap-3 py-2.5 text-left">
              <Cover src={b.cover_url} title={b.title} className="w-10 rounded" />
              <span className="min-w-0 flex-1"><span className="line-clamp-1 text-[15px] font-semibold">{b.title}</span><span className="mt-0.5 line-clamp-1 text-xs text-dim">{[b.author, b.genre].filter(Boolean).join(' · ')}</span></span>
              <span className="flex shrink-0 flex-col items-end gap-1">{r && <Badge status={r.status} />}<span className="flex items-center gap-1.5 text-xs text-dim"><Stars n={r?.rating ?? null} />{r && period(r).split(' ~ ').at(-1)}</span></span>
            </button></li>) })}
        </ul>
      )}
      <div className="pt-4"><Source /></div>
    </div>
  )
}
