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
/** 제목처럼 생긴 줄. depth = # 개수(굵은 줄·보통 줄은 0) */
function headOf(line: string): Head | null {
  const s = line.trim(), m = /^(#{1,6})\s*(.+?)\s*#*$/.exec(s)
  if (m) return { text: bare(m[2]), depth: m[1].length, strong: true }
  if (!s || s.length > 120) return null
  const bold = /^(?:[-*•]\s+)?(\*\*|__)(.+)\1\s*:?$/.exec(s)
  if (bold) return { text: bare(bold[2]), depth: 0, strong: true }
  return { text: bare(s), depth: 0, strong: false }
}
const bare = (s: string) => s.replace(/\*\*|__|`/g, '').replace(/^[[<【「『]+|[\]>】」』]+$/g, '').replace(/\s*:$/, '').trim()
const tidy = (lines: string[]) => lines.join('\n').replace(/^(\s*([-*_])(\s*\2){2,}\s*\n)+/, '').replace(/(\n\s*([-*_])(\s*\2){2,}\s*)+$/, '').replace(/\n{3,}/g, '\n\n').trim()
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
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; if (/^\s*```\s*(markdown|md)?\s*$/.test(line)) continue }   // 답 전체를 코드 칸에 넣어 준 경우도 읽는다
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
    const text = tidy(p.lines)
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

/** Claude 등에 붙여넣을 요청문. 답의 제목을 위 splitSummary 가 그대로 읽는다 */
export function requestText(book: { title: string; author: string | null }, rows: { id?: string; title: string; level: number }[], memos?: { content: string; chapter_id: string | null }[]): string {
  const list = rows.map((r) => (r.level === 1 ? `\n[${r.title}]` : `${r.level === 3 ? '  ' : ''}- ${r.title}`)).join('\n').trim()
  // memos 가 있으면(빈 목록 포함) 메모와 함께 올린 사진만으로 요약하게 한다
  const own = memos && [...rows.map((r) => ({ name: r.title, list: memos.filter((m) => m.chapter_id && m.chapter_id === r.id) })), { name: '장을 적지 않은 메모', list: memos.filter((m) => !rows.some((r) => r.id && r.id === m.chapter_id)) }]
    .filter((g) => g.list.length).map((g) => `[${g.name}]\n${g.list.map((m) => `- ${m.content.trim().replace(/\n+/g, '\n  ')}`).join('\n')}`).join('\n\n')
  return `${memos ? '제 메모와 함께 올린 사진을 바탕으로 아래' : '아래'} 책을 장별로 요약해 주세요.

책: ${book.title}${book.author ? `\n저자: ${book.author}` : ''}

목차:
${list}

${memos ? `${own ? `제 메모와 밑줄 친 문장:
${own}

` : ''}` : ''}지켜 주세요:
${memos ? `- ${own ? '위 메모와 ' : ''}함께 올린 사진에 있는 내용만 요약해 주세요. 알고 있는 책 내용이라도 덧붙이지 마세요.
- 메모나 사진이 어느 장의 것인지 보고 알맞은 장에 넣어 주세요. 알 수 없으면 "## 장을 모르는 내용" 아래에 모아 주세요.
- 자료가 없는 장은 지어내지 말고 "자료 없음"이라고만 적어 주세요.` : '- 제가 드린 자료나 확실히 아는 내용만 요약하고, 모르는 장은 지어내지 말고 "자료 없음"이라고만 적어 주세요.'}
- 장마다 핵심 주장과 근거를 3~6문장이나 글머리표로 정리해 주세요.
- 장 제목은 "## "로 시작하고 위 목차의 제목을 글자 그대로 써 주세요. 장 안의 소제목은 "### "를 쓰세요.
- 인사말이나 덧붙이는 말 없이 아래 형식으로만 답해 주세요.

출력 형식:
## ${rows.find((r) => r.level === 2)?.title ?? '장 제목'}
(요약)

## (다음 장 제목)
(요약)

## 책 전체 한 줄 요약
(한 문장)

## 책 전체 핵심
- (핵심 3~5개)
`
}

export interface MdBook { title: string; author: string | null; publisher: string | null; published_year: number | null; one_line_summary: string | null; key_points: string[] }
export function toMarkdown(b: MdBook, rows: { title: string; level: number; summary: string | null }[], unsorted: string[]): string {
  const out = [`# ${b.title}`, [b.author, b.publisher, b.published_year].filter(Boolean).join(' · ')]
  if (b.one_line_summary) out.push('## 책 전체 한 줄 요약', b.one_line_summary)
  if (b.key_points.length) out.push('## 책 전체 핵심', b.key_points.map((p) => `- ${p}`).join('\n'))
  rows.forEach((r, i) => {
    if (r.level === 1) {   // 부 제목은 그 안에 요약이 있을 때만
      const next = rows.findIndex((x, j) => j > i && x.level === 1), inside = rows.slice(i, next < 0 ? undefined : next)
      if (inside.some((x) => x.summary?.trim())) out.push(`# ${r.title}`)
      if (r.summary?.trim()) out.push(r.summary.trim())
    } else if (r.summary?.trim()) out.push(`${r.level === 3 ? '###' : '##'} ${r.title}`, r.summary.trim())
  })
  if (unsorted.length) out.push('## 미분류', unsorted.join('\n\n---\n\n'))
  return out.filter(Boolean).join('\n\n') + '\n'
}
