create or replace function public.bmg_complete_onboarding_organization(
  p_name text,
  p_kind text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_state public.account_onboarding%rowtype;
  v_org_id uuid;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode='42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('nox_onboarding:' || v_actor::text, 0));

  select * into v_state
  from public.account_onboarding
  where user_id=v_actor
  for update;

  if not found or not v_state.required then
    raise exception 'Onboarding is not required';
  end if;
  if v_state.email_verified_at is null or v_state.mfa_verified_at is null then
    raise exception 'Email and MFA verification are required' using errcode='42501';
  end if;

  if v_state.organization_id is not null then
    return v_state.organization_id;
  end if;

  v_org_id := public.bmg_create_organization(p_name,p_kind);

  update public.account_onboarding
  set organization_id=v_org_id,completed_at=now(),updated_at=now()
  where user_id=v_actor;

  return v_org_id;
end;
$function$;

revoke all on function public.bmg_complete_onboarding_organization(text,text) from public,anon;
grant execute on function public.bmg_complete_onboarding_organization(text,text) to authenticated;