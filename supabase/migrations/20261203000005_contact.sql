-- Contact form enquiries from the public site. Written only by the server (service role); the owner reads them in the studio.
set search_path = public, extensions;

create table public.contact_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  email text not null check (char_length(email) between 3 and 254),
  message text not null check (char_length(message) between 1 and 1500),
  created_at timestamptz not null default now()
);
alter table public.contact_enquiries enable row level security;
revoke all on public.contact_enquiries from anon, authenticated;
grant select on public.contact_enquiries to authenticated;
create policy enquiries_owner_read on public.contact_enquiries for select to authenticated using (public.is_owner());
