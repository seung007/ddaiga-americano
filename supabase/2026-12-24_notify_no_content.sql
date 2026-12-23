-- 뛰다가 아메리카노 — 디스코드 알림에서 내용 빼기 (2026-12-24)
-- 운영자가 같은 동작의 SQL 을 실DB 에 이미 돌렸다. 이 파일은 저장소 기록용이고, 다시 돌려도 된다.
--
-- 글 · 답글 · 후기 · 신고 모두 종류와 주소만 보낸다. 내용 · 닉네임 · 신고 이유 · 숨긴 이유는 보내지 않는다
-- (2026-12-24 hyun 님 결정: 글 정보를 바깥 회사에 보내지 않는다).
-- 트리거는 2026-09-23_notify.sql 의 것을 그대로 쓴다.

create or replace function private.notify_discord()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, private
as $$
declare
  v_url  text;
  v_kind text;
  v_path text;
  v_type text;
  v_id   uuid;
  v_tag  text;
  v_base text := 'https://ddaiga-americano.vercel.app';
begin
  select url into v_url from private.notify_config where id = 1;
  if v_url is null then
    return new;
  end if;

  -- ⚠️ CASE 한 식에 테이블마다 다른 new.필드를 섞으면 insert 가 실패한다 (2026-09-23 기록). IF 로 나눈다.
  if tg_table_name = 'community_posts' then
    v_kind := '📝 새 글'; v_type := 'post'; v_id := new.id;
    if new.hidden_at is not null then v_path := '/community/manage'; end if;
  elsif tg_table_name = 'community_comments' then
    v_kind := '💬 새 답글'; v_type := 'comment'; v_id := new.id;
    if new.hidden_at is not null then v_path := '/community/manage'; end if;
  elsif tg_table_name = 'shoe_reactions' then
    v_kind := '👟 신발 후기'; v_path := '/shoes/' || new.shoe_id;
  elsif tg_table_name = 'race_reactions' then
    v_kind := '🏅 대회 후기'; v_path := '/races/' || new.race_id;
  elsif tg_table_name = 'reports' then
    v_type := new.target_type; v_id := new.target_id;
    if v_type = 'shoe_reaction' then
      v_kind := '🚨 신고: 신발 후기';
      select '/shoes/' || shoe_id into v_path from shoe_reactions where id = v_id;
    elsif v_type = 'race_reaction' then
      v_kind := '🚨 신고: 대회 후기';
      select '/races/' || race_id into v_path from race_reactions where id = v_id;
    else
      v_kind := '🚨 신고: ' || case v_type when 'post' then '글' else '답글' end;
    end if;
  else
    return new;
  end if;

  -- 글과 답글의 주소. 옛 말머리를 어느 탭에 두는지는 lib/talk/shared.ts 의 tabOfTag 와 같아야 한다
  if v_path is null and v_type in ('post', 'comment') then
    if v_type = 'comment' then
      select post_id into v_id from community_comments where id = v_id;
    end if;
    select tag into v_tag from community_posts where id = v_id;
    if v_tag = '공지' then
      v_path := '/community/' || v_id;
    elsif v_tag is not null then
      v_path := '/community?tab='
        || case when v_tag in ('러닝화 이야기', '신발 고민') then 'shoe'
                when v_tag in ('사이트 이야기', '이런 게 있으면', '좋았던 점', '틀린 것 같아요') then 'site'
                else 'run' end
        || '#post-' || v_id;
    end if;
  end if;

  perform net.http_post(
    url     := v_url,
    body    := jsonb_build_object('content', v_kind || E'\n' || v_base || coalesce(v_path, '/community'),
                                  'allowed_mentions', jsonb_build_object('parse', jsonb_build_array())),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
  return new;
exception when others then
  -- 알림이 실패해도 글 등록은 막지 않는다
  raise warning '[notify_discord] %', sqlerrm;
  return new;
end;
$$;
