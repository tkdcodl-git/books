import { Area, Input, ScanHint } from '@/components/ui'
import type { BookDraft } from '@/lib/types'

type Key = keyof BookDraft
export type BookForm = Record<Key, string>
export const emptyBook: BookForm = { isbn13: '', title: '', author: '', publisher: '', genre: '', published_year: '', page_count: '', cover_url: '', source_url: '', description: '', toc_raw: '' }
export const formOf = (b: BookDraft) => Object.fromEntries(Object.keys(emptyBook).map((k) => [k, b[k as Key] == null ? '' : String(b[k as Key])])) as BookForm

/** 저장할 값, 또는 고쳐야 할 까닭 */
export function bookOf(f: BookForm): BookDraft | string {
  const t = (k: Key) => f[k].trim() || null, title = t('title')
  if (!title) return '제목을 입력해 주세요.'
  const isbn13 = f.isbn13.replace(/[\s-]/g, '') || null
  if (isbn13 && !/^\d{13}$/.test(isbn13)) return 'ISBN은 숫자 13자리로 입력해 주세요.'
  const year = t('published_year'), pages = t('page_count')
  if (year && !/^\d{4}$/.test(year)) return '발행년도는 숫자 4자리로 입력해 주세요.'
  if (pages && !/^[1-9]\d{0,5}$/.test(pages)) return '페이지수는 1 이상의 숫자로 입력해 주세요.'
  if (t('cover_url') && !/^https:\/\//.test(t('cover_url')!)) return '표지 주소는 https:// 로 시작해야 해요.'
  return {
    isbn13, title, author: t('author'), publisher: t('publisher'), genre: t('genre'), published_year: year ? +year : null, page_count: pages ? +pages : null,
    cover_url: t('cover_url'), source_url: t('source_url'), description: t('description'), toc_raw: t('toc_raw'),
  }
}

export function BookFields({ form, onChange }: { form: BookForm; onChange: (f: BookForm) => void }) {
  const bind = (k: Key) => ({ value: form[k], onChange: (e: { target: { value: string } }) => onChange({ ...form, [k]: e.target.value }) })
  return (
    <div className="grid grid-cols-2 gap-x-2 gap-y-4 *:col-span-2">
      <Input label="제목" {...bind('title')} />
      <Input label="저자" {...bind('author')} />
      <Input label="출판사" className="col-span-1!" {...bind('publisher')} />
      <Input label="장르" className="col-span-1!" {...bind('genre')} />
      <Input label="발행년도" inputMode="numeric" className="col-span-1!" {...bind('published_year')} />
      <Input label="페이지수" inputMode="numeric" className="col-span-1!" {...bind('page_count')} />
      <Input label="ISBN" inputMode="numeric" {...bind('isbn13')} />
      <Input label="표지 이미지 주소" inputMode="url" {...bind('cover_url')} />
      <Area label="책소개" rows={5} {...bind('description')} />
      <Area label="목차" rows={8} placeholder="목차를 그대로 붙여넣으세요. 한 줄에 하나씩이면 좋아요." {...bind('toc_raw')} /><ScanHint />
    </div>
  )
}
