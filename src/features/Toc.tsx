// 목차 → 장 목록 미리보기와 고치기(이름·단계·순서·합치기·빼기)
import { ArrowDown, ArrowUp, Check, Merge, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ask } from '@/components/feedback'
import { Sheet } from '@/components/Sheet'
import { Area, Button, Chips, Empty, IconButton, Input, Problem, ScanHint } from '@/components/ui'
import { say } from '@/data/client'
import { saveChapters, saveToc, type SaveRow } from '@/data/outline'
import { cn } from '@/lib/cn'
import { LEVEL, parseToc, type Level } from '@/lib/toc'
import { useSaving } from '@/lib/saving'
import type { Chapter } from '@/lib/types'

export interface Row { key: number; id?: string; title: string; level: Level; on: boolean; merged: string[]; /** 요약이 들어 있는 장 */ full: boolean }
let next = 0
const fromChapter = (c: Chapter): Row => ({ key: next++, id: c.id, title: c.title, level: c.level as Level, on: true, merged: [], full: !!c.summary })
/** 원문을 나누되, 제목이 같은 기존 장은 이어받아 요약을 지킨다 */
export function rowsOf(raw: string, old: Chapter[] = []): Row[] {
  const left = [...old]
  return parseToc(raw).map((r) => {
    const at = left.findIndex((c) => c.title === r.title), c = at < 0 ? null : left.splice(at, 1)[0]
    return { key: next++, ...r, on: r.on || !!c, id: c?.id, merged: [], full: !!c?.summary }
  })
}
export const toSave = (rows: Row[]): SaveRow[] => rows.filter((r) => r.on && r.title.trim()).map(({ id, title, level, merged }) => ({ id, title: title.trim(), level, merged }))
export const countText = (rows: Row[]) => { const n = (l: Level) => rows.filter((r) => r.on && r.level === l).length; return ([1, 2, 3] as const).filter(n).map((l) => `${LEVEL[l]} ${n(l)}개`).join(' · ') || '고른 장이 없어요' }

