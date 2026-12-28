// 책 상세의 목차·요약 탭
import { Check, ChevronDown, ClipboardCopy, ClipboardPaste, Copy, Download, ListTree, Pencil, Trash2, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ask, toast } from '@/components/feedback'
import { Sheet } from '@/components/Sheet'
import { Text } from '@/components/Text'
import { Area, Bone, Button, Card, Empty, IconButton, Problem, Select, Title } from '@/components/ui'
import { DRAFT, say } from '@/data/client'
import { applySummaries, deleteNote, loadOutline, readChapter, saveWhole, writeSummary } from '@/data/outline'
import { cheer, land } from '@/lib/cheer'
import { cn } from '@/lib/cn'
import { signs, toMarkdown, toPlain } from '@/lib/match'
import { requestText } from '@/lib/request'
import { saveFile } from '@/lib/save'
import { useSaving } from '@/lib/saving'
import { ORIGIN, type Book, type Chapter, type Outline } from '@/lib/types'
import { asked, PasteSummary } from './PasteSummary'
import { TocSheet } from './Toc'

const copy = async (text: string, done: string) => { try { await navigator.clipboard.writeText(text); toast(done) } catch { toast('복사하지 못했어요. 다시 눌러 주세요.') } }

/** 검색에서 넘어온 장으로 한 번만 내려간다 */
const seen = new WeakSet<Element>()
const reveal = (el: HTMLLIElement | null) => { if (el && !seen.has(el)) { seen.add(el); el.scrollIntoView({ block: 'center' }) } }

