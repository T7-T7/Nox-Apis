create or replace function public.bmg_create_organization(p_name text,p_kind text)
returns uuid language plpgsql security definer set search_path = '' as $function$
declare v_actor uuid:=auth.uid(); v_org_id uuid; v_project_id uuid;
begin
  if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if exists(select 1 from public.account_onboarding s where s.user_id=v_actor and s.required and s.completed_at is null)
     and current_setting('nox.onboarding_completion',true) is distinct from 'on' then
    raise exception 'Complete account onboarding before creating an organization' using errcode='42501';
  end if;
  if p_kind not in ('organization','company') then raise exception 'Invalid organization type'; end if;
  if p_name is null or length(trim(p_name))<2 or length(trim(p_name))>100 then raise exception 'Organization name must contain 2 to 100 characters'; end if;
  perform pg_advisory_xact_lock(hashtextextended('nox_scope_pool_owner:'||v_actor::text,0));
  insert into public.organizations(name,kind,owner_id) values(trim(p_name),p_kind,v_actor) returning id into v_org_id;
  insert into public.organization_members(organization_id,user_id,role) values(v_org_id,v_actor,'owner');
  insert into public.projects(organization_id,name,slug,description,created_by) values(v_org_id,'المشروع الافتراضي','default','المشروع الافتراضي للمؤسسة.',v_actor) returning id into v_project_id;
  insert into public.project_members(project_id,user_id,role) values(v_project_id,v_actor,'owner');
  return v_org_id;
end;
$function$;
create or replace function public.bmg_complete_onboarding_organization(p_name text,p_kind text)
returns uuid language plpgsql security definer set search_path = '' as $function$
declare v_actor uuid:=auth.uid(); v_state public.account_onboarding%rowtype; v_org_id uuid;
begin
  if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('nox_onboarding:'||v_actor::text,0));
  select * into v_state from public.account_onboarding where user_id=v_actor for update;
  if not found or not v_state.required then raise exception 'Onboarding is not required'; end if;
  if v_state.email_verified_at is null or v_state.mfa_verified_at is null then raise exception 'Email and MFA verification are required' using errcode='42501'; end if;
  if v_state.organization_id is not null then return v_state.organization_id; end if;
  perform set_config('nox.onboarding_completion','on',true);
  v_org_id:=public.bmg_create_organization(p_name,p_kind);
  update public.account_onboarding set organization_id=v_org_id,completed_at=now(),updated_at=now() where user_id=v_actor;
  return v_org_id;
end;
$function$;
revoke all on function public.bmg_create_organization(text,text) from public,anon;
grant execute on function public.bmg_create_organization(text,text) to authenticated;
revoke all on function public.bmg_complete_onboarding_organization(text,text) from public,anon;
grant execute on function public.bmg_complete_onboarding_organization(text,text) to authenticated;