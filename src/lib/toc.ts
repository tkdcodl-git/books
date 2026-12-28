// 목차 원문 → 부·장·절 목록. 규칙으로만 나눈다(AI 없음)
/** 1 = 부 · 2 = 장(요약 단위) · 3 = 절 */
export type Level = 1 | 2 | 3
export const LEVEL: Record<Level, string> = { 1: '부', 2: '장', 3: '절' }
/** on = 저장할 줄. 절과 참고문헌·찾아보기 등은 처음엔 뺀다 */
export interface TocRow { title: string; level: Level; on: boolean }

const END = '(?=[\\s.:|_·,\\-–—)\\]]|$)'
const PART = new RegExp(`^[<\\[(]?(제\\s*)?(\\d+|[일이삼사오육칠팔구십]+|[IVXⅠ-Ⅻ]+)\\s*부${END}|^(part|파트)\\s*[.\\-]?\\s*(\\d+|[ivxⅠ-Ⅻ]+|one|two|three|four|five|six|seven|eight|nine|ten)${END}`, 'i')
const CHAP = new RegExp(`^[<\\[(]?(제\\s*)?\\d+\\s*(장|강|화|편|막|과)${END}|^제\\s*[일이삼사오육칠팔구십]+\\s*장${END}|^(chapter|chap|ch|story|lesson|lecture|unit|step|day|챕터|스토리|레슨)\\s*[.\\-]?\\s*(\\d+|[ivx]+)${END}`, 'i')
const SECT = new RegExp(`^\\d+\\s*[.\\-]\\s*\\d+|^(제\\s*)?\\d+\\s*절${END}|^§`)
const ROMAN = /^([IVX]{1,5}|[Ⅰ-Ⅻ])\s*[.)]?\s+\S|^[Ⅰ-Ⅻ]/
const NUM = /^\d{1,3}\s*[.)_|:]\s*\S|^0\d\s+\S/
/** '첫 번째 밤 …' — 다른 번호가 전혀 없는 책에서만 장으로 본다 */
const ORDINAL = /^(첫|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*(번째|째)\s+\S/
const BULLET = /^[-–—•·∙▪◦*+▶▷■□○●]\s*/
/** 앞뒤에 붙는 글 — 장과 같은 단계 */
const EDGE = /^(\d{4}년\s*)?(한국어판\s*|개정판\s*|특별\s*)?(서문|서장|서론|머리말|머릿말|들어가|시작하|여는|프롤로그|prologue|introduction|preface|epilogue|에필로그|후기|나가|나오|맺음|맺는|닫는|마치|마무리|결론|종장|끝맺|옮긴이|역자|지은이|저자|작가의\s*말|새로\s*쓴\s*작가|해설|해제|추천|감사|부록|appendix|참고\s*문헌|찾아보기|색인|미주|주석|주$|일러두기|출간\s)|(서문|머리말|후기|작가의 말|옮긴이의 말|추천사)$/i
const NOISE = /^(참고\s*문헌|찾아보기|색인|index$|미주|주석|주$|후주|각주|역자\s*주$|판권|일러두기|추천사|추천의|이 책에 쏟아진|감사의|감사\s*인사|베타\s*리더|표지에 대하여|(그림|도판|사진|이미지|인용)\s*(출처|목록|저작권)|출처|연대표|역사\s*연대표|수록\s*작품|발표\s*지면|지은이 소개|저자 소개|옮긴이 소개)/

/** 줄 끝 쪽 번호('… 23', 'xv') — 줄 대부분에 있을 때만 뗀다('1984' 같은 제목을 지키려고) */
const PAGE = /[\s.·…_\-/|]+(?:p\.?\s*)?(\d{1,4}|[ivxlc]{1,7})\s*$/
function dropPages(lines: string[]): string[] {
  const n = lines.filter((l) => PAGE.test(l)).length
  return n >= 3 && n >= lines.length * 0.6 ? lines.map((l) => { const s = l.replace(PAGE, '').trim(); return /[\p{L}]/u.test(s) ? s : l }) : lines
}
/** 줄바꿈 없이 한 줄로 온 목차는 표식 앞에서 끊는다 */
function breakLines(raw: string): string[] {
  let lines = raw.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
  if (lines.length <= 2 && raw.length > 60) {
    lines = lines.flatMap((l) => l.replace(/\s+(?=(제\s*)?\d+\s*[부장]\s|(part|chapter|story)\s*\d+|\d{1,2}\.\s+\S)/gi, '\n').split('\n')).flatMap((l) => (l.includes(' / ') ? l.split(' / ') : [l])).map((l) => l.trim()).filter(Boolean)
  }
  return lines
}

/** 사진에서 읽은 글: 쪽 번호만 있는 줄은 버리고, '1장' 과 제목이 두 줄로 갈라졌으면 잇는다 */
function mend(lines: string[]): string[] {
  const alone = (l: string) => /^[\s.·…\-]*\d{1,4}$/.test(l), out = lines.filter(alone).length >= 3 ? lines.filter((l) => !alone(l)) : lines
  const bare = (l: string) => /^(제\s*)?\d+\s*장[.:]?$|^(chapter|챕터)\s*\d+[.:]?$/i.test(l), marks = out.flatMap((l, i) => (CHAP.test(l) ? [i] : []))
  const split = marks.length >= 2 && marks.every((i) => bare(out[i]) && out[i + 1] && !CHAP.test(out[i + 1]) && !PART.test(out[i + 1]))
  return split ? out.flatMap((l, i) => (marks.includes(i) ? [`${l} ${out[i + 1]}`] : marks.includes(i - 1) ? [] : [l])) : out
}

export function parseToc(raw: string): TocRow[] {
  const lines = mend(dropPages(breakLines(raw))).filter((l) => /[\p{L}\p{N}]/u.test(l) && !/^[<[(]?\s*(목차|차례|contents)\s*[>\])]?$/i.test(l))
  const has = (re: RegExp) => lines.some((l) => re.test(l))
  const chap = has(CHAP), num = lines.filter((l) => NUM.test(l) && !SECT.test(l)).length >= 2, part = has(PART)
  // 로마 숫자는 아래에 장·번호가 따로 있으면 부, 아니면 장
  const roman = lines.filter((l) => ROMAN.test(l)).length >= 2, deep = chap || num
  const ordinal = !deep && !part && !roman && lines.filter((l) => ORDINAL.test(l)).length >= 2
  const marked = deep || (roman && !part) || ordinal
  let seen = false
  return lines.map((line) => {
    const bullet = BULLET.test(line), title = line.replace(BULLET, '').trim() || line
    let level: Level
    if (PART.test(title)) level = 1
    else if (CHAP.test(title)) level = 2
    else if (SECT.test(title)) level = 3
    else if (roman && ROMAN.test(title)) level = deep || part ? (part ? 2 : 1) : 2
    else if (NUM.test(title)) level = chap ? 3 : 2
    else if (ordinal && ORDINAL.test(title)) level = 2
    else if (EDGE.test(title) || NOISE.test(title)) level = 2
    else if (bullet) level = 3
    else level = marked && seen ? 3 : 2   // 번호 있는 책에서 번호 없는 줄은 앞 장의 소제목
    if (level < 3 && !EDGE.test(title)) seen = true
    return { title, level, on: level !== 3 && !NOISE.test(title) }
  })
}
