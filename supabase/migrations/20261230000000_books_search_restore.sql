-- 요약 통합 검색과 백업 복원. 둘 다 부르는 기기의 권한으로 실행된다(기기 열쇠 필요)

-- 낱말이 모두 들어 있는 장·미분류 글·책 전체 요약을 찾는다. 책마다 앞의 하나만
create function public.books_search(q text) returns table (book_id uuid, chapter_id uuid, title text, snippet text) language sql stable security invoker set search_path = '' as $$
  with w as (select array_agg(x) words from regexp_split_to_table(lower(btrim(q)), '\s+') x where x <> ''),
  t as (
    select c.book_id, c.id chapter_id, c.title, c.sort_order ord, coalesce(c.summary, '') body from public.chapters c
    union all select n.book_id, null, '미분류', 100000, n.content from public.notes n where n.kind = 'unsorted'
    union all select b.id, null, '책 전체 요약', -1, concat_ws(E'\n', b.one_line_summary, (select string_agg(p, E'\n') from jsonb_array_elements_text(b.key_points) p)) from public.books b
  ),
  hit as (
    select t.*, strpos(lower(t.body), w.words[1]) at from t, w
    where w.words is not null and not exists (select 1 from unnest(w.words) x where strpos(lower(t.title || E'\n' || t.body), x) = 0)
  )
  select distinct on (hit.book_id) hit.book_id, hit.chapter_id, hit.title,
    btrim(regexp_replace((case when at > 25 then '…' else '' end) || substr(body, greatest(at - 24, 1), 120), '\s+', ' ', 'g'))
  from hit order by hit.book_id, (at = 0), ord
$$;

-- data: 백업 파일. wipe = 지금 책을 모두 지우고 백업대로 · 아니면 서재에 없는 책만 더한다. 돌려주는 값은 넣은 책 수
create function public.books_restore(data jsonb, wipe boolean) returns int language plpgsql security invoker set search_path = '' as $$
declare ids uuid[];
begin
  if data ->> 'app' is distinct from 'books' or data ->> 'version' is distinct from '1' or jsonb_typeof(data -> 'books') is distinct from 'array' then raise exception 'bad backup' using errcode = 'BK422'; end if;
  if wipe then delete from public.books where id is not null; end if;
  with put as (
    insert into public.books select r.* from jsonb_populate_recordset(null::public.books, data -> 'books') r
    where not exists (select 1 from public.books b where b.id = r.id or b.isbn13 = r.isbn13) returning id
  ) select coalesce(array_agg(id), '{}') into ids from put;
  insert into public.readings select r.* from jsonb_populate_recordset(null::public.readings, coalesce(data -> 'readings', '[]')) r where r.book_id = any (ids);
  insert into public.chapters select r.* from jsonb_populate_recordset(null::public.chapters, coalesce(data -> 'chapters', '[]')) r where r.book_id = any (ids);
  insert into public.notes select r.* from jsonb_populate_recordset(null::public.notes, coalesce(data -> 'notes', '[]')) r where r.book_id = any (ids);
  return cardinality(ids);
end $$;

revoke all on function public.books_search(text), public.books_restore(jsonb, boolean) from public;
grant execute on function public.books_search(text), public.books_restore(jsonb, boolean) to anon, authenticated;
