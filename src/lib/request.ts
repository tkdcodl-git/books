// Claude 등에 붙여넣을 요청문. 답의 제목(##)을 match.ts 의 splitSummary 가 그대로 읽는다
export interface Asked { title: string; author: string | null; publisher?: string | null; published_year?: number | null; genre?: string | null; isbn13?: string | null }
export interface AskRow { id?: string; title: string; level: number }
export interface AskMemo { content: string; chapter_id: string | null }

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s)
const listOf = (rows: AskRow[]) => rows.map((r) => (r.level === 1 ? `\n[${r.title}]` : `${r.level === 3 ? '  ' : ''}- ${r.title}`)).join('\n').trim()
const memoText = (rows: AskRow[], memos: AskMemo[]) => [...rows.map((r) => ({ name: r.title, list: memos.filter((m) => m.chapter_id && m.chapter_id === r.id) })), { name: '장을 적지 않은 메모', list: memos.filter((m) => !rows.some((r) => r.id && r.id === m.chapter_id)) }]
  .filter((g) => g.list.length).map((g) => `[${g.name}]\n${g.list.map((m) => `- ${m.content.trim().replace(/\n+/g, '\n  ')}`).join('\n')}`).join('\n\n')
const facts = (b: Asked) => [['제목', b.title], ['저자', b.author], ['출판', [b.publisher, b.published_year && `${b.published_year}년`].filter(Boolean).join(', ')], ['분야', b.genre], ['ISBN', b.isbn13]].filter(([, v]) => v).map(([k, v]) => `- ${k}: ${v}`).join('\n')

// 답은 복사 버튼이 있는 코드 상자에 담겨 글자 크기가 모두 같다 → 구분선과 ■ ▸ 로 큰 제목과 작은 제목을 가른다
const BAR = '━━━━━━━━━━━━━━━━'
const SHAPE = `- 제가 버튼 하나로 한 번에 복사할 수 있도록, 결과 전체를 처음부터 끝까지 마크다운 코드 블록 하나에 담아 주세요. \`\`\`\`markdown 으로 열고 \`\`\`\` 로 닫으세요. 장마다 나누지 마세요.
- 책 전체 한 줄 요약과 핵심을 맨 위에 쓰고 그 아래에 장별 요약을 쓰세요.
- 큰 제목(책 전체 항목과 장 제목)은 바로 윗줄에 구분선 ${BAR} 을 긋고 "## ■ "로 시작하세요. 장 제목은 위 "요약할 장"의 제목을 번호까지 글자 그대로 쓰세요.
- 작은 제목(장 안의 소제목)은 "### ▸ "로 시작하세요. ■, ▸, 구분선은 제목에만 쓰세요.
- 본문에는 굵게 표시(**)나 기울임(*), 밑줄 표시를 쓰지 마세요. 강조하지 말고 평범한 문장으로 쓰고, 항목은 "- 항목 이름: 설명"처럼 쓰세요.
- 인사말, 진행 설명, 출처 목록, 맺음말 없이 요약만 쓰세요. 표는 쓰지 마세요.
- 한 번에 다 쓰기 길면 분량을 줄이지 말고, 한 장이 끝나는 곳에서 코드 블록을 닫고 그 아래에 (계속) 이라고만 쓰세요. 제가 "계속"이라고 하면 다음 장부터 새 코드 블록 하나에 이어서 쓰세요.`
const TOP = `${BAR}
## ■ 책 전체 한 줄 요약
(책 전체를 꿰뚫는 주장을 한 문장으로)

${BAR}
## ■ 책 전체 핵심
- (책을 덮고도 기억해야 할 것 3~5개. 각각 한두 문장)`

const FICTION = /소설|시\/|희곡|만화|라이트노벨/
const nonfiction = `### ▸ 핵심 주장
(이 장이 말하려는 것을 2~3문장으로. 무엇에 관한 장인지가 아니라, 무엇을 주장하는지)

### ▸ 주요 내용
- (세부 항목이나 논점): (저자의 설명과 결론을 2~3문장으로. 원인과 결과, 수치, 사례를 넣어서)

### ▸ 기억할 개념
- (용어): (이 책에서 쓰는 뜻)

### ▸ 적용과 질문
- (읽은 사람이 실제로 써먹을 점이나 스스로 던져 볼 질문 1~2개)`
const fiction = `### ▸ 줄거리
(일어난 일을 순서대로 5~8문장으로. 결말도 숨기지 말고)

### ▸ 인물과 관계
- (인물): (이 부분에서의 선택과 변화)

### ▸ 의미
(주제, 상징, 인상적인 장면이 말하는 것을 2~4문장으로)`