export function OutlineTab({ book, first, about, raw, onRaw }: { book: Book; /** 처음에 펼칠 장 */ first?: string; /** 책소개 */ about: string | null; raw: string | null; onRaw: (raw: string) => void }) {
  const [data, setData] = useState<Outline | 'error' | null>(null), [sheet, setSheet] = useState<'toc' | 'paste' | 'whole' | null>(null), [open, setOpen] = useState<string | null>(first ?? null), [write, setWrite] = useState(false)
  const load = useCallback(() => loadOutline(book.id).then(setData, (e) => { console.error(e); setData((d) => d ?? 'error'); toast(say(e, '목차를 불러오지 못했어요.')) }), [book.id])
  useEffect(() => { void load() }, [load])
  if (data === null) return <Card><div role="status" aria-label="불러오는 중" className="space-y-3">{[1, 2, 3, 4].map((i) => <Bone key={i} className="h-5" />)}</div></Card>
  if (data === 'error') return <Card><Empty icon={TriangleAlert} title="목차를 불러오지 못했어요" action={<Button small onClick={() => { setData(null); void load() }}>다시 시도</Button>} /></Card>

  const { chapters, unsorted } = data, units = chapters.filter((c) => c.level === 2), full = chapters.filter((c) => c.summary).length
  const patch = (c: Chapter) => { if (c.summary && !chapters.find((x) => x.id === c.id)?.summary) setTimeout(() => cheer(c.id), 60); setData((d) => (d && d !== 'error' ? { ...d, chapters: d.chapters.map((x) => (x.id === c.id ? c : x)) } : d)) }
  const pack = (to: typeof toPlain) => to({ ...book, one_line_summary: data.oneLine, key_points: data.points }, chapters, unsorted.map((u) => u.content))
  const download = () => saveFile(`${book.title.slice(0, 60)}.md`, pack(toMarkdown), 'text/markdown')
  const show = (s: typeof sheet) => { setOpen(null); setWrite(false); setSheet(s) }   // 쓰던 글은 닫히면서 저장된다
  const has = full > 0 || unsorted.length > 0 || !!data.oneLine || data.points.length > 0
  return (
    <div className="space-y-4">
      {chapters.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          <Button className="px-3" onClick={() => { asked(book.id); void copy(requestText(book, chapters, { about, toc: raw }), '요청문을 복사했어요. Claude에 붙여넣으세요') }}><ClipboardCopy className="size-[18px]" aria-hidden />요청문 복사</Button>
          <Button kind="primary" className="px-3" onClick={() => show('paste')}><ClipboardPaste className="size-[18px]" aria-hidden />요약 붙여넣기</Button>
        </div>
      )}
      {(data.oneLine || data.points.length > 0) ? (
        <Card><Title action={<IconButton icon={Pencil} label="책 전체 요약 수정" onClick={() => show('whole')} />}>책 전체 요약</Title><Text>{[data.oneLine, ...data.points.map((p) => `- ${p}`)].filter(Boolean).join('\n')}</Text></Card>
      ) : full > 0 && <Button className="w-full" onClick={() => show('whole')}><Pencil className="size-4" aria-hidden />책 전체 요약 쓰기</Button>}
      {unsorted.length > 0 && <Unsorted book={book.id} data={data} reload={load} />}
      <Card>
        {!chapters.length ? (raw?.trim() ? <Empty icon={ListTree} title="목차를 장별로 나눠 주세요" action={<Button small kind="primary" onClick={() => show('toc')}>장 목록 만들기</Button>}>나눈 결과를 확인하고 저장하면 장마다 요약을 쓸 수 있어요.</Empty> : <Empty icon={ListTree} title="목차가 없어요" action={<Button small kind="primary" onClick={() => show('toc')}>목차 붙여넣기</Button>}>서점이나 책의 목차를 복사해 붙여넣으세요.</Empty>) : (
          <>
            <Title action={<div className="flex gap-1">{has && <><IconButton icon={Copy} label="요약 복사" onClick={() => copy(pack(toPlain), '요약을 복사했어요')} /><IconButton icon={Download} label="Markdown 내려받기" onClick={download} /></>}<IconButton icon={Pencil} label="장 목록 편집" onClick={() => show('toc')} /></div>}>목차 <span className="ml-1 text-xs font-semibold text-dim">요약 {units.filter((c) => c.summary).length}/{units.length}장</span></Title>
            <ul>{chapters.map((c) => (
              <li key={c.id} data-ch={c.id} ref={c.id === first ? reveal : undefined} className={cn('border-t first:border-t-0', c.level === 1 && 'border-t-0 pt-3 first:pt-0')}>
                <button type="button" aria-expanded={open === c.id} onClick={() => { setOpen(open === c.id ? null : c.id); setWrite(!c.summary || hasDraft(c.id)) }} className={cn('flex min-h-12 w-full items-center gap-2.5 py-2.5 text-left', c.level === 3 && 'pl-6')}>
                  {(c.level > 1 || c.summary) && <span data-dot aria-label={c.summary ? '요약 있음' : '요약 없음'} role="img" className={cn('grid size-[18px] shrink-0 place-items-center rounded-full', c.summary ? 'bg-up text-bg' : 'ring-1 ring-white/20 ring-inset')}>{c.summary && <Check className="size-3" strokeWidth={3} aria-hidden />}</span>}
                  <span className={cn('min-w-0 flex-1 leading-5 break-words', c.level === 1 ? 'text-[13px] font-bold text-up' : c.level === 3 ? 'text-[13px]' : c.summary ? 'text-[17px] leading-6' : 'text-[15px]', c.summary ? 'font-bold' : c.level > 1 && 'text-dim')}><span data-name>{c.title}</span></span>
                  <ChevronDown className={cn('size-4 shrink-0 text-dim transition-transform', open === c.id && 'rotate-180')} aria-hidden />
                </button>
                {open === c.id && <div className="pb-4">{c.summary && !write ? <>
                  <Text>{c.summary}</Text>
                  <div className="mt-3 flex items-center justify-between"><span className="text-xs text-dim">{c.summary_source && ORIGIN[c.summary_source]}</span><Button small onClick={() => setWrite(true)}><Pencil className="size-3.5" aria-hidden />고치기</Button></div>
                </> : <Writer key={c.id} chapter={c} onSaved={patch} onDone={c.summary ? () => setWrite(false) : undefined} />}</div>}
              </li>
            ))}</ul>
          </>
        )}
      </Card>
      <TocSheet open={sheet === 'toc'} book={book.id} raw={raw} chapters={chapters} onClose={() => setSheet(null)} onSaved={(r) => { onRaw(r); void load() }} />
      <PasteSummary open={sheet === 'paste'} book={book.id} title={book.title} outline={data} onClose={() => setSheet(null)} onSaved={async (ids) => { await load(); setTimeout(() => void land(ids), 260) }} />
      <Whole open={sheet === 'whole'} book={book.id} data={data} onClose={() => setSheet(null)} onSaved={load} />
    </div>
  )
}

