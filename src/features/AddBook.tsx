// 책 추가 — 검색 → 고르기 → 읽은 시기만 넣고 저장
import { ChevronDown, ChevronLeft, Search, SearchX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from '@/components/feedback'
import { Sheet } from '@/components/Sheet'
import { Bone, Button, Cover, Empty, Input, Problem, Source, Spinner } from '@/components/ui'
import { lookupBook, say, searchBooks } from '@/data/client'
import { saveChapters } from '@/data/outline'
import { useBooks } from '@/data/store'
import { cn } from '@/lib/cn'
import { go } from '@/lib/route'
import type { Hit } from '@/lib/types'
import { BookFields, bookOf, emptyBook, formOf, type BookForm } from './BookFields'
import { countText, rowsOf, TocEditor, toSave, type Row } from './Toc'
import { newReading, ReadingFields, readingOf, type ReadingForm } from './ReadingFields'

export const ADD_BOX = 'add-box'
export function AddBook({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState<BookForm | null>(null), [reading, setReading] = useState<ReadingForm>(newReading), [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const [rows, setRows] = useState<Row[]>([]), [toc, setToc] = useState(false), raw = form?.toc_raw ?? ''
  useEffect(() => { setRows(rowsOf(raw)); setToc(false) }, [raw])
  const register = useBooks((s) => s.register)
  // 그리기 전에 비워야 검색칸이 처음부터 보여 키보드를 이어받는다
  const [was, setWas] = useState(open)
  if (was !== open) { setWas(open); if (open) { setForm(null); setReading(newReading()); setMore(false); setErr('') } }

  const save = async () => {
    const b = bookOf(form!), r = readingOf(reading)
    if (typeof b === 'string') { setErr(b); setMore(true); return }
    if (typeof r === 'string') { setErr(r); return }
    setBusy(true); setErr('')
    try { 
      const id = await register(b, r), list = toSave(rows)
      // 책은 이미 저장됐다. 장 목록만 실패하면 책 상세에서 다시 만들 수 있다
      const ok = !list.length || (await saveChapters(id, list).then(() => true, (e) => { console.error(e); return false }))
      onClose(); toast(ok ? '서재에 추가했어요' : '책은 추가했어요. 장 목록은 목차·요약에서 만들어 주세요'); go(`#/book/${id}`)
    }
    catch (e) { setErr(say(e, '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.')) }
    finally { setBusy(false) }
  }
  return (
    <Sheet open={open} onClose={onClose} locked={busy} title="책 추가" focus={ADD_BOX}
      footer={form && <><Button onClick={() => { setForm(null); setErr('') }} disabled={busy}><ChevronLeft className="size-4" aria-hidden />다시 찾기</Button><Button kind="primary" busy={busy} onClick={save}>저장</Button></>}>
      {/* 검색 결과는 '다시 찾기' 로 돌아올 수 있게 남겨 둔다 */}
      <div hidden={!!form}><Finder active={open} onPick={(f, manual) => { setForm(f); setMore(manual); setErr('') }} /></div>
      {form && (
        <div className="space-y-5">
          <div className="flex gap-4">
            <Cover src={form.cover_url || null} title={form.title || '표지 없음'} className="w-20" />
            <div className="min-w-0 flex-1 self-center">
              <p className="text-[15px] leading-5 font-semibold">{form.title || '제목 없음'}</p>
              <p className="mt-1 text-xs leading-4 text-dim">{[form.author, form.publisher, form.published_year].filter(Boolean).join(' · ')}</p>
              <p className="mt-1 text-xs leading-4 text-dim">{[form.genre, form.page_count && `${form.page_count}쪽`].filter(Boolean).join(' · ')}</p>
              {!rows.length && <p className="mt-1 text-xs font-semibold text-gold">목차가 없어요. 아래 책 정보에서 붙여넣을 수 있어요</p>}
            </div>
          </div>
          <ReadingFields form={reading} onChange={(f) => { setReading(f); setErr('') }} review={false} />
          <Problem>{err}</Problem>
          {rows.length > 0 && <div>
            <button type="button" aria-expanded={toc} onClick={() => setToc(!toc)} className="flex h-11 w-full items-center justify-between border-t text-[13px] font-semibold text-dim"><span>목차 <span className="ml-1 text-up">{countText(rows)}</span></span><ChevronDown className={cn('size-4 transition-transform', toc && 'rotate-180')} aria-hidden /></button>
            {toc && <TocEditor rows={rows} onChange={setRows} />}
          </div>}
          <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="flex h-11 w-full items-center justify-between border-t text-[13px] font-semibold text-dim">책 정보 확인·수정<ChevronDown className={cn('size-4 transition-transform', more && 'rotate-180')} aria-hidden /></button>
          {more && <BookFields form={form} onChange={(f) => { setForm(f); setErr('') }} />}
          {form.source_url && <Source href={form.source_url} />}
        </div>
      )}
    </Sheet>
  )
}

function Finder({ active, onPick }: { active: boolean; onPick: (f: BookForm, manual: boolean) => void }) {
  const [q, setQ] = useState(''), [hits, setHits] = useState<Hit[] | null>(null), [last, setLast] = useState({ q: '', page: 1, more: false })
  const [busy, setBusy] = useState<'search' | 'more' | string | null>(null), [err, setErr] = useState('')
  const job = useRef<AbortController | null>(null), books = useBooks((s) => s.books)
  useEffect(() => { if (!active) { job.current?.abort(); setQ(''); setHits(null); setErr(''); setBusy(null) } }, [active])

  const run = async <T,>(tag: string, work: (s: AbortSignal) => Promise<T>, then: (v: T) => void) => {
    job.current?.abort()
    const c = (job.current = new AbortController())
    setBusy(tag); setErr('')
    try { const v = await work(c.signal); if (!c.signal.aborted) then(v) }
    catch (e) { if (!c.signal.aborted) setErr(say(e, '책 정보를 받지 못했어요. 잠시 뒤 다시 시도해 주세요.')) }
    finally { if (job.current === c) setBusy(null) }
  }
  const search = (page: number) => {
    const word = page === 1 ? q.trim() : last.q
    if (!word) return
    if (page === 1) setHits(null)
    void run(page === 1 ? 'search' : 'more', (s) => searchBooks(word, page, s), (r) => { setHits((h) => (page === 1 ? r.items : [...(h ?? []), ...r.items.filter((x) => !h?.some((y) => y.id === x.id))])); setLast({ q: word, page, more: r.more }) })
  }
  return (
    <div className="space-y-3">
      <form role="search" className="flex gap-2" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); search(1) }}>
        <Input id={ADD_BOX} type="search" enterKeyHint="search" aria-label="책 검색" placeholder="제목, 저자 또는 ISBN" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button type="submit" aria-label="검색" kind="primary" className="size-11 px-0" disabled={!q.trim()}><Search className="size-5" aria-hidden /></Button>
      </form>
      <Problem>{err}</Problem>
      {busy === 'search' && <div role="status" aria-label="검색 중">{[0, 1, 2, 3].map((i) => <div key={i} className="flex items-center gap-3 py-2.5"><Bone className="h-[66px] w-11" /><div className="flex-1 space-y-2"><Bone className="h-4 w-2/3" /><Bone className="h-3 w-1/2" /></div></div>)}</div>}
      {hits?.length === 0 && <Empty icon={SearchX} title="검색 결과가 없어요">검색어를 줄이거나 ISBN으로 찾아보세요.</Empty>}
      {!!hits?.length && (
        <ul className="divide-y">
          {hits.map((h) => {
            const mine = h.isbn13 && books.find((b) => b.isbn13 === h.isbn13)
            return (
              <li key={h.id}>
                <button type="button" disabled={busy === h.id} onClick={() => (mine ? go(`#/book/${mine.id}`) : void run(h.id, (s) => lookupBook(h, s), (b) => onPick(formOf(b), false)))} className="press flex w-full items-center gap-3 py-2.5 text-left">
                  <Cover src={h.cover_url} title={h.title} className="w-11 rounded" />
                  <span className="min-w-0 flex-1"><span className="line-clamp-2 text-[15px] leading-5 font-semibold">{h.title}</span><span className="mt-0.5 line-clamp-1 text-xs text-dim">{[h.author, h.publisher, h.published_year].filter(Boolean).join(' · ')}</span></span>
                  {busy === h.id ? <Spinner /> : mine && <span className="shrink-0 text-xs font-semibold text-up">서재에 있음</span>}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {last.more && !!hits?.length && <Button small busy={busy === 'more'} className="w-full" onClick={() => search(last.page + 1)}>더 보기</Button>}
      {!!hits?.length && <Source />}
      <button type="button" onClick={() => onPick({ ...emptyBook, title: hits ? last.q : q.trim() }, true)} className="h-11 w-full text-[13px] font-semibold text-up">찾는 책이 없나요? 직접 입력</button>
    </div>
  )
}
