create or replace function public.bmg_get_onboarding_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_state public.account_onboarding%rowtype;
  v_has_verified_totp boolean;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into v_state from public.account_onboarding where user_id=auth.uid();
  if not found then return jsonb_build_object('required',false,'completed',true); end if;
  select exists(select 1 from auth.mfa_factors f where f.user_id=auth.uid() and f.factor_type='totp' and f.status='verified') into v_has_verified_totp;
  return jsonb_build_object(
    'required',v_state.required,
    'email_verified',v_state.email_verified_at is not null,
    'mfa_verified',v_state.mfa_verified_at is not null and v_has_verified_totp,
    'organization_created',v_state.organization_id is not null,
    'completed',v_state.completed_at is not null
  );
end;
$function$;
revoke all on function public.bmg_get_onboarding_status() from public,anon;
grant execute on function public.bmg_get_onboarding_status() to authenticated;