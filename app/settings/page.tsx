"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import AccountNavigation from "@/components/account-navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Section = "home" | "profile" | "security" | "notifications";
type Preferences = { security: boolean; account: boolean; system: boolean };
const defaultPreferences: Preferences = { security: true, account: true, system: false };

const css = `
.nox-settings{width:min(980px,calc(100% - 56px));margin:0 auto;padding:34px 0 70px;color:#ededed}
.ns-intro{margin:0 0 22px;color:#999;font-size:13px;line-height:1.9}
.ns-categories{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.ns-category{min-height:112px;display:flex;align-items:center;gap:15px;padding:19px;border:1px solid #2b2b2b;border-radius:12px;background:#0a0a0a;color:#eee;text-align:right;cursor:pointer;transition:border-color .16s,background .16s}
.ns-category:hover{border-color:#626262;background:#101010}
.ns-category-icon{width:43px;height:43px;display:grid;place-items:center;flex:0 0 auto;border:1px solid #393939;border-radius:10px;background:#141414;color:#eee}
.ns-category-icon svg{width:19px;height:19px}
.ns-category-copy{display:grid;gap:7px;flex:1;min-width:0}.ns-category-copy strong{font-size:13px;font-weight:650}.ns-category-copy small{color:#8d8d8d;font-size:11px;line-height:1.8}
.ns-subpage{animation:nsSlideIn .24s cubic-bezier(.2,.7,.2,1) both}
.ns-subpage[data-direction=back]{animation-name:nsSlideBack}
@keyframes nsSlideIn{from{opacity:.55;transform:translateX(-26px)}to{opacity:1;transform:translateX(0)}}
@keyframes nsSlideBack{from{opacity:.55;transform:translateX(26px)}to{opacity:1;transform:translateX(0)}}
.ns-subpage-heading{position:relative;display:flex;align-items:center;justify-content:center;min-height:50px;margin-bottom:18px}
.ns-subpage-heading h2{margin:0;font-size:19px;font-weight:650;text-align:center}
.ns-back{position:absolute;right:0;top:50%;width:40px;height:40px;display:grid;place-items:center;transform:translateY(-50%);border:1px solid #383838;border-radius:50%;background:#0a0a0a;color:#eee;cursor:pointer;transition:background .16s,border-color .16s}
.ns-back:hover{border-color:#777;background:#151515}
.ns-panel{padding:23px;border:1px solid #2b2b2b;border-radius:12px;background:#0a0a0a}
.ns-profile-summary{display:flex;align-items:center;gap:14px;padding-bottom:20px;border-bottom:1px solid #242424}
.ns-avatar{width:62px;height:62px;display:grid;place-items:center;overflow:hidden;flex:0 0 auto;border:1px solid #454545;border-radius:50%;background:#151515;color:#eee;font-size:19px}
.ns-avatar img{width:100%;height:100%;object-fit:cover}
.ns-profile-copy{display:grid;gap:6px;min-width:0}.ns-profile-copy strong{font-size:14px}.ns-profile-copy span{overflow-wrap:anywhere;color:#999;font-size:11px}
.ns-field{display:grid;gap:8px;margin-top:18px}.ns-field label{color:#c5c5c5;font-size:12px}
.ns-field input{width:100%;height:44px;padding:0 13px;border:1px solid #383838;border-radius:9px;background:#050505;color:#eee;outline:0;font-size:12px}
.ns-field input:focus{border-color:#888}.ns-field input:read-only{color:#999}
.ns-actions{display:flex;justify-content:flex-start;margin-top:19px}
.ns-button{min-height:42px;padding:0 18px;border:1px solid #ededed;border-radius:9px;background:#ededed;color:#080808;-webkit-text-fill-color:#080808;font-size:12px;font-weight:650;cursor:pointer}.ns-button:enabled{color:#080808;-webkit-text-fill-color:#080808}.ns-button:disabled{color:#080808;-webkit-text-fill-color:#080808}
.ns-button:disabled{opacity:.45;cursor:not-allowed}
.ns-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:17px 0;border-bottom:1px solid #242424}
.ns-row:first-child{padding-top:2px}.ns-row:last-child{border-bottom:0;padding-bottom:2px}
.ns-row-copy{display:grid;gap:6px;min-width:0}.ns-row-copy strong{color:#e8e8e8;font-size:13px;font-weight:600}.ns-row-copy small{color:#929292;font-size:11px;line-height:1.8}
.ns-status{flex:0 0 auto;padding:6px 10px;border:1px solid #383838;border-radius:999px;color:#aaa;font-size:10px}
.ns-status.active{border-color:#34503c;color:#a6d6b1}
.ns-switch{position:relative;width:44px;height:25px;flex:0 0 auto;border:1px solid #555;border-radius:20px;background:#222;cursor:pointer}
.ns-switch:after{position:absolute;top:3px;right:3px;width:17px;height:17px;border-radius:50%;background:#aaa;content:"";transition:transform .18s}
.ns-switch[aria-checked=true]{border-color:#ededed;background:#ededed}.ns-switch[aria-checked=true]:after{transform:translateX(-19px);background:#080808}
.ns-note{margin:16px 0 0;color:#888;font-size:11px;line-height:1.9}
.ns-feedback{margin:15px 0 0;color:#a6d6b1;font-size:12px}.ns-feedback.error{color:#e18c8c}
@media(max-width:650px){.nox-settings{width:calc(100% - 30px);padding-top:24px}.ns-categories{grid-template-columns:1fr;gap:10px}.ns-category{min-height:94px;padding:16px}.ns-panel{padding:18px}.ns-subpage-heading h2{font-size:17px}.ns-back{width:37px;height:37px}}
@media(prefers-reduced-motion:reduce){.ns-category,.ns-subpage,.ns-back,.ns-switch:after{transition:none;animation:none}}
`;

