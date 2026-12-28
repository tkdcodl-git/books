// 책 추가 — 검색 → 고르기 → 읽은 시기만 넣고 저장
import { ChevronDown, ChevronLeft, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from '@/components/feedback'
import { Sheet } from '@/components/Sheet'
import { Area, Button, Cover, Input, Problem, ScanHint, Source } from '@/components/ui'
import { say } from '@/data/client'
import { saveChapters } from '@/data/outline'
import { useBooks } from '@/data/store'
import { cn } from '@/lib/cn'
import { go } from '@/lib/route'
import { useSaving } from '@/lib/saving'
import { BookFields, bookOf, emptyBook, type BookForm } from './BookFields'
import { Hits } from './Hits'
import { countText, rowsOf, TocEditor, toSave, type Row } from './Toc'
import { newReading, ReadingFields, readingOf, type ReadingForm } from './ReadingFields'

export const ADD_BOX = 'add-box'
/** 검색 탭에서 이미 고른 책. manual 이면 직접 입력 */
export interface Picked { form: BookForm; manual: boolean }
export function AddBook({ open, picked, onClose }: { open: boolean; picked: Picked | null; onClose: () => void }) {
  const [form, setForm] = useState<BookForm | null>(null), [reading, setReading] = useState<ReadingForm>(newReading), [more, setMore] = useState(false)
  // full: 모든 칸을 보인다(직접 입력, 또는 받은 정보에 고칠 것이 있을 때) · bare: 받은 정보에 목차가 없어 붙여넣을 칸을 보인다
  const [full, setFull] = useState(false), [bare, setBare] = useState(false)
  const start = (f: BookForm | null, manual = false) => { setForm(f); setFull(manual); setMore(manual); setBare(!!f && !manual && !f.toc_raw.trim()); setErr('') }
  const [err, setErr] = useState(''), { busy, save: keep } = useSaving()
  const [rows, setRows] = useState<Row[]>([]), [toc, setToc] = useState(false), raw = form?.toc_raw ?? ''
  useEffect(() => { setRows(rowsOf(raw)); setToc(false) }, [raw])
  const register = useBooks((s) => s.register)
  // 그리기 전에 비워야 검색칸이 처음부터 보여 키보드가 함께 열린다
  const [was, setWas] = useState(open)
  if (was !== open) { setWas(open); if (open) { start(picked?.form ?? null, picked?.manual); setReading(newReading()) } }

  const save = async () => {
    const b = bookOf(form!), r = readingOf(reading)
    if (typeof b === 'string') { setErr(b); setFull(true); setMore(true); return }
    if (typeof r === 'string') { setErr(r); return }
    setErr('')
    await keep(async () => {
      const id = await register(b, r), list = toSave(rows)
      // 책은 이미 저장됐다. 장 목록만 실패하면 책 상세에서 다시 만들 수 있다
      const ok = !list.length || (await saveChapters(id, list).then(() => true, (e) => { console.error(e); return false }))
      return { id, ok }
    }, ({ id, ok }) => { onClose(); toast(ok ? '서재에 추가했어요' : '책은 추가했어요. 장 목록은 목차·요약에서 만들어 주세요'); go(`#/book/${id}`) }, (e) => setErr(say(e, '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.')))
  }
  return (
    <Sheet open={open} onClose={onClose} locked={!!busy} title="책 추가"
      footer={form && <>{picked ? <Button onClick={onClose} disabled={!!busy}>취소</Button> : <Button onClick={() => start(null)} disabled={!!busy}><ChevronLeft className="size-4" aria-hidden />다시 찾기</Button>}<Button kind="primary" busy={busy} onClick={save}>저장</Button></>}>
      {/* 검색 결과는 '다시 찾기' 로 돌아올 수 있게 남겨 둔다 */}
      <div hidden={!!form}><Finder active={open} onPick={start} /></div>
      {form && (
        <div className="space-y-5">
          <div className="flex gap-4">
            <Cover src={form.cover_url || null} title={form.title || '표지 없음'} className="w-20" />
            <div className="min-w-0 flex-1 self-center">
              <p className="text-[15px] leading-5 font-semibold">{form.title || '제목 없음'}</p>
              <p className="mt-1 text-xs leading-4 text-dim">{[form.author, form.publisher, form.published_year].filter(Boolean).join(' · ')}</p>
              <p className="mt-1 text-xs leading-4 text-dim">{[form.genre, form.page_count && `${form.page_count}쪽`].filter(Boolean).join(' · ')}</p>
              {!rows.length && <p className="mt-1 text-xs font-semibold text-gold">목차가 없어요. 아래에 붙여넣을 수 있어요</p>}
            </div>
          </div>
          <ReadingFields form={reading} onChange={(f) => { setReading(f); setErr('') }} review={false} />
          <Problem>{err}</Problem>
          {bare && !full && <div><Area label="목차" rows={6} placeholder="목차를 그대로 붙여넣으세요. 한 줄에 하나씩이면 좋아요." value={form.toc_raw} onChange={(e) => setForm({ ...form, toc_raw: e.target.value })} /><ScanHint /></div>}
          {rows.length > 0 && <div>
            <button type="button" aria-expanded={toc} onClick={() => setToc(!toc)} className="flex h-11 w-full items-center justify-between border-t text-[13px] font-semibold text-dim"><span>목차 <span className="ml-1 text-up">{countText(rows)}</span></span><ChevronDown className={cn('size-4 transition-transform', toc && 'rotate-180')} aria-hidden /></button>
            {toc && <TocEditor rows={rows} onChange={setRows} />}
          </div>}
          {(full || form.description) && <div><button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="flex h-11 w-full items-center justify-between border-t text-[13px] font-semibold text-dim">{full ? '책 정보' : '책소개'}<ChevronDown className={cn('size-4 transition-transform', more && 'rotate-180')} aria-hidden /></button>
          {more && (full ? <BookFields form={form} onChange={(f) => { setForm(f); setErr('') }} /> : <p className="text-[13px] leading-6 break-words whitespace-pre-line text-dim">{form.description}</p>)}</div>}
          {form.source_url && <Source href={form.source_url} />}
        </div>
      )}
    </Sheet>
  )
}

function Finder({ active, onPick }: { active: boolean; onPick: (f: BookForm, manual: boolean) => void }) {
  const [q, setQ] = useState(''), [ask, setAsk] = useState<{ q: string } | null>(null)
  useEffect(() => { if (!active) { setQ(''); setAsk(null) } }, [active])
  return (
    <div className="space-y-3">
      <form role="search" className="flex gap-2" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); if (q.trim()) setAsk({ q: q.trim() }) }}>
        <Input id={ADD_BOX} type="search" enterKeyHint="search" aria-label="책 검색" placeholder="제목, 저자 또는 ISBN" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button type="submit" aria-label="검색" kind="primary" className="size-11 px-0" disabled={!q.trim()}><Search className="size-5" aria-hidden /></Button>
      </form>
      <Hits ask={ask} onPick={(f) => onPick(f, false)} />
      <ByHand title={ask?.q ?? q.trim()} onPick={onPick} />
    </div>
  )
}
export const ByHand = ({ title, onPick }: { title: string; onPick: (f: BookForm, manual: boolean) => void }) => <button type="button" onClick={() => onPick({ ...emptyBook, title }, true)} className="h-11 w-full text-[13px] font-semibold text-up">찾는 책이 없나요? 직접 입력</button>
