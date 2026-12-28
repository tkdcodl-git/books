-- 독서관리앱: 테이블, 기기 열쇠(로그인 대신), 접근 규칙
-- ledger 프로젝트를 함께 쓴다. 기존 테이블(transactions, rules, settings, ledger)은 건드리지 않는다.

create extension if not exists pgcrypto with schema extensions;

-- ───────── 데이터 ─────────
create table public.books (
  id uuid primary key default gen_random_uuid(),
  isbn13 text unique,
  title text not null check (btrim(title) <> ''),
  author text,
  publisher text,
  genre text,
  published_year int,
  page_count int check (page_count is null or page_count > 0),
  cover_url text,
  source_url text,              -- YES24 상품 페이지(출처 표기 의무)
  description text,
  toc_raw text,
  one_line_summary text,
  key_points jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.readings (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  status text not null default 'done' check (status in ('want', 'reading', 'done', 'stopped')),
  -- 연·월만 알 때: precision = 'month', 시작은 그 달 1일·끝은 말일로 저장한다
  started_on date,
  started_precision text not null default 'day' check (started_precision in ('day', 'month')),
  finished_on date,
  finished_precision text not null default 'day' check (finished_precision in ('day', 'month')),
  rating smallint check (rating between 1 and 5),
  review text,
  created_at timestamptz not null default now(),
  check (finished_on is null or started_on is null or finished_on >= started_on)
);

create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  sort_order int not null,
  level smallint not null default 1,
  title text not null,
  summary text,
  summary_source text check (summary_source in ('paste', 'ai', 'manual')),
  updated_at timestamptz not null default now(),
  unique (id, book_id)
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  chapter_id uuid,
  kind text not null default 'memo' check (kind in ('memo', 'unsorted')),  -- unsorted = 장에 배분하지 못한 요약
  content text not null,
  created_at timestamptz not null default now(),
  foreign key (chapter_id, book_id) references public.chapters(id, book_id) on delete set null (chapter_id)
);

create index books_created_at_idx on public.books (created_at desc);
create index readings_book_id_idx on public.readings (book_id);
create index readings_finished_on_idx on public.readings (finished_on desc);
create index chapters_book_order_idx on public.chapters (book_id, sort_order);
create index notes_book_id_idx on public.notes (book_id);
create index notes_chapter_id_idx on public.notes (chapter_id, book_id);

create function public.books_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger books_touch before update on public.books for each row execute function public.books_touch();
create trigger chapters_touch before update on public.chapters for each row execute function public.books_touch();

-- ───────── 기기 열쇠 ─────────
-- 비밀번호를 한 번 맞힌 기기에 추측할 수 없는 열쇠를 준다. DB 에는 열쇠의 해시만 남는다.
-- 기기는 요청마다 x-books-key 머리글로 열쇠를 보낸다.
create schema books_private;
revoke all on schema books_private from public;
create table books_private.password (one boolean primary key default true check (one), hash text not null);
create table books_private.devices (key_hash bytea primary key, created_at timestamptz not null default now());
create table books_private.failures (at timestamptz not null default now());
alter table books_private.password enable row level security;
alter table books_private.devices enable row level security;
alter table books_private.failures enable row level security;

