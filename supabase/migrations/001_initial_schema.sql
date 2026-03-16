-- ============================================================
-- Travel Journal – Initial Schema
-- Run this in your Supabase SQL editor (or via supabase db push)
-- ============================================================

-- ── Profiles ────────────────────────────────────────────────
create table if not exists profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz default now()
);

-- automatically create a profile row on new sign-up
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into profiles (id, display_name)
  values (new.id, new.raw_user_meta_data->>'display_name');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ── Trips ────────────────────────────────────────────────────
create table if not exists trips (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  title            text not null,
  description      text,
  cover_image_path text,
  is_public        boolean not null default false,
  public_slug      text unique,
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);

create index if not exists trips_user_id_idx on trips(user_id);
create index if not exists trips_public_slug_idx on trips(public_slug) where public_slug is not null;

-- keep updated_at current
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trips_updated_at on trips;
create trigger trips_updated_at
  before update on trips
  for each row execute function set_updated_at();

-- ── Waypoints ────────────────────────────────────────────────
create table if not exists waypoints (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references trips(id) on delete cascade,
  order_index integer not null default 0,
  title       text not null,
  description text,
  lat         double precision not null,
  lng         double precision not null,
  created_at  timestamptz default now()
);

create index if not exists waypoints_trip_id_idx on waypoints(trip_id);

-- ── Waypoint Photos ──────────────────────────────────────────
create table if not exists waypoint_photos (
  id           uuid primary key default gen_random_uuid(),
  waypoint_id  uuid not null references waypoints(id) on delete cascade,
  storage_path text not null,
  caption      text,
  order_index  integer not null default 0,
  created_at   timestamptz default now()
);

create index if not exists waypoint_photos_waypoint_id_idx on waypoint_photos(waypoint_id);

-- ============================================================
-- Row Level Security
-- ============================================================

alter table profiles enable row level security;
alter table trips enable row level security;
alter table waypoints enable row level security;
alter table waypoint_photos enable row level security;

-- Profiles
create policy "Users can view own profile"
  on profiles for select using (auth.uid() = id);
create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);

-- Trips (owner full access, public trips readable by anyone)
create policy "Owner can do anything with their trips"
  on trips for all using (auth.uid() = user_id);
create policy "Public trips are readable by anyone"
  on trips for select using (is_public = true);

-- Waypoints (inherit trip access)
create policy "Waypoints readable if owner or trip is public"
  on waypoints for select using (
    exists (
      select 1 from trips t
      where t.id = trip_id
        and (t.user_id = auth.uid() or t.is_public = true)
    )
  );
create policy "Owner can manage waypoints"
  on waypoints for all using (
    exists (select 1 from trips t where t.id = trip_id and t.user_id = auth.uid())
  );

-- Waypoint Photos (inherit waypoint/trip access)
create policy "Photos readable if owner or trip is public"
  on waypoint_photos for select using (
    exists (
      select 1 from waypoints w
      join trips t on t.id = w.trip_id
      where w.id = waypoint_id
        and (t.user_id = auth.uid() or t.is_public = true)
    )
  );
create policy "Owner can manage waypoint photos"
  on waypoint_photos for all using (
    exists (
      select 1 from waypoints w
      join trips t on t.id = w.trip_id
      where w.id = waypoint_id and t.user_id = auth.uid()
    )
  );

-- ============================================================
-- Storage bucket setup
-- Run this via Supabase Dashboard → Storage or supabase CLI
-- ============================================================
-- insert into storage.buckets (id, name, public)
-- values ('trip-photos', 'trip-photos', false);

-- Storage RLS policies (paste into Dashboard → Storage → trip-photos → Policies):
--
-- SELECT: auth.uid()::text = (storage.foldername(name))[1]
--         OR exists (
--           select 1 from trips t
--           join waypoints w on w.trip_id = t.id
--           join waypoint_photos p on p.waypoint_id = w.id
--           where p.storage_path = name and t.is_public = true
--         )
-- INSERT/UPDATE/DELETE: auth.uid()::text = (storage.foldername(name))[1]
