-- 차사록 '까막이 장부' 표. Supabase > SQL Editor 에 붙여 넣고 Run 한다. (여러 번 Run 해도 안전)
-- 표 이름에 chasarok_ 를 붙여, 같은 프로젝트에 다른 서비스 표(users, history 등)가 있어도 겹치지 않게 했다.

create table if not exists public.chasarok_users (
  username     text primary key,                 -- 장부 이름 (한글 · 영문 소문자 · 숫자 · _ 2~12자)
  salt         text not null,                    -- 사람마다 다른 무작위 값
  hash         text not null,                    -- scrypt(비밀번호, salt). 비밀번호 원문은 어디에도 저장하지 않는다
  fail_count   int  not null default 0,
  locked_until timestamptz,
  created_at   timestamptz not null default now()
);

create table if not exists public.chasarok_hints (
  id         uuid primary key default gen_random_uuid(),
  username   text not null references public.chasarok_users(username) on delete cascade,
  at         timestamptz not null default now(),
  spot       text not null,                      -- 막힘 지점 id (data/guide.json 의 spots[].id)
  level      smallint not null check (level in (1, 2)),
  how        text not null default 'free',       -- free / high / wise / flagged / paid (2단계가 열린 까닭), on / off (spot mg_easy: 까막이가 '미니게임 쉽게'를 켜고 끔)
  coin_paid  smallint not null default 0,
  scene      text not null default ''            -- 받을 때 있던 장면 id
);
create index if not exists chasarok_hints_username_at on public.chasarok_hints (username, at desc);

-- 보안: 행 단위 보안(RLS)을 켜고 정책을 만들지 않는다.
-- → 브라우저에서 공개 키(anon)로는 이 표를 읽지도 쓰지도 못한다.
-- → 서버 함수(chasarok/api/)만 service_role 키로 접근하고, 토큰 주인의 기록만 다룬다.
alter table public.chasarok_users enable row level security;
alter table public.chasarok_hints enable row level security;
