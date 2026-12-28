import { describe, expect, it } from 'vitest'
import { requestText, splitSummary, toMarkdown, type Target } from './match'

const T: Target[] = ['1부 뿌리', '1장 땅의 시작', '2장 물의 길', '2부 줄기', '3장 하늘과 바람', '에필로그_ 다시 봄'].map((title, i) => ({ id: 'abcdef'[i], title, level: /부 /.test(title) ? 1 : 2 }))
const ids = (raw: string, t = T) => { const s = splitSummary(raw, t); return [s.matched.map((m) => `${m.id}:${m.text}`), s.leftovers] }

describe('요약 배분', () => {
  it('요청문 형식 그대로', () => {
    const s = splitSummary('## 1장 땅의 시작\n흙 이야기\n\n### 핵심\n- 하나\n\n## 2장 물의 길\n자료 없음\n\n## 3장 하늘과 바람\n바람\n\n## 책 전체 한 줄 요약\n자연은 돈다.\n\n## 책 전체 핵심\n- 가\n2. 나\n', T)
    expect(s).toEqual({ matched: [{ id: 'b', text: '흙 이야기\n\n### 핵심\n- 하나' }, { id: 'e', text: '바람' }], leftovers: [], oneLine: '자연은 돈다.', points: ['가', '나'], none: 1 })
  })
  it('표기가 조금 달라도 찾는다', () => {
    expect(ids('**제1장: 땅의 시작**\n가\n# 2. 물의 길\n나\n3장\n다\n## 에필로그 - 다시 봄\n라')).toEqual([['b:가', 'c:나', 'e:다', 'f:라'], []])
  })
  it('모르는 글은 미분류로 남긴다', () => {
    expect(ids('안녕하세요, 요약입니다.\n\n## 1장 땅의 시작\n가\n## 7장 없는 장\n나\n## 마치며\n다')).toEqual([['b:가'], ['안녕하세요, 요약입니다.', '## 7장 없는 장\n나', '## 마치며\n다']])
  })
  it('본문에 장 제목이 섞여도 나누지 않는다', () => {
    expect(ids('## 1장 땅의 시작\n이 장은 2장 물의 길로 이어진다.\n1. 땅은 넓다\n2. 물은 깊다')[0]).toEqual(['b:이 장은 2장 물의 길로 이어진다.\n1. 땅은 넓다\n2. 물은 깊다'])
  })
  it('부마다 1장이 다시 시작하면 순서대로', () => {
    const t = ['1부 가', '1장', '2장', '2부 나', '1장', '2장'].map((title, i) => ({ id: String(i), title, level: 2 }))
    expect(ids('## 1장\nㄱ\n## 2장\nㄴ\n## 2부 나\n## 1장\nㄷ\n## 2장\nㄹ', t)).toEqual([['1:ㄱ', '2:ㄴ', '4:ㄷ', '5:ㄹ'], []])
  })
  it('번호가 다른 비슷한 제목을 헷갈리지 않는다', () => {
    const t = ['1장 돈의 심리', '2장 돈의 심리학'].map((title, i) => ({ id: String(i), title, level: 2 }))
    expect(ids('## 2장 돈의 심리학\n가', t)[0]).toEqual(['1:가'])
  })
  it('같은 장이 두 번 나오면 이어 붙인다', () => expect(ids('## 1장 땅의 시작\n가\n## 2장 물의 길\n나\n## 1장 땅의 시작\n다')[0]).toEqual(['b:가\n\n다', 'c:나']))
  it('코드 칸에 담긴 답도 읽는다', () => expect(ids('```markdown\n## 1장 땅의 시작\n가\n```')).toEqual([['b:가'], []]))
  it('어떤 글도 사라지지 않는다', () => {
    const raw = '머리\n## 1장 땅의 시작\n본문1\n**소제목**\n본문2\n#### 9장 어딘가\n본문3\n그냥 줄\n# 다른 책\n본문4\n### 2장 물의 길\n본문5', s = splitSummary(raw, T)
    const all = [...s.matched.map((m) => m.text), ...s.leftovers].join('\n')
    for (const l of raw.split('\n').filter((x) => !/땅의 시작|물의 길/.test(x))) expect(all).toContain(l)
  })
  it('내려받은 Markdown 을 다시 붙여넣으면 같은 자리로 간다', () => {
    const md = toMarkdown({ title: '책', author: null, publisher: null, published_year: null, one_line_summary: '한 줄', key_points: ['가', '나'] }, T.map((t) => ({ ...t, summary: t.id === 'b' || t.id === 'f' ? '요약 ' + t.id : null })), [])
    const s = splitSummary(md, T)
    expect([s.matched, s.oneLine, s.points]).toEqual([[{ id: 'b', text: '요약 b' }, { id: 'f', text: '요약 f' }], '한 줄', ['가', '나']])
  })
  it('메모용 요청문은 메모를 장별로 담고 준 자료만 쓰게 한다', () => {
    const r = requestText({ title: '책', author: null }, T, [{ content: '흙은\n숨쉰다', chapter_id: 'b' }, { content: '떠도는 문장', chapter_id: null }])
    expect(r).toContain('[1장 땅의 시작]\n- 흙은\n  숨쉰다\n\n[장을 적지 않은 메모]\n- 떠도는 문장'); expect(r).toContain('사진에 있는 내용만')
    const none = requestText({ title: '책', author: null }, T, []); expect(none).not.toContain('제 메모와 밑줄'); expect(none).toContain('- 함께 올린 사진에')
    expect(requestText({ title: '책', author: null }, T)).not.toContain('사진')
  })
  it('장을 모르는 내용은 미분류로 간다', () => expect(ids('## 1장 땅의 시작\n가\n## 장을 모르는 내용\n나')).toEqual([['b:가'], ['## 장을 모르는 내용\n나']]))
  it('요청문에 책과 목차가 담긴다', () => { const r = requestText({ title: '책', author: '나' }, T); for (const x of ['책: 책', '저자: 나', '[1부 뿌리]', '- 3장 하늘과 바람', '## 1장 땅의 시작']) expect(r).toContain(x) })
})