export default function SettingsPage(){
 const [section,setSection]=useState<Section>("home");
 const [direction,setDirection]=useState<"forward"|"back">("forward");
 const [profile,setProfile]=useState<{name:string;email:string;avatar:string|null;provider:string}|null>(null);
 const [name,setName]=useState("");
 const [preferences,setPreferences]=useState<Preferences>(defaultPreferences);
 const [mfaEnabled,setMfaEnabled]=useState(false);
 const [saving,setSaving]=useState(false);
 const [message,setMessage]=useState("");
 const [hasError,setHasError]=useState(false);
 const [scrollPosition,setScrollPosition]=useState(0);

 useEffect(()=>{let active=true;(async()=>{try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user},error}=await supabase.auth.getUser();
   if(error||!user){window.location.replace("/login?next=%2Fsettings");return;}
   const metadata=user.user_metadata??{};
   const display=typeof metadata.full_name==="string"?metadata.full_name:typeof metadata.name==="string"?metadata.name:"";
   if(!active)return;
   setName(display);
   setProfile({name:display,email:user.email??"",avatar:typeof metadata.avatar_url==="string"?metadata.avatar_url:typeof metadata.picture==="string"?metadata.picture:null,provider:user.app_metadata?.provider==="google"?"Google":user.app_metadata?.provider==="github"?"GitHub":"OAuth"});
   const stored=metadata.notification_preferences;
   if(stored&&typeof stored==="object")setPreferences({...defaultPreferences,...stored});
   const {data:factors}=await supabase.auth.mfa.listFactors();
   if(active)setMfaEnabled((factors?.totp??[]).some(factor=>factor.status==="verified"));
 }catch{if(active){setHasError(true);setMessage("تعذر تحميل بعض بيانات الإعدادات.");}}})();
 return()=>{active=false};},[]);

 function open(next:Section){setScrollPosition(window.scrollY);setDirection("forward");setMessage("");setSection(next);window.scrollTo({top:0,behavior:"instant"});}
 function back(){setDirection("back");setMessage("");setSection("home");requestAnimationFrame(()=>window.scrollTo({top:scrollPosition,behavior:"instant"}));}
 async function saveProfile(event:FormEvent){event.preventDefault();if(!profile||!name.trim())return;setSaving(true);setMessage("");const {error}=await getSupabaseBrowserClient().auth.updateUser({data:{full_name:name.trim()}});setSaving(false);setHasError(!!error);setMessage(error?"تعذر حفظ الاسم.":"تم حفظ اسم العرض.");if(!error)setProfile({...profile,name:name.trim()});}
 async function togglePreference(key:keyof Preferences){const previous=preferences;const next={...previous,[key]:!previous[key]};setPreferences(next);setMessage("");const {error}=await getSupabaseBrowserClient().auth.updateUser({data:{notification_preferences:next}});if(error){setPreferences(previous);setHasError(true);setMessage("تعذر حفظ التفضيل. حاول مرة أخرى.");}else{setHasError(false);setMessage("تم حفظ تفضيلات الإشعارات تلقائيًا.");}}

 const sectionTitle=section==="profile"?"الحساب الشخصي":section==="security"?"الأمان والحماية":"الإشعارات";
 return <>
  <AccountNavigation title="الإعدادات" name={profile?.name??""} email={profile?.email??""} avatarUrl={profile?.avatar}/>
  <style>{css}</style>
  <main className="nox-settings" dir="rtl">
   {section==="home"?<>
    <p className="ns-intro">إدارة بيانات حسابك وحمايته والتحكم في تفضيلات الإشعارات.</p>
    <div className="ns-categories">
     <button className="ns-category" onClick={()=>open("profile")}><span className="ns-category-icon"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.5"/><path d="M5 20c.8-3.5 3.1-5.2 7-5.2s6.2 1.7 7 5.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg></span><span className="ns-category-copy"><strong>الحساب الشخصي</strong><small>الاسم، الصورة، البريد الإلكتروني وبيانات الحساب</small></span></button>
     <button className="ns-category" onClick={()=>open("security")}><span className="ns-category-icon"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3 19 6v5c0 4.7-2.8 8-7 10-4.2-2-7-5.3-7-10V6l7-3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="m9 12 2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span className="ns-category-copy"><strong>الأمان والحماية</strong><small>حالة المصادقة الثنائية والجلسة الحالية</small></span><span className="ns-category-arrow">←</span></button>
     <button className="ns-category" onClick={()=>open("notifications")}><span className="ns-category-icon"><svg viewBox="0 0 24 24" fill="none"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span className="ns-category-copy"><strong>الإشعارات</strong><small>تفضيلات تنبيهات الأمان والحساب والنظام</small></span><span className="ns-category-arrow">←</span></button>
    </div>
   </>:<section key={section} className="ns-subpage" data-direction={direction}>
    <div className="ns-subpage-heading"><button className="ns-back" type="button" onClick={back} aria-label="العودة إلى الإعدادات"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true"><path d="M15 5 8 12l7 7M8 12h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></button><h2>{sectionTitle}</h2></div>
    <div className="ns-panel">
     {section==="profile"?<>
      <div className="ns-profile-summary"><div className="ns-avatar">{profile?.avatar?<Image src={profile.avatar} alt="" width={62} height={62} unoptimized/>:(profile?.name||profile?.email||"N").slice(0,1).toUpperCase()}</div><div className="ns-profile-copy"><strong>{profile?.name||"مستخدم Nox"}</strong><span dir="ltr">{profile?.email||"—"}</span></div></div>
      <form onSubmit={saveProfile}>
       <div className="ns-field"><label htmlFor="profile-name">اسم العرض</label><input id="profile-name" value={name} onChange={event=>setName(event.target.value)} maxLength={50}/></div>
       <div className="ns-field"><label htmlFor="profile-email">البريد الإلكتروني</label><input id="profile-email" value={profile?.email??""} readOnly dir="ltr"/></div>
       <div className="ns-field"><label htmlFor="profile-provider">مزود تسجيل الدخول</label><input id="profile-provider" value={profile?.provider??""} readOnly/></div>
       <div className="ns-actions"><button className="ns-button" disabled={saving||!name.trim()||name.trim()===profile?.name}>{saving?"جارٍ الحفظ…":"حفظ التغييرات"}</button></div>
      </form>
     </>:null}
     {section==="security"?<>
      <div className="ns-row"><div className="ns-row-copy"><strong>المصادقة الثنائية</strong><small>{mfaEnabled?"يوجد عامل مصادقة موثّق على الحساب.":"لا توجد مصادقة ثنائية موثّقة حاليًا."}</small></div><span className={"ns-status"+(mfaEnabled?" active":"")}>{mfaEnabled?"مفعّلة":"غير مفعّلة"}</span></div>
      <div className="ns-row"><div className="ns-row-copy"><strong>الجلسة الحالية</strong><small>أنت تستخدم جلسة تسجيل الدخول الحالية.</small></div><span className="ns-status active">نشطة</span></div>
      <p className="ns-note">إدارة المصادقة الثنائية والجلسات الأخرى وسجل تسجيل الدخول تحتاج إلى ربط إجراءات آمنة مخصصة. لا نعرض عناصر تحكم شكلية لا تنفذ هذه العمليات.</p>
     </>:null}
     {section==="notifications"?<>
      {([["security","إشعارات الأمان","تنبيهات تسجيل الدخول والتغييرات الحساسة"],["account","إشعارات الحساب","التغييرات المتعلقة ببيانات الحساب"],["system","إشعارات النظام","التحديثات والصيانة والإعلانات المهمة"]] as const).map(([key,label,description])=><div className="ns-row" key={key}><div className="ns-row-copy"><strong>{label}</strong><small>{description}</small></div><button type="button" className="ns-switch" role="switch" aria-checked={preferences[key]} aria-label={label} onClick={()=>togglePreference(key)}/></div>)}
      <p className="ns-note">يتم حفظ اختياراتك تلقائيًا ضمن بيانات حسابك.</p>
     </>:null}
     {message?<p className={"ns-feedback"+(hasError?" error":"")} role="status">{message}</p>:null}
    </div>
   </section>}
  </main>
 </>;
}