/** 책 전체를 요약받는 요청문. 아는 것과 웹 검색으로 모든 장을 채우게 한다 */
export function requestText(book: Asked, rows: AskRow[], more: { about?: string | null; toc?: string | null; memos?: AskMemo[] } = {}): string {
  const story = FICTION.test(book.genre ?? ''), about = more.about?.trim(), toc = more.toc?.trim(), memos = memoText(rows, more.memos ?? [])
  const detail = toc && toc.split('\n').filter((l) => l.trim()).length > rows.length ? toc.replace(/\n\s*\n+/g, '\n') : ''
  return `당신은 책을 깊이 읽고 정리하는 독서 노트 전문가입니다. 아래 책을 장별로 요약해 주세요. 나중에 책을 다시 펴지 않아도 내용을 떠올릴 수 있을 만큼 구체적이어야 합니다.

# 책 정보
${facts(book)}

${about ? `# 책소개\n${cut(about, 2000)}\n\n` : ''}# 요약할 장
${listOf(rows)}

${detail ? `# 세부 목차\n${cut(detail, 6000)}\n\n` : ''}${memos ? `# 제가 읽으며 남긴 메모\n${memos}\n\n` : ''}# 내용을 채우는 방법
- 이 책에 대해 아는 내용을 쓰고, 웹 검색을 할 수 있으면 먼저 검색해서 출판사 소개, 서평, 저자의 글과 인터뷰로 확인하고 보충하세요.
- 제가 책 본문을 드리지 않았다는 이유로 거절하거나 "자료 없음", "내용 없음"이라고 쓰지 마세요. 모든 장을 빠짐없이 채워 주세요.
- 자세히 알지 못하는 장은 ${detail ? '세부 목차의 항목, ' : ''}책소개와 저자의 다른 글로 파악한 내용으로 채우세요. 확실하지 않은 수치, 인용문, 사례는 지어내지 말고 빼세요.
- "추정한 요약", "본문을 확인하지 못함" 같은 안내 문구는 쓰지 말고 요약 내용만 쓰세요.${memos ? '\n- 제 메모는 해당 장의 요약에 꼭 반영해 주세요.' : ''}

# 쓰는 방법
- "~을 다룬다", "~을 설명한다"처럼 주제만 알리는 문장은 쓰지 마세요. 저자가 무엇이라고 말했고 왜 그런지를 쓰세요.
${detail && !story ? '- 세부 목차에 있는 항목은 하나도 빼지 말고 "주요 내용"에서 하나씩 다뤄 주세요.\n' : ''}- 책의 문장을 길게 옮기지 말고 자신의 말로 정리하세요. 문장은 짧고 분명하게, 한국어로 쓰세요.
- 머리말이나 맺음말처럼 짧은 장은 ${story ? '줄거리나 의미만' : '핵심 주장만'} 써도 됩니다.

# 출력 형식
${SHAPE}

${TOP}

${BAR}
## ■ ${rows.find((r) => r.level === 2)?.title ?? rows[0]?.title ?? '장 제목'}
${story ? fiction : nonfiction}

${BAR}
## ■ (다음 장 제목, 같은 구성으로 마지막 장까지)
`
}

/** 메모와 함께 올린 책 사진만으로 요약받는 요청문. 준 자료에 없는 내용은 쓰지 않게 한다 */
export function materialText(book: Asked, rows: AskRow[], memos: AskMemo[]): string {
  const own = memoText(rows, memos), from = own ? '메모와 사진' : '사진'
  return `${own ? '제 메모와 함께 올린 책 사진' : '함께 올린 책 사진'}을 읽고, 아래 책의 내용을 장별로 정리해 주세요. 나중에 책을 다시 펴지 않아도 내용을 떠올릴 수 있을 만큼 구체적이어야 합니다.

# 책 정보
${facts(book)}

# 요약할 장
${listOf(rows)}

${own ? `# 제 메모와 밑줄 친 문장\n${own}\n\n` : ''}# 지켜 주세요
- ${from}에 있는 내용만 쓰고, 알고 있는 책 내용이라도 덧붙이지 마세요.
- 어느 장의 내용인지 보고 알맞은 장에 넣으세요. 알 수 없으면 "## ■ 장을 모르는 내용" 아래에 모으세요.
- 자료가 없는 장은 지어내지 말고 "자료 없음"이라고만 쓰세요.
- 사진의 글자가 흐려서 읽지 못한 곳은 짐작하지 말고 "(읽지 못함)"이라고 쓰세요.
- "~을 다룬다"처럼 주제만 알리지 말고, 저자의 주장과 그 까닭, 수치, 사례를 쓰세요. 밑줄 친 문장의 뜻이 요약에 꼭 드러나야 합니다.

# 출력 형식
${SHAPE}

${TOP}

${BAR}
## ■ ${rows.find((r) => r.level === 2)?.title ?? rows[0]?.title ?? '장 제목'}
### ▸ 핵심
(이 장의 자료가 말하는 것을 2~3문장으로)

### ▸ 주요 내용
- (논점): (설명과 근거를 1~3문장으로)

${BAR}
## ■ (다음 장 제목, 같은 구성으로)
`
}
