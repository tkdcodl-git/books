// 예스24에서 찾은 책 목록 — 책 추가 창과 검색 탭이 함께 쓴다
import { SearchX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Bone, Button, Cover, Empty, Problem, Source, Spinner } from '@/components/ui'
import { lookupBook, say, searchBooks } from '@/data/client'
import { useBooks } from '@/data/store'
import { go } from '@/lib/route'
import type { Hit } from '@/lib/types'
import { formOf, type BookForm } from './BookFields'

/** ask 가 새로 만들어질 때마다 찾는다(같은 말로 다시 찾기도 된다). title 이 있으면 서재에 있는 책은 빼고 제목을 단다 */
export function Hits({ ask, title, onPick }: { ask: { q: string } | null; title?: string; onPick: (f: BookForm) => void }) {
  const [hits, setHits] = useState<Hit[] | null>(null), [last, setLast] = useState({ q: '', page: 1, more: false })
  const [busy, setBusy] = useState<'search' | 'more' | string | null>(null), [err, setErr] = useState('')
  const job = useRef<AbortController | null>(null), books = useBooks((s) => s.books)

  const run = async <T,>(tag: string, work: (s: AbortSignal) => Promise<T>, then: (v: T) => void) => {
    job.current?.abort()
    const c = (job.current = new AbortController())
    setBusy(tag); setErr('')
    try { const v = await work(c.signal); if (!c.signal.aborted) then(v) }
    catch (e) { if (!c.signal.aborted) setErr(say(e, '책 정보를 받지 못했어요. 잠시 뒤 다시 시도해 주세요.')) }
    finally { if (job.current === c) setBusy(null) }
  }
  const search = (q: string, page: number) => {
    if (page === 1) setHits(null)
    void run(page === 1 ? 'search' : 'more', (s) => searchBooks(q, page, s), (r) => { setHits((h) => (page === 1 ? r.items : [...(h ?? []), ...r.items.filter((x) => !h?.some((y) => y.id === x.id))])); setLast({ q, page, more: r.more }) })
  }
  useEffect(() => {
    if (ask) search(ask.q, 1); else { setHits(null); setErr(''); setBusy(null) }
    return () => job.current?.abort()
  }, [ask]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!ask) return null
  const mineOf = (h: Hit) => (h.isbn13 ? books.find((b) => b.isbn13 === h.isbn13) : undefined), list = title ? hits?.filter((h) => !mineOf(h)) : hits
  return (
    <section className="space-y-3">
      {title && <h2 className="border-t pt-4 text-[13px] font-bold">{title}</h2>}
      <Problem>{err}</Problem>
      {busy === 'search' && <div role="status" aria-label="검색 중">{[0, 1, 2, 3].map((i) => <div key={i} className="flex items-center gap-3 py-2.5"><Bone className="h-[66px] w-11" /><div className="flex-1 space-y-2"><Bone className="h-4 w-2/3" /><Bone className="h-3 w-1/2" /></div></div>)}</div>}
      {list?.length === 0 && (hits!.length ? <p className="text-[13px] text-dim">찾은 책이 모두 서재에 있어요.</p> : <Empty icon={SearchX} title="검색 결과가 없어요">검색어를 줄이거나 ISBN으로 찾아보세요.</Empty>)}
      {!!list?.length && (
        <ul className="divide-y">
          {list.map((h) => {
            const mine = mineOf(h)
            return (
              <li key={h.id}>
                <button type="button" disabled={busy === h.id} onClick={() => (mine ? go(`#/book/${mine.id}`) : void run(h.id, (s) => lookupBook(h, s), (b) => onPick(formOf(b))))} className="press flex w-full items-center gap-3 py-2.5 text-left">
                  <Cover src={h.cover_url} title={h.title} className="w-11 rounded" />
                  <span className="min-w-0 flex-1"><span className="line-clamp-2 text-[15px] leading-5 font-semibold">{h.title}</span><span className="mt-0.5 line-clamp-1 text-xs text-dim">{[h.author, h.publisher, h.published_year].filter(Boolean).join(' · ')}</span></span>
                  {busy === h.id ? <Spinner /> : mine && <span className="shrink-0 text-xs font-semibold text-up">서재에 있음</span>}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {last.more && !!hits?.length && <Button small busy={busy === 'more'} className="w-full" onClick={() => search(last.q, last.page + 1)}>더 보기</Button>}
      {!!hits?.length && <Source />}
    </section>
  )
}