export function TocEditor({ rows, onChange }: { rows: Row[]; onChange: (r: Row[]) => void }) {
  const [at, setAt] = useState<number | null>(null), [all, setAll] = useState(false)
  const shown = rows.filter((r) => r.on || all || r.key === at), off = rows.filter((r) => !r.on).length
  const patch = (key: number, p: Partial<Row>) => onChange(rows.map((r) => (r.key === key ? { ...r, ...p } : r)))
  const move = (r: Row, step: 1 | -1) => {
    const other = shown[shown.indexOf(r) + step], list = rows.filter((x) => x !== r)
    list.splice(list.indexOf(other) + (step === 1 ? 1 : 0), 0, r); onChange(list)
  }
  const merge = (r: Row) => {
    const up = shown[shown.indexOf(r) - 1]
    onChange(rows.filter((x) => x !== r).map((x) => (x === up ? { ...x, on: true, title: `${x.title} · ${r.title}`, merged: [...x.merged, ...(r.id ? [r.id] : []), ...r.merged], full: x.full || r.full } : x))); setAt(up.key)
  }
  const add = () => { const r: Row = { key: next++, title: '', level: 2, on: true, merged: [], full: false }; onChange([...rows, r]); setAt(r.key) }
  return (
    <div>
      <ul className="divide-y">
        {shown.map((r, i) => (
          <li key={r.key} className={cn(r.key === at && '-mx-2 rounded-field bg-white/[.04] px-2')}>
            <div className="flex items-center gap-2">
              <button type="button" role="checkbox" aria-checked={r.on} aria-label={`${r.title || '새 장'} 넣기`} onClick={() => patch(r.key, { on: !r.on })} className="-ml-2 grid size-11 shrink-0 place-items-center">
                <span className={cn('grid size-5 place-items-center rounded-md', r.on ? 'bg-up text-bg' : 'ring-1 ring-white/25 ring-inset')}>{r.on && <Check className="size-3.5" strokeWidth={3} aria-hidden />}</span>
              </button>
              <button type="button" aria-expanded={r.key === at} onClick={() => setAt(r.key === at ? null : r.key)} className={cn('flex min-h-11 min-w-0 flex-1 items-center gap-2 py-2 text-left', !r.on && 'opacity-50', r.level === 3 && 'pl-4')}>
                <span className={cn('min-w-0 flex-1 text-[15px] leading-5 break-words', r.level === 1 && 'font-bold', r.level === 3 && 'text-[13px] text-dim')}>{r.title || '제목을 적어 주세요'}</span>
                <span className="shrink-0 text-xs font-semibold text-dim">{LEVEL[r.level]}</span>
              </button>
            </div>
            {r.key === at && (
              <div className="space-y-3 pb-3">
                <Input aria-label="장 제목" value={r.title} onChange={(e) => patch(r.key, { title: e.target.value })} />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Chips label="단계" value={String(r.level)} options={[['1', '부'], ['2', '장'], ['3', '절']] as const} onChange={(v) => patch(r.key, { level: Number(v) as Level })} />
                  <div className="flex gap-1">
                    <IconButton icon={ArrowUp} label="위로" disabled={i === 0} onClick={() => move(r, -1)} className="disabled:opacity-30" />
                    <IconButton icon={ArrowDown} label="아래로" disabled={i === shown.length - 1} onClick={() => move(r, 1)} className="disabled:opacity-30" />
                    <IconButton icon={Merge} label="앞 장과 합치기" disabled={i === 0} onClick={() => merge(r)} className="disabled:opacity-30" />
                    <IconButton icon={Trash2} label="목록에서 삭제" onClick={() => { onChange(rows.filter((x) => x !== r)); setAt(null) }} />
                  </div>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button small onClick={add}><Plus className="size-4" aria-hidden />장 추가</Button>
        {off > 0 && <Button small aria-pressed={all} onClick={() => setAll(!all)}>{all ? '빼 둔 줄 숨기기' : `빼 둔 ${off}줄 보기`}</Button>}
      </div>
    </div>
  )
}

/** 이미 등록한 책의 장 목록 만들기·고치기 */
export function TocSheet({ open, book, raw, chapters, onClose, onSaved }: { open: boolean; book: string; raw: string | null; chapters: Chapter[]; onClose: () => void; onSaved: (raw: string) => void }) {
  const [rows, setRows] = useState<Row[]>([]), [text, setText] = useState(''), [source, setSource] = useState(false), [err, setErr] = useState(''), { busy, save: keep } = useSaving()
  useEffect(() => { if (open) { setText(raw ?? ''); setRows(chapters.length ? chapters.map(fromChapter) : rowsOf(raw ?? '')); setSource(!chapters.length && !raw?.trim()); setErr('') } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const split = () => { const r = rowsOf(text, chapters); if (!r.length) { setErr('나눌 목차가 없어요. 목차를 붙여넣어 주세요.'); return } setErr(''); setRows(r); setSource(false) }
  const save = async () => {
    const out = toSave(rows), kept = new Set(out.flatMap((r) => [r.id, ...(r.merged ?? [])]))
    if (!out.length) { setErr('장을 하나 이상 골라 주세요.'); return }
    const lost = chapters.filter((c) => c.summary && !kept.has(c.id)).length
    if (lost && !(await ask(`요약이 있는 장 ${lost}개가 빠졌어요`, '그 요약은 지우지 않고 미분류로 옮겨요.', '저장'))) return
    setErr('')
    await keep(async () => { await saveChapters(book, out); if (text !== (raw ?? '')) await saveToc(book, text) }, () => { onSaved(text); onClose() }, (e) => setErr(say(e, '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.')))
  }
  return (
    <Sheet open={open} onClose={onClose} locked={!!busy} title={chapters.length ? '장 목록 편집' : '장 목록 만들기'} footer={source ? <><Button onClick={() => (rows.length ? setSource(false) : onClose())}>취소</Button><Button kind="primary" disabled={!text.trim()} onClick={split}>나누기</Button></> : <><Button onClick={onClose} disabled={!!busy}>취소</Button><Button kind="primary" busy={busy} onClick={save}>저장</Button></>}>
      {source ? (
        <div className="space-y-3"><Area label="목차 원문" rows={14} placeholder={'1부 …\n1장 …\n2장 …'} value={text} onChange={(e) => { setText(e.target.value); setErr('') }} /><ScanHint /><Problem>{err}</Problem></div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2"><p className="text-[13px] font-semibold text-up">{countText(rows)}</p><Button small onClick={() => setSource(true)}>목차 원문</Button></div>
          <Problem>{err}</Problem>
          {rows.length ? <TocEditor rows={rows} onChange={(r) => { setRows(r); setErr('') }} /> : <Empty title="장이 없어요" />}
        </div>
      )}
    </Sheet>
  )
}
