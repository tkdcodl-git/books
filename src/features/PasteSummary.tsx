// 요약 붙여넣기 — 장별로 나눈 결과를 확인하고 저장한다. 어느 장인지 모르는 글은 미분류로 남는다
import { useEffect, useMemo, useState } from 'react'
import { toast } from '@/components/feedback'
import { Sheet } from '@/components/Sheet'
import { Text } from '@/components/Text'
import { Area, Button, Chips, Problem, Select } from '@/components/ui'
import { say } from '@/data/client'
import { applySummaries, type Apply } from '@/data/outline'
import { cn } from '@/lib/cn'
import { signs, splitSummary } from '@/lib/match'
import { useSaving } from '@/lib/saving'
import type { Outline } from '@/lib/types'

/** 요청문을 복사한 책 — 돌아와 붙여넣는 글은 AI 요약으로 본다 */
const ASKED = 'books.asked'
export const asked = (book: string) => { try { localStorage.setItem(ASKED, book) } catch { /* 표시만 달라진다 */ } }
const NONE = '', SKIP = 'skip'
interface Piece { text: string; to: string }
type Mode = 'append' | 'replace'

export function PasteSummary({ open, book, title, outline, onClose, onSaved }: { open: boolean; book: string; title: string; outline: Outline; onClose: () => void; /** 요약을 넣은 장들 */ onSaved: (ids: string[]) => void }) {
  const [raw, setRaw] = useState(''), [pieces, setPieces] = useState<Piece[] | null>(null), [modes, setModes] = useState<Record<string, Mode>>({})
  const [line, setLine] = useState(''), [points, setPoints] = useState<string[]>([]), [none, setNone] = useState(0), [whole, setWhole] = useState<'use' | 'keep'>('use')
  const [err, setErr] = useState(''), { busy, save: keep } = useSaving()
  const [source, setSource] = useState<'ai' | 'paste'>('paste'), { chapters } = outline, byId = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters])
  useEffect(() => { if (open) { setRaw(''); setPieces(null); setModes({}); setErr(''); setSource(localStorage.getItem(ASKED) === book ? 'ai' : 'paste') } }, [open])

  const split = () => {
    const s = splitSummary(raw, chapters)
    if (!s.matched.length && !s.leftovers.length && !s.oneLine && !s.points.length) { setErr(s.none ? '답이 모두 "자료 없음"이에요. 요청문을 다시 복사해 물어보세요.' : '요약을 붙여넣어 주세요.'); return }
    // 이미 들어 있는 글과 책 제목 줄은 '저장하지 않기' 로 시작한다(보고 바꿀 수 있다)
    const known = [...chapters.map((c) => signs(c.summary ?? '')), ...outline.unsorted.map((u) => signs(u.content))]
    const skip = (t: string) => known.some((k) => k.includes(t)) || (t.split('\n').filter((l) => l.trim()).length <= 2 && t.split('\n')[0].replace(/^[#■]+\s*/, '').trim() === title)
    setPieces([...s.matched.map((m) => ({ text: m.text, to: signs(byId.get(m.id)!.summary ?? '').includes(m.text) ? SKIP : m.id })), ...s.leftovers.map((text) => ({ text, to: skip(text) ? SKIP : NONE }))])
    setLine(s.oneLine); setPoints(s.points); setNone(s.none); setWhole((s.oneLine && outline.oneLine) || (s.points.length && outline.points.length) ? 'keep' : 'use'); setErr('')
  }
  const save = async () => {
    const texts = new Map<string, string[]>(), left: string[] = []
    for (const p of pieces!) if (p.to === NONE) left.push(p.text); else if (p.to !== SKIP) texts.set(p.to, [...(texts.get(p.to) ?? []), p.text])
    const a: Apply = { items: [...texts].map(([id, t]) => ({ chapter_id: id, summary: t.join('\n\n'), mode: modes[id] ?? 'append', was: byId.get(id)!.summary ?? '' })), leftovers: left, source }
    if (whole === 'use') { if (line) a.one_line = line; if (points.length) a.points = points }
    setErr('')
    await keep(() => applySummaries(book, a), () => { onSaved([...texts.keys()]); onClose(); toast(left.length ? `장 ${texts.size}개에 넣고 ${left.length}개는 미분류로 남겼어요` : `장 ${texts.size}개에 넣었어요`) }, (e) => setErr(say(e, '저장하지 못했어요. 붙여넣은 글은 그대로 있으니 다시 시도해 주세요.')))
  }
  const row = (p: Piece, i: number) => {
    const c = byId.get(p.to)
    return (
      <li key={i} className="space-y-2 py-3">
        <Select name="넣을 장" value={p.to} onChange={(e) => setPieces(pieces!.map((x, j) => (j === i ? { ...x, to: e.target.value } : x)))} className={cn('truncate px-3 text-left font-semibold', p.to === NONE && 'text-gold', p.to === SKIP && 'text-dim')}>
          <option value={NONE}>미분류로 남기기</option><option value={SKIP}>저장하지 않기</option>
          {chapters.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
        </Select>
        {c?.summary && <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-gold">이미 요약이 있어요</span><Chips label={`${c.title} 기존 요약`} value={modes[c.id] ?? 'append'} options={[['append', '뒤에 붙이기'], ['replace', '바꾸기']] as const} onChange={(m) => setModes({ ...modes, [c.id]: m })} /></div>}
        <Clip text={p.text} dim={p.to === SKIP} />
      </li>
    )
  }
  const lost = pieces?.filter((p) => p.to === NONE).length ?? 0
  return (
    <Sheet open={open} onClose={onClose} locked={!!busy} title="요약 붙여넣기" footer={pieces ? <><Button onClick={() => setPieces(null)} disabled={!!busy}>뒤로</Button><Button kind="primary" busy={busy} onClick={save}>저장</Button></> : <><Button onClick={onClose}>취소</Button><Button kind="primary" disabled={!raw.trim()} onClick={split}>장별로 나누기</Button></>}>
      {!pieces ? <div className="space-y-3"><Area label="요약 전체" rows={14} value={raw} onChange={(e) => { setRaw(e.target.value); setErr('') }} placeholder={`■ ${chapters.find((c) => c.level === 2)?.title ?? '1장'}\n요약…`} /><Problem>{err}</Problem></div> : (
        <div>
          <p className="text-[13px] font-semibold"><span className="text-up">장 {new Set(pieces.map((p) => p.to).filter((t) => t !== NONE && t !== SKIP)).size}개</span>{lost > 0 && <span className="text-gold"> · 미분류 {lost}개</span>}{none > 0 && <span className="text-dim"> · 자료 없음 {none}개</span>}</p>
          <div className="mt-3 flex items-center gap-2"><span className="text-xs text-dim">작성 방식</span><Chips label="작성 방식" value={source} options={[['ai', 'AI 요약'], ['paste', '그 밖의 글']] as const} onChange={setSource} /></div>
          <Problem>{err}</Problem>
          <ul className="divide-y">{pieces.map((p, i) => [p, i] as const).sort((a, b) => Number(b[0].to === NONE) - Number(a[0].to === NONE) || a[1] - b[1]).map(([p, i]) => row(p, i))}</ul>
          {(line || points.length > 0) && (
            <div className="space-y-2 border-t py-3">
              <p className="text-[15px] font-semibold">책 전체 요약</p>
              {(outline.oneLine || outline.points.length > 0) && <Chips label="책 전체 요약" value={whole} options={[['keep', '기존 것 유지'], ['use', '바꾸기']] as const} onChange={setWhole} />}
              <div className={cn(whole === 'keep' && 'opacity-50')}><Text>{[line, ...points.map((p) => `- ${p}`)].filter(Boolean).join('\n')}</Text></div>
            </div>
          )}
        </div>
      )}
    </Sheet>
  )
}

function Clip({ text, dim }: { text: string; dim?: boolean }) {
  const [open, setOpen] = useState(false)
  return <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn('block w-full text-left text-[13px] leading-5 whitespace-pre-line text-dim', !open && 'line-clamp-3', dim && 'line-through opacity-50')}>{text}</button>
}
