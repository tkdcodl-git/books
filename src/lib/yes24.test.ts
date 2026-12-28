import { describe, expect, it } from 'vitest'
import { authors, genre, plain, toBook } from '../../api/_lib/yes24'

describe('YES24 응답 정리', () => {
  it('태그는 걷어 내고 책 이름 꺾쇠는 남긴다', () => {
    expect(plain('<b>제1부 인지혁명</b>\r\n\r\n1. 동물<br/>2. &lt;채식주의자&gt; &amp; <채식주의자>')).toBe('제1부 인지혁명\n\n1. 동물\n2. <채식주의자> & <채식주의자>')
    expect(plain('<script>alert(1)</script>')).toBe('alert(1)')
  })
  it('저자와 분류', () => {
    expect(authors('유발 하라리 저/조현욱 역/이태수 감수')).toBe('유발 하라리, 조현욱 역, 이태수 감수')
    expect(genre('국내도서-소설/시/희곡')).toBe('소설/시/희곡')
  })
  it('빈 항목은 null', () => {
    expect(toBook({ itemId: 1, title: 'A', isbn13: '', pages: 0, publishDate: '20151123' })).toMatchObject({ isbn13: null, page_count: null, published_year: 2015, toc_raw: null, source_url: 'https://www.yes24.com/product/goods/1' })
  })
})