create function books_private.allowed() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from books_private.devices
    where key_hash = sha256(convert_to(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-books-key', ''), 'UTF8'))
  )
$$;

create function books_private.new_device() returns text language plpgsql security definer set search_path = '' as $$
declare k text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into books_private.devices (key_hash) values (sha256(convert_to(k, 'UTF8')));
  return k;
end $$;

-- 'new' = 아직 비밀번호 없음 · 'open' = 이 기기는 열려 있음 · 'locked' = 비밀번호 필요
create function public.books_status() returns text language sql stable security definer set search_path = '' as $$
  select case when books_private.allowed() then 'open'
              when exists (select 1 from books_private.password) then 'locked' else 'new' end
$$;

create function public.books_setup(pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('books_password'));
  if exists (select 1 from books_private.password) then return jsonb_build_object('error', 'exists'); end if;
  if length(coalesce(pass, '')) < 8 or octet_length(pass) > 72 then return jsonb_build_object('error', 'length'); end if;
  insert into books_private.password (hash) values (extensions.crypt(pass, extensions.gen_salt('bf', 10)));
  return jsonb_build_object('key', books_private.new_device());
end $$;

-- 15분에 10번 틀리면 잠시 막는다(이미 열린 기기는 영향 없음)
create function public.books_unlock(pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h text;
begin
  perform pg_advisory_xact_lock(hashtext('books_password'));
  delete from books_private.failures where at < now() - interval '15 minutes';
  if (select count(*) from books_private.failures) >= 10 then return jsonb_build_object('error', 'wait'); end if;
  select hash into h from books_private.password;
  if h is null or octet_length(coalesce(pass, '')) > 72 or extensions.crypt(coalesce(pass, ''), h) <> h then
    insert into books_private.failures default values;
    return jsonb_build_object('error', 'wrong');
  end if;
  return jsonb_build_object('key', books_private.new_device());
end $$;

-- 이 기기의 열쇠를 버린다
create function public.books_lock() returns void language sql security definer set search_path = '' as $$
  delete from books_private.devices
  where key_hash = sha256(convert_to(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-books-key', ''), 'UTF8'))
$$;

revoke all on all functions in schema books_private from public;
revoke all on function public.books_status(), public.books_setup(text), public.books_unlock(text), public.books_lock(), public.books_touch() from public, anon, authenticated;
grant usage on schema books_private to anon, authenticated;            -- 접근 규칙이 allowed() 를 부를 수 있게(테이블 권한은 주지 않는다)
grant execute on function books_private.allowed() to anon, authenticated;
grant execute on function public.books_status(), public.books_setup(text), public.books_unlock(text), public.books_lock() to anon, authenticated;

-- ───────── 접근 규칙: 열쇠가 있는 기기만 ─────────
alter table public.books enable row level security;
alter table public.readings enable row level security;
alter table public.chapters enable row level security;
alter table public.notes enable row level security;
create policy "device key" on public.books for all to anon, authenticated using ((select books_private.allowed())) with check ((select books_private.allowed()));
create policy "device key" on public.readings for all to anon, authenticated using ((select books_private.allowed())) with check ((select books_private.allowed()));
create policy "device key" on public.chapters for all to anon, authenticated using ((select books_private.allowed())) with check ((select books_private.allowed()));
create policy "device key" on public.notes for all to anon, authenticated using ((select books_private.allowed())) with check ((select books_private.allowed()));
revoke all on public.books, public.readings, public.chapters, public.notes from anon, authenticated;
grant select, insert, update, delete on public.books, public.readings, public.chapters, public.notes to anon, authenticated;

-- 책과 첫 이력을 한 번에 저장한다(하나만 저장되는 일이 없게). 접근 규칙은 부르는 기기 기준으로 그대로 적용된다
create function public.books_register(b jsonb, r jsonb) returns uuid language plpgsql security invoker set search_path = '' as $$
declare v uuid;
begin
  insert into public.books (isbn13, title, author, publisher, genre, published_year, page_count, cover_url, source_url, description, toc_raw)
  select x.isbn13, x.title, x.author, x.publisher, x.genre, x.published_year, x.page_count, x.cover_url, x.source_url, x.description, x.toc_raw
  from jsonb_to_record(b) as x(isbn13 text, title text, author text, publisher text, genre text, published_year int, page_count int, cover_url text, source_url text, description text, toc_raw text)
  returning id into v;
  insert into public.readings (book_id, status, started_on, started_precision, finished_on, finished_precision, rating, review)
  select v, x.status, x.started_on, coalesce(x.started_precision, 'day'), x.finished_on, coalesce(x.finished_precision, 'day'), x.rating, x.review
  from jsonb_to_record(r) as x(status text, started_on date, started_precision text, finished_on date, finished_precision text, rating smallint, review text);
  return v;
end $$;
revoke all on function public.books_register(jsonb, jsonb) from public;
grant execute on function public.books_register(jsonb, jsonb) to anon, authenticated;
