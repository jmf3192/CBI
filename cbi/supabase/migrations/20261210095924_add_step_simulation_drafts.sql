create table public.step_simulation_drafts (
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  call_id uuid not null references public.calls(id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 524288),
  primary key (owner_user_id, call_id)
);

create index step_simulation_drafts_call_idx on public.step_simulation_drafts (call_id);

alter table public.step_simulation_drafts enable row level security;

revoke all on public.step_simulation_drafts from public, anon, authenticated;
grant select, insert, update on public.step_simulation_drafts to authenticated;

create policy step_simulation_drafts_owner
on public.step_simulation_drafts
for all to authenticated
using (
  owner_user_id = (select auth.uid())
  and exists (
    select 1 from public.calls
    where calls.id = step_simulation_drafts.call_id
      and calls.code = 'INNTERCONECTA-STEP'
      and calls.status = 'active'
  )
)
with check (
  owner_user_id = (select auth.uid())
  and exists (
    select 1 from public.calls
    where calls.id = step_simulation_drafts.call_id
      and calls.code = 'INNTERCONECTA-STEP'
      and calls.status = 'active'
  )
);
