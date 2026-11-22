-- Paste this into Supabase Dashboard -> SQL Editor -> New query -> Run.
-- It creates only structure and policies. No customer data or secrets are included.

create table if not exists public.veloura_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.veloura_state enable row level security;

revoke all on table public.veloura_state from anon, authenticated;
grant all on table public.veloura_state to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'catalogue-images',
  'catalogue-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access for images only. All writes are made by the server using
-- the service-role key, which bypasses RLS and is never sent to the browser.
drop policy if exists "Catalogue images are public" on storage.objects;
create policy "Catalogue images are public"
on storage.objects
for select
to public
using (bucket_id = 'catalogue-images');
