-- Bảng xếp hạng trò chơi DSC Tài Chính Số trên Supabase.
-- Cách cài: Supabase › SQL Editor › dán toàn bộ file này › Run.
-- Sau đó lấy Project URL và anon public key (Project Settings › API) điền vào content/site.yaml › leaderboard.
--
-- Thiết kế:
--   * game_scores: mỗi lần gửi điểm là một dòng. Trình duyệt (khoá anon) chỉ được THÊM, không đọc, sửa, xoá trực tiếp.
--   * game_best_week / game_best_30d: view công khai, mỗi người (client_id) chỉ lấy lần điểm cao nhất,
--     KHÔNG lộ client_id. Website đọc bảng xếp hạng từ hai view này.
--   * Chống spam cơ bản: ràng buộc dữ liệu + tối đa 30 lần gửi mỗi ngày cho một máy.
-- Lưu ý: điểm được tính trên trình duyệt nên vẫn có thể bị gian lận bởi người rành kỹ thuật.
-- Khi lên chính thức nên chuyển sang tài khoản DSC thật và kiểm tra lại điểm phía máy chủ.

create table if not exists public.game_scores (
  id          bigint generated always as identity primary key,
  game        text        not null check (game ~ '^[a-z0-9-]{3,60}$'),
  mode        text        not null check (mode in ('week', 'free')),
  period      text        not null check (period ~ '^[0-9]{4}-W[0-9]{2}$'),
  level       text        not null check (level in ('de', 'thuong', 'kho')),
  score       integer     not null check (score between 0 and 20000),
  title       text        check (char_length(title) <= 60),
  nickname    text        not null check (char_length(btrim(nickname)) between 2 and 24),
  school      text        check (char_length(school) <= 60),
  client_id   uuid        not null,
  created_at  timestamptz not null default now()
);

-- thử thách tuần luôn chơi ở mức Thường
alter table public.game_scores drop constraint if exists week_is_normal;
alter table public.game_scores add constraint week_is_normal check (mode <> 'week' or level = 'thuong');

create index if not exists game_scores_board on public.game_scores (game, period, score desc);
create index if not exists game_scores_client on public.game_scores (client_id, created_at desc);

alter table public.game_scores enable row level security;

drop policy if exists "anon can insert scores" on public.game_scores;
create policy "anon can insert scores" on public.game_scores
  for insert to anon
  with check (created_at >= now() - interval '1 minute' and created_at <= now() + interval '1 minute');

revoke all on public.game_scores from anon;
grant insert (game, mode, period, level, score, title, nickname, school, client_id) on public.game_scores to anon;

-- tối đa 30 lần gửi/ngày cho một máy
create or replace function public.game_scores_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.game_scores
      where client_id = new.client_id and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Gửi điểm quá nhiều lần trong ngày';
  end if;
  new.created_at := now();
  return new;
end $$;

drop trigger if exists game_scores_rate_limit on public.game_scores;
create trigger game_scores_rate_limit before insert on public.game_scores
  for each row execute function public.game_scores_rate_limit();

-- bảng xếp hạng thử thách tuần: mỗi người một dòng (điểm cao nhất) cho mỗi game, mỗi tuần
create or replace view public.game_best_week as
select distinct on (game, period, client_id)
  game, period, level, score, title, nickname, school, created_at
from public.game_scores
where mode = 'week'
order by game, period, client_id, score desc, created_at asc;

-- bảng xếp hạng 30 ngày: điểm cao nhất của mỗi người, mọi chế độ chơi
create or replace view public.game_best_30d as
select distinct on (game, client_id)
  game, level, score, title, nickname, school, created_at
from public.game_scores
where created_at > now() - interval '30 days'
order by game, client_id, score desc, created_at asc;

grant select on public.game_best_week, public.game_best_30d to anon;