// ── 장별 직접 쓰기(자동 저장) ──
interface Draft { text: string; base: string }
const readDraft = (id: string): Draft | null => { try { return JSON.parse(localStorage.getItem(DRAFT + id) ?? 'null') } catch { return null } }
const hasDraft = (id: string) => readDraft(id) !== null
const keep = (id: string, d: Draft | null) => { try { if (d) localStorage.setItem(DRAFT + id, JSON.stringify(d)); else localStorage.removeItem(DRAFT + id) } catch { /* 저장 공간이 없어도 서버 저장은 계속한다 */ } }
const NOTE = { idle: '자동으로 저장돼요', wait: '저장 중…', saved: '저장했어요', error: '저장하지 못했어요. 글은 이 기기에 남아 있어요.', clash: '다른 곳에서 이 요약이 바뀌었어요.' }

function Writer({ chapter, onSaved, onDone }: { chapter: Chapter; onSaved: (c: Chapter) => void; onDone?: () => void }) {
  const first = useRef(readDraft(chapter.id)).current
  const [text, setText] = useState(first?.text ?? signs(chapter.summary ?? '')), [note, setNote] = useState<keyof typeof NOTE>(first ? 'wait' : 'idle')
  const live = useRef({ text, saved: signs(chapter.summary ?? ''), chapter: first ? { ...chapter, updated_at: first.base } : chapter, timer: 0, busy: false, on: true }), done = useRef(onSaved)
  done.current = onSaved
  const push = useCallback(async () => {
    const s = live.current
    clearTimeout(s.timer); s.timer = 0
    if (s.busy || s.text === s.saved) { if (!s.busy) keep(s.chapter.id, null); return }
    s.busy = true
    const sent = s.text
    try {
      const c = await writeSummary(s.chapter, sent, s.chapter.summary_source ?? 'manual')
      if (!c) { if (s.on) setNote('clash'); return }
      s.chapter = c; s.saved = sent
      if (s.text === sent) keep(c.id, null); else keep(c.id, { text: s.text, base: c.updated_at })
      done.current(c); if (s.on) setNote(s.text === sent ? 'saved' : 'wait')
    } catch (e) { console.error(e); if (s.on) setNote('error'); return } finally { s.busy = false }
    if (s.text !== sent) await push()   // 저장하는 동안 더 쓴 글
  }, [])
  useEffect(() => {
    const s = live.current, hide = () => { if (document.visibilityState === 'hidden' && s.timer) void push() }
    s.on = true
    if (first) void push()
    document.addEventListener('visibilitychange', hide)
    return () => { s.on = false; document.removeEventListener('visibilitychange', hide); if (s.timer) void push() }
  }, [push, first])
  const type = (v: string) => { const s = live.current; setText(v); s.text = v; keep(s.chapter.id, { text: v, base: s.chapter.updated_at }); if (note !== 'clash') setNote('wait'); clearTimeout(s.timer); if (note !== 'clash') s.timer = window.setTimeout(push, 900) }
  const settle = async (mine: boolean) => {
    const s = live.current
    try {
      const c = await readChapter(s.chapter.id)
      if (!c) { toast('지워진 장이에요. 글을 복사해 두세요.'); return }
      s.chapter = c; s.saved = signs(c.summary ?? '')
      if (mine) { setNote('wait'); void push() } else { s.text = s.saved; setText(s.saved); keep(c.id, null); setNote('idle'); done.current(c) }
    } catch (e) { toast(say(e, '불러오지 못했어요. 다시 시도해 주세요.')) }
  }
  return (
    <div>
      <Area label="요약" rows={7} value={text} onChange={(e) => type(e.target.value)} onBlur={() => { if (live.current.timer) void push() }} />
      <div className="mt-2 flex min-h-9 flex-wrap items-center gap-2">
        <span role="status" className={cn('flex-1 text-xs', note === 'error' || note === 'clash' ? 'text-gold' : 'text-dim')}>{NOTE[note]}</span>
        {note === 'error' && <Button small onClick={() => { setNote('wait'); void push() }}>다시 저장</Button>}
        {note === 'clash' && <><Button small onClick={() => settle(false)}>바뀐 글 보기</Button><Button small onClick={() => settle(true)}>내 글로 저장</Button></>}
        {onDone && note !== 'clash' && note !== 'error' && <Button small onClick={() => { void push(); onDone() }}>완료</Button>}
      </div>
    </div>
  )
}

