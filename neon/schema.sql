create table if not exists plans (
  id uuid primary key,
  user_id text not null,
  title text not null,
  date text not null,
  start_time text not null,
  end_time text not null,
  location text not null,
  lat double precision not null,
  lon double precision not null,
  category text not null check (category in ('outdoor', 'indoor')),
  created_at timestamptz not null default now()
);

create index if not exists plans_user_id_idx on plans (user_id);

create table if not exists alerts (
  id uuid primary key,
  user_id text not null,
  label text not null,
  metric text not null check (metric in ('rain', 'temp_high', 'temp_low', 'wind')),
  threshold double precision not null,
  location text not null,
  lat double precision not null,
  lon double precision not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists alerts_user_id_idx on alerts (user_id);
