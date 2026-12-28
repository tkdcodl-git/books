-- 장 목록 저장과 요약 배분. 한 번에 모두 저장되거나 모두 취소된다.
-- 둘 다 부르는 기기의 권한으로 실행되므로 접근 규칙(기기 열쇠)이 그대로 적용된다.

-- rows: [{id?, title, level, merged?: [합쳐 넣을 장 id]}] 를 순서대로. 목록에 없는 장은 지우되, 요약이 있으면 미분류로 옮긴다
create function public.books_save_chapters(book uuid, rows jsonb) returns void language plpgsql security invoker set search_path = '' as $$
declare r jsonb; m uuid; v uuid; n int := 0; keep uuid[] := '{}'; old record;
begin
  perform 1 from public.books where id = book for update;
  if not found then raise exception 'no book' using errcode = 'BK404'; end if;
  for r in select value from jsonb_array_elements(rows) loop
    n := n + 1;
    v := null;
    update public.chapters set sort_order = n, level = (r ->> 'level')::smallint, title = btrim(r ->> 'title')
      where id = (r ->> 'id')::uuid and book_id = book returning id into v;
    if v is null then
      insert into public.chapters (book_id, sort_order, level, title) values (book, n, (r ->> 'level')::smallint, btrim(r ->> 'title')) returning id into v;
    end if;
    keep := keep || v;
    for m in select value::uuid from jsonb_array_elements_text(coalesce(r -> 'merged', '[]')) loop
      select summary, summary_source into old from public.chapters where id = m and book_id = book and id <> v;
      continue when not found;
      update public.chapters set summary = nullif(concat_ws(E'\n\n', nullif(summary, ''), nullif(old.summary, '')), ''), summary_source = coalesce(summary_source, old.summary_source) where id = v;
      update public.notes set chapter_id = v where chapter_id = m;
      delete from public.chapters where id = m;
    end loop;
  end loop;
  insert into public.notes (book_id, kind, content)
    select book, 'unsorted', title || E'\n\n' || summary from public.chapters where book_id = book and id <> all (keep) and btrim(coalesce(summary, '')) <> '' order by sort_order;
  delete from public.chapters where book_id = book and id <> all (keep);
end $$;

-- items: [{chapter_id, summary, mode: 'append'|'replace', was}] · leftovers: 미분류로 남길 글 · used: 배분을 마친 미분류 메모
-- replace 는 화면에서 본 요약(was)이 그대로일 때만 바꾼다
create function public.books_apply_summaries(book uuid, items jsonb, leftovers jsonb default '[]', used uuid[] default '{}', source text default 'paste', one_line text default null, points jsonb default null)
returns void language plpgsql security invoker set search_path = '' as $$
declare r jsonb; cur text;
begin
  perform 1 from public.books where id = book for update;
  if not found then raise exception 'no book' using errcode = 'BK404'; end if;
  for r in select value from jsonb_array_elements(items) loop
    select coalesce(summary, '') into cur from public.chapters where id = (r ->> 'chapter_id')::uuid and book_id = book for update;
    if not found or (r ->> 'mode' = 'replace' and cur <> coalesce(r ->> 'was', '')) then raise exception 'stale' using errcode = 'BK409'; end if;
    update public.chapters set
      summary = case when r ->> 'mode' = 'replace' or cur = '' then r ->> 'summary' else cur || E'\n\n' || (r ->> 'summary') end,
      summary_source = case when r ->> 'mode' = 'replace' or cur = '' then source else coalesce(summary_source, source) end
      where id = (r ->> 'chapter_id')::uuid;
  end loop;
  insert into public.notes (book_id, kind, content) select book, 'unsorted', value from jsonb_array_elements_text(leftovers) where btrim(value) <> '';
  delete from public.notes where id = any (used) and book_id = book;
  if one_line is not null or points is not null then
    update public.books set one_line_summary = coalesce(one_line, one_line_summary), key_points = coalesce(points, key_points) where id = book;
  end if;
end $$;

revoke all on function public.books_save_chapters(uuid, jsonb), public.books_apply_summaries(uuid, jsonb, jsonb, uuid[], text, text, jsonb) from public;
grant execute on function public.books_save_chapters(uuid, jsonb), public.books_apply_summaries(uuid, jsonb, jsonb, uuid[], text, text, jsonb) to anon, authenticated;