function Unsorted({ book, data, reload }: { book: string; data: Outline; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null)
  const run = async (id: string, work: () => Promise<void>, ok: string) => { setBusy(id); try { await work(); await reload(); toast(ok) } catch (e) { toast(say(e, '저장하지 못했어요. 다시 시도해 주세요.')) } finally { setBusy(null) } }
  return (
    <Card>
      <Title>미분류 {data.unsorted.length}개</Title>
      <ul className="divide-y">{data.unsorted.map((u) => (
        <li key={u.id} className="space-y-3 py-3 first:pt-0 last:pb-0">
          <Text>{u.content}</Text>
          <div className="flex items-center gap-2">
            <Select name="넣을 장 고르기" value="" disabled={busy !== null || !data.chapters.length} className="truncate px-3 text-left" onChange={(e) => { const c = e.target.value; if (c) void run(u.id, () => applySummaries(book, { items: [{ chapter_id: c, summary: u.content, mode: 'append' }], used: [u.id] }), '장에 넣었어요') }}>
              <option value="">넣을 장 고르기</option>{data.chapters.map((c) => <option key={c.id} value={c.id}>{c.title}{c.summary ? ' (뒤에 붙임)' : ''}</option>)}
            </Select>
            <IconButton icon={Trash2} label="미분류 글 삭제" disabled={busy !== null} onClick={async () => { if (await ask('이 글을 삭제할까요?', '되돌릴 수 없어요.')) void run(u.id, () => deleteNote(u.id), '삭제했어요') }} />
          </div>
        </li>
      ))}</ul>
    </Card>
  )
}

function Whole({ open, book, data, onClose, onSaved }: { open: boolean; book: string; data: Outline; onClose: () => void; onSaved: () => void }) {
  const [line, setLine] = useState(''), [points, setPoints] = useState(''), [err, setErr] = useState(''), { busy, save: keep } = useSaving()
  useEffect(() => { if (open) { setLine(data.oneLine ?? ''); setPoints(data.points.join('\n')); setErr('') } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => {
    setErr('')
    await keep(() => saveWhole(book, line.trim() || null, points.split('\n').map((p) => p.replace(/^\s*[-•*]\s+/, '').trim()).filter(Boolean)), () => { onSaved(); onClose() }, (e) => setErr(say(e, '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.')))
  }
  return (
    <Sheet open={open} onClose={onClose} locked={!!busy} title="책 전체 요약" footer={<><Button onClick={onClose} disabled={!!busy}>취소</Button><Button kind="primary" busy={busy} onClick={save}>저장</Button></>}>
      <div className="space-y-4"><Area label="한 줄 요약" rows={3} value={line} onChange={(e) => setLine(e.target.value)} /><Area label="핵심 3~5개 (한 줄에 하나씩)" rows={6} value={points} onChange={(e) => setPoints(e.target.value)} /><Problem>{err}</Problem></div>
    </Sheet>
  )
}
