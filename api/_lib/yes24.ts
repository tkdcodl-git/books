// YES24 Open API — 문서: https://developers.yes24.com/docs
import { ApiError } from './http.js'

interface Goods {
  itemId: number; title: string; subTitle?: string; author?: string; publisher?: string; goodsSortNm?: string
  isbn13?: string; publishDate?: string; pages?: number; cover?: string; link?: string
  contentDetail?: { bookIntroduction?: string | null; tableOfContents?: string | null } | null
}

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
/** 태그를 걷어 낸 글. '<채식주의자>' 처럼 태그가 아닌 꺾쇠는 남긴다 */
export function plain(s?: string | null): string {
  return (s ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/<(br|\/p|\/div|\/li)\b[^>]*>/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, e: string) => {
      if (e[0] !== '#') return ENT[e.toLowerCase()] ?? all
      const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all
    })
    .replace(/[ \t\u00a0]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
/** '유발 하라리 저/조현욱 역' → '유발 하라리, 조현욱 역' */
export const authors = (s?: string) =>
  plain(s).split('/').map((x) => x.trim().replace(/\s+(저|글|지음)$/, '')).filter(Boolean).join(', ')
/** '국내도서-인문' → '인문' */
export const genre = (s?: string) => plain(s).replace(/^[^-]*-/, '')

const year = (s?: string) => { const y = Number((s ?? '').slice(0, 4)); return y > 1000 ? y : null }

export const toHit = (g: Goods) => ({
  id: String(g.itemId), isbn13: g.isbn13 || null, title: plain(g.title), author: authors(g.author) || null,
  publisher: plain(g.publisher) || null, published_year: year(g.publishDate), cover_url: g.cover || null,
})
export const toBook = (g: Goods) => ({
  isbn13: g.isbn13 || null, title: plain(g.title), author: authors(g.author) || null, publisher: plain(g.publisher) || null,
  genre: genre(g.goodsSortNm) || null, published_year: year(g.publishDate), page_count: g.pages && g.pages > 0 ? g.pages : null,
  cover_url: g.cover || null, source_url: `https://www.yes24.com/product/goods/${g.itemId}`,
  description: plain(g.contentDetail?.bookIntroduction) || null, toc_raw: plain(g.contentDetail?.tableOfContents) || null,
})

/** 결과가 없으면 빈 목록 */
export async function yes24(path: 'itemList' | 'itemDetail', params: Record<string, string>): Promise<{ items: Goods[]; total: number }> {
  const key = process.env.YES24_API_KEY
  if (!key) throw new ApiError(503, 'YES24 키가 아직 등록되지 않았어요. Vercel 환경변수 YES24_API_KEY를 확인해 주세요.')
  const res = await fetch(`https://apis.yes24.com/v1/goods/${path}?${new URLSearchParams(params)}`, { headers: { 'X-Api-Key': key }, signal: AbortSignal.timeout(9000) })
  if (res.status === 404) return { items: [], total: 0 }
  if (res.status === 401 || res.status === 403) throw new ApiError(502, 'YES24 키가 올바르지 않아요. Vercel 환경변수를 확인해 주세요.')
  if (res.status === 429) throw new ApiError(429, 'YES24 조회 한도를 넘었어요. 잠시 뒤 다시 시도해 주세요.')
  if (!res.ok) throw new ApiError(502, 'YES24에서 책 정보를 받지 못했어요. 잠시 뒤 다시 시도해 주세요.')
  const d = (await res.json()) as { data?: { items?: Goods[]; totalCount?: number } }
  return { items: d.data?.items ?? [], total: d.data?.totalCount ?? 0 }
}
