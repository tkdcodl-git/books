# 독서관리

읽은 책의 정보, 목차별 요약, 독서 이력을 관리하는 개인용 웹앱.

- 화면: React 19 + TypeScript + Vite + Tailwind v4 (`src/`), 디자인 기준은 `DESIGN.md`
- 서버 함수: Vercel Functions (`api/`)
- DB: Supabase. 스키마는 `supabase/migrations/`
- 책 정보: [YES24 Open API](https://developers.yes24.com/). 도서 정보가 보이는 화면에 출처와 상품 페이지 링크를 표시한다(이용 조건)

## 실행

`.env.example`을 `.env.local`로 복사해 값을 채운 뒤:

```
npm install
npm run dev      # 개발 서버(/api 포함)
npm run check    # 타입 검사 + 테스트
npm run build
```

## 잠금 방식

계정은 없다. 앱을 처음 연 사람이 비밀번호를 정하고, 다른 기기는 처음 한 번만 그 비밀번호를 넣는다. 맞힌 기기는 추측할 수 없는 열쇠를 받아 브라우저에 보관하고 요청마다 `x-books-key`로 보낸다. DB 접근 규칙과 `/api`가 이 열쇠를 확인한다. DB에는 비밀번호와 열쇠의 해시만 있다.

비밀번호를 잊으면 Supabase SQL Editor에서 아래를 실행하고 앱을 새로 열어 다시 정한다. 책 데이터는 그대로 남는다.

```sql
delete from books_private.devices;
delete from books_private.password;
```
