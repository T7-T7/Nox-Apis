
create or replace function public.bmg_list_api_keys()
returns table(
  id uuid,
  label text,
  key_prefix text,
  created_at timestamptz,
  last_used_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz
)
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $function$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  return query
  select k.id, k.label, k.key_prefix, k.created_at, k.last_used_at, k.expires_at, k.revoked_at
  from private.api_keys k
  join public.organizations o on o.id = k.organization_id
  join public.projects p on p.id = k.project_id and p.organization_id = o.id
  where k.user_id = uid
    and o.archived_at is null
    and exists (
      select 1
      from public.organization_members m
      where m.organization_id = o.id and m.user_id = uid
    )
  order by k.created_at desc;
end;
$function$;

alter table private.api_keys
  alter column organization_id set not null,
  alter column project_id set not null;
