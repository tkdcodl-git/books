// 붙여넣은 요약을 장별로 나눈다. 어느 장인지 모르는 글은 버리지 않고 leftovers 로 돌려준다
export interface Target { id: string; title: string; level: number }
export interface Matched { id: string; text: string }
export interface Split { matched: Matched[]; leftovers: string[]; oneLine: string; points: string[]; /** '자료 없음' 으로 비어 있던 장 수 */ none: number }

const MARK = /^(제\s*)?(\d+)\s*(부|장|강|화|편|막|과|절)(?=[\s.:|_·,\-–—)]|$)\s*|^(part|chapter|chap|ch|story|lesson|lecture|unit|step|day|챕터|스토리|레슨|파트)\s*[.\-]?\s*(\d+)(?=\D|$)\s*|^(\d{1,3}(?:\.\d+)*)\s*[.)_|:]\s*(?=\S)|^(0\d)\s+/i
interface Key { kind: '' | 'part' | 'chap'; num: string; text: string }
const squash = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
export function keyOf(title: string): Key {
  const s = title.trim(), m = MARK.exec(s)
  if (!m) return { kind: '', num: '', text: squash(s) }
  const word = (m[3] ?? m[4] ?? '').toLowerCase(), num = (m[2] ?? m[5] ?? m[6] ?? m[7]).replace(/^0+(?=\d)/, '')
  return { kind: word === '부' || word === 'part' || word === '파트' ? 'part' : word ? 'chap' : '', num, text: squash(s.slice(m[0].length)) }
}
const grams = (s: string) => { const g = new Map<string, number>(); for (let i = 0; i < s.length - 1; i++) { const k = s.slice(i, i + 2); g.set(k, (g.get(k) ?? 0) + 1) } return g }
function alike(a: string, b: string): number {
  if (!a || !b) return 0
  if (a === b) return 1
  if (a.length < 2 || b.length < 2) return 0
  const [s, l] = a.length < b.length ? [a, b] : [b, a]
  if (s.length >= 4 && l.startsWith(s)) return 0.9
  const x = grams(a), y = grams(b)
  let same = 0
  for (const [k, n] of x) same += Math.min(n, y.get(k) ?? 0)
  return (2 * same) / (a.length + b.length - 2)
}
/** 0 ~ 1. 번호와 제목이 함께 맞을수록 높다 */
function score(h: Key, t: Key): number {
  if ((h.kind === 'part') !== (t.kind === 'part') && h.kind && t.kind) return 0
  const text = alike(h.text, t.text), num = !!h.num && h.num === t.num
  if (!h.text) return num && (h.kind === t.kind || !t.kind) ? 0.7 : 0      // '3장' 만 적힌 제목
  if (!t.text) return num && h.kind === t.kind ? 0.7 : 0
  if (h.num && t.num && !num) return text === 1 ? 0.75 : 0        // 번호가 다르면 제목이 똑같아야
  return num ? (text >= 0.35 ? 0.6 + text * 0.4 : 0) : text >= 0.7 ? text * 0.95 : 0
}

interface Head { text: string; depth: number; strong: boolean }
/** 제목처럼 생긴 줄. depth = # 개수, ■ 는 2, ▸ 는 3(굵은 줄·보통 줄은 0) */
function headOf(line: string): Head | null {
  const s = line.trim(), m = /^(#{1,6})\s*(.+?)\s*#*$/.exec(s)
  if (m) return { text: bare(m[2]), depth: m[1].length, strong: true }
  if (!s || s.length > 120) return null
  const sign = /^([■▸])\s*(.+)$/.exec(s)
  if (sign) return { text: bare(sign[2]), depth: sign[1] === '■' ? 2 : 3, strong: true }
  const bold = /^(?:[-*•]\s+)?(\*\*|__)(.+)\1\s*:?$/.exec(s)
  if (bold) return { text: bare(bold[2]), depth: 0, strong: true }
  return { text: bare(s), depth: 0, strong: false }
}
const bare = (s: string) => s.replace(/\*\*|__|`/g, '').replace(/^\s*[■◆▶▸]\s*/, '').replace(/^[[<【「『]+|[\]>】」』]+$/g, '').replace(/\s*:$/, '').trim()
const tidy = (lines: string[]) => lines.join('\n').replace(/^(\s*([-*_])(\s*\2){2,}\s*\n)+/, '').replace(/(\n\s*([-*_])(\s*\2){2,}\s*)+$/, '').replace(/\n{3,}/g, '\n\n').trim()
/** 제목의 # 을 ■ ▸ 로 바꾼다. 코드 칸 안은 그대로 둔다 */
export function signs(s: string): string {
  let code = false
  return s.split('\n').map((l) => {
    if (/^\s*(```|~~~)/.test(l)) { code = !code; return l }
    const m = code ? null : /^\s*(#{1,6})\s*(?:([■▸])\s*|(?<=\s))(\S.*)$/.exec(l)
    return m ? `${m[2] ?? (m[1].length > 2 ? '▸' : '■')} ${m[3]}` : l
  }).join('\n')
}
/** 저장할 글에서 굵게 표시(**)와 # 을 걷어낸다. 한 줄 전체가 굵으면 소제목으로 바꾼다 */
const plain = (s: string) => signs(s.replace(/^\s*\*\*([^*\n]+)\*\*\s*:?\s*$/gm, '▸ $1').replace(/\*\*([^*\n]+)\*\*/g, '$1'))
const NOTHING = /^[([*_-]*\s*(자료|내용)\s*없음[\])*_.]*$/
const BOOK_LINE = /^책\s*전체\s*(한\s*줄|한줄)\s*요약$/, BOOK_POINTS = /^책\s*전체\s*핵심/

