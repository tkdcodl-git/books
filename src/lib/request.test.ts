import { describe, expect, it } from 'vitest'
import { splitSummary } from './match'
import { requestText } from './request'

const book = { title: '시험 경제책', author: '저자', publisher: '출판사', published_year: 2023, genre: '경제 경영', isbn13: '9780000000000' }
const rows = ['프롤로그', '1장 오래된 시각', '2장 관점을 바꾸면'].map((title, i) => ({ id: 'abc'[i], title, level: 2 }))
const toc = '프롤로그\n\n1장 오래된 시각\n\n01 반도체 경쟁\n02 배터리 전쟁\n\n2장 관점을 바꾸면\n\n01 미국이 바뀐 이유'

describe('요청문', () => {
  it('책 정보, 책소개, 세부 목차를 모두 담는다', () => {
    const r = requestText(book, rows, { about: '소개 글', toc })
    for (const x of ['- 제목: 시험 경제책', '- 저자: 저자', '- 출판: 출판사, 2023년', '- ISBN: 9780000000000', '소개 글', '02 배터리 전쟁', '하나도 빼지 말고', '웹 검색']) expect(r).toContain(x)
  })
  it('자료를 안 줬다고 비우지 못하게 한다', () => { const r = requestText(book, rows); expect(r).toContain('쓰지 마세요. 모든 장을 빠짐없이'); expect(r).not.toContain('※'); expect(r).toContain('지어내지 말고 빼세요'); expect(r).not.toContain('세부 목차 ]'); expect(r).not.toContain('책소개 ]'); expect(r).not.toMatch(/undefined|null/) })
  it('소설은 줄거리와 인물로 묻는다', () => { const r = requestText({ ...book, genre: '소설/시/희곡' }, rows, { toc }); expect(r).toContain('▸ 줄거리'); expect(r).not.toContain('핵심 주장') })
  it('한 줄 요약과 핵심이 맨 위이고, 결과를 복사 상자 하나에 담게 한다', () => {
    for (const r of [requestText(book, rows)]) { expect(r.indexOf('■ 책 전체 한 줄 요약')).toBeLessThan(r.indexOf('■ 책 전체 핵심')); expect(r.indexOf('■ 책 전체 핵심')).toBeLessThan(r.indexOf('\n■ 프롤로그')); expect(r).toContain('````text 로 열고 ```` 로 닫으세요') }
  })
  it('두 번에 나눠 온 상자도 표시까지 붙여넣으면 걷어낸다', () => {
    const s = splitSummary('````markdown\n## 책 전체 한 줄 요약\n한 줄\n\n## 책 전체 핵심\n- 하나\n- 둘\n\n## 프롤로그\n### 핵심 주장\n시작\n````\n(계속)\n\n````markdown\n## 1장 오래된 시각\n### 주요 내용\n- 가: 나\n\n## 2장 관점을 바꾸면\n끝\n````', rows)
    expect(s).toEqual({ matched: [{ id: 'a', text: '▸ 핵심 주장\n시작' }, { id: 'b', text: '▸ 주요 내용\n- 가: 나' }, { id: 'c', text: '끝' }], leftovers: [], oneLine: '한 줄', points: ['하나', '둘'], none: 0 })
  })
  it('형식 예시에 굵게 표시가 없다', () => { for (const r of [requestText(book, rows), requestText({ ...book, genre: '소설/시/희곡' }, rows)]) { expect(r.split('**').length).toBe(2); expect(r).toContain('━\n■ 프롤로그\n▸ ') } })
  it('시킨 형식대로 온 답은 장마다 통째로 들어간다', () => {
    const body = '### 핵심 주장\n주장이다.\n\n### 주요 내용\n- 01 반도체 경쟁: 설명\n- 02 배터리 전쟁: 설명\n\n### 01 미국이 바뀐 이유\n본문\n\n### 적용과 질문\n- 질문', want = body.replaceAll('###', '▸'), s = splitSummary(`## 프롤로그\n### 핵심 주장\n시작\n\n## 1장 오래된 시각\n${body}\n\n(계속)\n\n## 2장 관점을 바꾸면\n${body}\n\n## 책 전체 한 줄 요약\n한 줄\n\n## 책 전체 핵심\n- 하나\n- 둘`, rows)
    expect(s).toEqual({ matched: [{ id: 'a', text: '▸ 핵심 주장\n시작' }, { id: 'b', text: want }, { id: 'c', text: want }], leftovers: [], oneLine: '한 줄', points: ['하나', '둘'], none: 0 })
  })
  it('답에 # 을 쓰지 않게 하고 요청문에도 없다', () => { for (const r of [requestText(book, rows, { about: '소개', toc }), requestText({ ...book, genre: '소설' }, rows)]) expect(r.replace('앞에 #을', '')).not.toContain('#') })
  it('# 없이 기호만 쓴 답도 장마다 통째로 들어간다', () => {
    const s = splitSummary('```text\n━━━━\n■ 책 전체 한 줄 요약\n한 줄\n\n━━━━\n■ 책 전체 핵심\n- 하나\n\n━━━━\n■ 프롤로그\n▸ 핵심 주장\n시작\n```\n(계속)\n```text\n━━━━\n■ 1장 오래된 시각\n▸ 주요 내용\n- 가: 나\n\n▸ 적용과 질문\n- 다\n\n━━━━\n■ 9장 없는 장\n▸ 핵심 주장\n라\n```', rows)
    expect(s).toEqual({ matched: [{ id: 'a', text: '▸ 핵심 주장\n시작' }, { id: 'b', text: '▸ 주요 내용\n- 가: 나\n\n▸ 적용과 질문\n- 다' }], leftovers: ['■ 9장 없는 장\n▸ 핵심 주장\n라'], oneLine: '한 줄', points: ['하나'], none: 0 })
  })
})
