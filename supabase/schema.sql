create table public.supplements (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  brand text,
  category text not null check (category in ('performance', 'health', 'recovery', 'focus')),
  dosage_amount numeric not null check (dosage_amount > 0),
  dosage_unit text not null,
  function_summary text not null default '',
  side_effects text not null default '',
  interactions text,
  intake_notes text,
  stock_remaining numeric check (stock_remaining >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.intake_schedules (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  supplement_id uuid not null references public.supplements (id) on delete cascade,
  time_slot text not null check (time_slot in ('morning', 'pre_workout', 'post_workout', 'evening')),
  dose_multiplier numeric not null default 1 check (dose_multiplier > 0),
  training_day_only boolean not null default false,
  unique (supplement_id, time_slot)
);

create table public.intake_logs (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  supplement_id uuid not null references public.supplements (id) on delete cascade,
  schedule_id uuid not null references public.intake_schedules (id) on delete cascade,
  date date not null,
  taken_at timestamptz,
  skipped boolean not null default false,
  unique (schedule_id, date)
);

create table public.training_days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  primary key (user_id, date)
);

alter table public.supplements enable row level security;
alter table public.intake_schedules enable row level security;
alter table public.intake_logs enable row level security;
alter table public.training_days enable row level security;

create policy "own supplements" on public.supplements for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own schedules" on public.intake_schedules for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own logs" on public.intake_logs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own training days" on public.training_days for all using (user_id = auth.uid()) with check (user_id = auth.uid());