export function splitSummary(raw: string, targets: Target[]): Split {
  const keys = targets.map((t) => keyOf(t.title))
  type Where = { to: number } | 'line' | 'points' | null
  const parts: { where: Where; lines: string[] }[] = [{ where: null, lines: [] }]
  let last = -1, depth = 0, fence = false
  const find = (h: Head): number => {
    const k = keyOf(h.text)
    let best = -1, top = 0
    keys.forEach((t, i) => {
      let s = score(k, t)
      if (!h.strong && !(k.text === t.text && k.text.length >= 2 && (!k.num || !t.num || k.num === t.num)) && !(s === 0.7 && k.kind === 'chap')) s = 0   // 표시 없는 줄은 제목이 똑같을 때만
      // 점수가 같으면(부마다 1장이 있는 책) 방금 지난 장 다음 것
      if (s > top || (s === top && s > 0 && best <= last && i > last)) { best = i; top = s }
    })
    return top >= 0.6 ? best : -1
  }
  for (const line of raw.replace(/\r\n?/g, '\n').split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; if (/^\s*`{3,}\s*(markdown|md|text|txt)?\s*$/.test(line)) continue }   // 답 전체를 코드 칸에 넣어 준 경우도 읽는다
    if (/^\s*[(\[]?계속[)\]]?\s*$/.test(line)) continue   // 요청문이 시킨 '다음 답으로 이어짐' 표시
    if (/^\s*[━─═]{3,}\s*$/.test(line)) continue   // 요청문이 시킨 구분선
    const h = headOf(line)
    if (h) {
      const open = (where: Where, keep = false) => { parts.push({ where, lines: keep ? [line] : [] }); depth = h.depth || depth }
      if (h.strong && BOOK_LINE.test(h.text)) { open('line'); continue }
      if (h.strong && BOOK_POINTS.test(h.text)) { open('points'); continue }
      const at = find(h)
      if (at >= 0) { open({ to: at }); last = at; continue }
      // 앞 장보다 깊은 제목은 그 장의 소제목. 같거나 높은 제목, 'N장' 표시가 있는데 못 찾은 제목은 새 묶음(미분류)
      const k = keyOf(h.text)
      if (h.strong && ((h.depth > 0 && depth > 0 && h.depth <= depth) || (k.kind && k.num))) { open(null, true); continue }
    }
    parts.at(-1)!.lines.push(line)
  }
  const byId = new Map<number, string[]>(), out: Split = { matched: [], leftovers: [], oneLine: '', points: [], none: 0 }
  for (const p of parts) {
    const text = plain(tidy(p.lines))
    if (!text) continue
    if (p.where === null) out.leftovers.push(text)
    else if (NOTHING.test(text)) out.none++
    else if (p.where === 'line') out.oneLine = [out.oneLine, text].filter(Boolean).join(' ').replace(/\s*\n+\s*/g, ' ')
    else if (p.where === 'points') out.points.push(...text.split('\n').map((l) => l.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean))
    else byId.set(p.where.to, [...(byId.get(p.where.to) ?? []), text])
  }
  out.matched = [...byId].sort((a, b) => a[0] - b[0]).map(([i, t]) => ({ id: targets[i].id, text: t.join('\n\n') }))
  return out
}

export interface MdBook { title: string; author: string | null; publisher: string | null; published_year: number | null; one_line_summary: string | null; key_points: string[] }
type Line = { title: string; level: number; summary: string | null }
function build(b: MdBook, rows: Line[], unsorted: string[], head: (title: string, depth: number) => string, body: (s: string) => string): string {
  const out = [head(b.title, 1), [b.author, b.publisher, b.published_year].filter(Boolean).join(' · ')]
  if (b.one_line_summary) out.push(head('책 전체 한 줄 요약', 2), b.one_line_summary)
  if (b.key_points.length) out.push(head('책 전체 핵심', 2), b.key_points.map((p) => `- ${p}`).join('\n'))
  rows.forEach((r, i) => {
    if (r.level === 1) {   // 부 제목은 그 안에 요약이 있을 때만
      const next = rows.findIndex((x, j) => j > i && x.level === 1), inside = rows.slice(i, next < 0 ? undefined : next)
      if (inside.some((x) => x.summary?.trim())) out.push(head(r.title, 1))
      if (r.summary?.trim()) out.push(body(r.summary.trim()))
    } else if (r.summary?.trim()) out.push(head(r.title, r.level === 3 ? 3 : 2), body(r.summary.trim()))
  })
  if (unsorted.length) out.push(head('미분류', 2), unsorted.map(body).join('\n\n---\n\n'))
  return out.filter(Boolean).join('\n\n') + '\n'
}
/** .md 파일. 다른 앱이 제목을 알아보도록 여기서만 # 을 쓴다 */
export const toMarkdown = (b: MdBook, rows: Line[], unsorted: string[]) => build(b, rows, unsorted, (t, n) => `${'#'.repeat(n)} ${t}`, (s) => signs(s).replace(/^■ /gm, '## ').replace(/^▸ /gm, '### '))
/** 메모 앱 등에 바로 붙여넣을 글 */
export const toPlain = (b: MdBook, rows: Line[], unsorted: string[]) => build(b, rows, unsorted, (t) => `■ ${t}`, signs)
