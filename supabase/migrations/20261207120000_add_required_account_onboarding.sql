begin;
create table if not exists public.account_onboarding (
  user_id uuid primary key references auth.users(id) on delete cascade,
  required boolean not null default true,
  email_verified_at timestamptz,
  email_code_hash text,
  email_code_expires_at timestamptz,
  email_code_sent_at timestamptz,
  email_attempts integer not null default 0,
  mfa_verified_at timestamptz,
  organization_id uuid references public.organizations(id) on delete set null,
  completed_at timestamptz,
  welcome_claimed_at timestamptz,
  welcome_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.account_onboarding enable row level security;
revoke all on public.account_onboarding from anon, authenticated;
grant all on public.account_onboarding to service_role;
insert into public.account_onboarding(user_id,required,email_verified_at,mfa_verified_at,completed_at,welcome_sent_at)
select p.id,false,now(),now(),now(),now() from public.profiles p on conflict(user_id) do nothing;
create or replace function private.bmg_initialize_account_onboarding()
returns trigger language plpgsql security definer set search_path = '' as $function$
begin
  insert into public.account_onboarding(user_id,required) values(new.id,true) on conflict(user_id) do nothing;
  return new;
end;
$function$;
drop trigger if exists profiles_initialize_account_onboarding on public.profiles;
create trigger profiles_initialize_account_onboarding after insert on public.profiles
for each row execute function private.bmg_initialize_account_onboarding();
create or replace function public.bmg_get_onboarding_status()
returns jsonb language plpgsql stable security definer set search_path = '' as $function$
declare v_state public.account_onboarding%rowtype; v_has_verified_totp boolean;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into v_state from public.account_onboarding where user_id=auth.uid();
  if not found then return jsonb_build_object('required',false,'completed',true); end if;
  select exists(select 1 from auth.mfa_factors f where f.user_id=auth.uid() and f.factor_type='totp' and f.status='verified') into v_has_verified_totp;
  return jsonb_build_object('required',v_state.required,'email_verified',v_state.email_verified_at is not null,
    'mfa_verified',v_has_verified_totp,'organization_created',v_state.organization_id is not null,'completed',v_state.completed_at is not null);
end;
$function$;
revoke all on function public.bmg_get_onboarding_status() from public,anon;
grant execute on function public.bmg_get_onboarding_status() to authenticated;
revoke all on function private.bmg_initialize_account_onboarding() from public,anon,authenticated;
commit;