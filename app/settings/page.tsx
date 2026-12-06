"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import AccountNavigation from "@/components/account-navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Section = "home" | "profile" | "security" | "notifications";
type Preferences = { security: boolean; account: boolean; system: boolean };
const defaults: Preferences = { security: true, account: true, system: false };

const css = `
.nox-settings{width:min(1040px,calc(100% - 48px));margin:auto;padding:34px 0 64px;color:#ededed}
.ns-head{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;margin-bottom:26px}
.ns-head h1{grid-column:2;margin:0;font-size:26px;text-align:center;font-weight:650}
.ns-back{justify-self:start;display:flex;align-items:center;gap:8px;min-height:40px;padding:0 14px;border:1px solid #303030;border-radius:10px;background:#0a0a0a;color:#ddd;cursor:pointer}
.ns-back:hover{border-color:#666;background:#111}
.ns-intro{margin:0 0 24px;color:#999;font-size:13px;line-height:1.9;text-align:center}
.ns-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.ns-card{display:flex;align-items:center;gap:16px;min-height:116px;padding:20px;border:1px solid #292929;border-radius:12px;background:#0a0a0a;color:inherit;text-align:right;cursor:pointer;transition:border-color .18s,background .18s}
.ns-card:hover{border-color:#555;background:#101010}
.ns-card-icon{width:44px;height:44px;display:grid;place-items:center;flex:0 0 auto;border:1px solid #383838;border-radius:11px;background:#141414;font-size:19px}
.ns-card-copy{display:grid;gap:7px;flex:1}.ns-card-copy strong{font-size:14px}.ns-card-copy small{color:#888;font-size:11px;line-height:1.8}
.ns-arrow{color:#888;font-size:18px}
.ns-panel{padding:24px;border:1px solid #292929;border-radius:12px;background:#0a0a0a}
.ns-profile{display:flex;align-items:center;gap:15px;margin-bottom:22px}
.ns-avatar{width:64px;height:64px;overflow:hidden;display:grid;place-items:center;border:1px solid #444;border-radius:50%;background:#151515;font-size:21px}
.ns-avatar img{width:100%;height:100%;object-fit:cover}
.ns-field{display:grid;gap:8px;margin-top:18px}.ns-field label,.ns-label{font-size:12px;color:#bbb}
.ns-field input,.ns-otp{width:100%;height:44px;padding:0 13px;border:1px solid #383838;border-radius:9px;background:#050505;color:#eee;outline:0}
.ns-field input:focus,.ns-otp:focus{border-color:#888}
.ns-btn{min-height:42px;padding:0 17px;border:1px solid #ededed;border-radius:9px;background:#ededed;color:#080808;font-weight:650;cursor:pointer}
.ns-btn:disabled{opacity:.45;cursor:not-allowed}.ns-btn.secondary{border-color:#383838;background:#111;color:#ddd}
.ns-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:17px 0;border-bottom:1px solid #222}.ns-row:last-child{border-bottom:0}
.ns-row-copy{display:grid;gap:6px}.ns-row-copy strong{font-size:13px}.ns-row-copy small{color:#888;font-size:11px;line-height:1.7}
.ns-switch{width:44px;height:25px;border:1px solid #555;border-radius:20px;background:#222;position:relative;cursor:pointer;flex:0 0 auto}
.ns-switch:after{content:"";position:absolute;top:3px;right:3px;width:17px;height:17px;border-radius:50%;background:#aaa;transition:transform .18s}
.ns-switch[aria-checked=true]{background:#ededed;border-color:#ededed}.ns-switch[aria-checked=true]:after{background:#080808;transform:translateX(-19px)}
.ns-note{margin-top:16px;color:#888;font-size:11px;line-height:1.9}
.ns-feedback{margin-top:14px;color:#a6d6b1;font-size:12px}.ns-error{color:#e18c8c}
.ns-subpage{animation:nsEnter .22s ease both}@keyframes nsEnter{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:translateX(0)}}
@media(max-width:650px){.nox-settings{width:calc(100% - 30px);padding-top:25px}.ns-grid{grid-template-columns:1fr;gap:10px}.ns-card{min-height:94px;padding:16px}.ns-panel{padding:18px}.ns-head h1{font-size:21px}.ns-back{min-height:36px;padding:0 10px;font-size:11px}}
@media(prefers-reduced-motion:reduce){.ns-subpage,.ns-switch:after{animation:none;transition:none}}
`;

export default function SettingsPage(){
 const [section,setSection]=useState<Section>("home");
 const [profile,setProfile]=useState<{name:string;email:string;avatar:string|null;provider:string}|null>(null);
 const [name,setName]=useState("");
 const [prefs,setPrefs]=useState<Preferences>(defaults);
 const [mfa,setMfa]=useState(false);
 const [saving,setSaving]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState(false);
 const [scrollPosition,setScrollPosition]=useState(0);
 useEffect(()=>{let alive=true;(async()=>{try{const s=getSupabaseBrowserClient();const {data:{user},error}=await s.auth.getUser();if(error||!user){location.replace("/login?next=%2Fsettings");return;}const meta=user.user_metadata??{};const display=typeof meta.full_name==="string"?meta.full_name:typeof meta.name==="string"?meta.name:"";if(!alive)return;setName(display);setProfile({name:display,email:user.email??"",avatar:typeof meta.avatar_url==="string"?meta.avatar_url:typeof meta.picture==="string"?meta.picture:null,provider:user.app_metadata?.provider??"OAuth"});const p=meta.notification_preferences;if(p&&typeof p==="object")setPrefs({...defaults,...p});const factors=await s.auth.mfa.listFactors();if(alive)setMfa((factors.data?.totp??[]).some(f=>f.status==="verified"));}catch{if(alive){setError(true);setMessage("تعذر تحميل بيانات الإعدادات.");}}})();return()=>{alive=false}},[]);
 function open(next:Section){setScrollPosition(window.scrollY);setSection(next);window.scrollTo({top:0,behavior:"instant"});}
 function back(){setSection("home");requestAnimationFrame(()=>window.scrollTo({top:scrollPosition,behavior:"instant"}));}
 async function saveName(e:FormEvent){e.preventDefault();if(!profile||!name.trim())return;setSaving(true);setMessage("");const {error}=await getSupabaseBrowserClient().auth.updateUser({data:{full_name:name.trim()}});setSaving(false);setError(!!error);setMessage(error?"تعذر حفظ الاسم.":"تم حفظ اسم العرض.");if(!error)setProfile({...profile,name:name.trim()});}
 async function toggle(key:keyof Preferences){const next={...prefs,[key]:!prefs[key]};setPrefs(next);setMessage("");const {error}=await getSupabaseBrowserClient().auth.updateUser({data:{notification_preferences:next}});if(error){setPrefs(prefs);setError(true);setMessage("تعذر حفظ التفضيل.");}else{setError(false);setMessage("تم حفظ تفضيلات الإشعارات.");}}
 const title=section==="home"?"الإعدادات":section==="profile"?"الحساب الشخصي":section==="security"?"الأمان والحماية":"الإشعارات";
 return <><AccountNavigation name={profile?.name??""} email={profile?.email??""} avatarUrl={profile?.avatar}/><style>{css}</style><main className="nox-settings" dir="rtl"><header className="ns-head">{section!=="home"?<button className="ns-back" onClick={back}>→ رجوع</button>:<span/>}<h1>{title}</h1><span/></header>
 {section==="home"?<><p className="ns-intro">إدارة معلومات حسابك ووسائل الحماية وتفضيلات الإشعارات.</p><div className="ns-grid">
 <button className="ns-card" onClick={()=>open("profile")}><span className="ns-card-icon">◉</span><span className="ns-card-copy"><strong>الحساب الشخصي</strong><small>بيانات الحساب، الصورة، الاسم والبريد الإلكتروني</small></span><span className="ns-arrow">←</span></button>
 <button className="ns-card" onClick={()=>open("security")}><span className="ns-card-icon">⌑</span><span className="ns-card-copy"><strong>الأمان والحماية</strong><small>المصادقة الثنائية والجلسة الحالية</small></span><span className="ns-arrow">←</span></button>
 <button className="ns-card" onClick={()=>open("notifications")}><span className="ns-card-icon">♧</span><span className="ns-card-copy"><strong>الإشعارات</strong><small>إدارة تنبيهات الأمان والحساب والنظام</small></span><span className="ns-arrow">←</span></button>
 </div></>:<section key={section} className="ns-subpage ns-panel">
 {section==="profile"?<><div className="ns-profile"><div className="ns-avatar">{profile?.avatar?<Image src={profile.avatar} alt="" width={64} height={64} unoptimized/>:(profile?.name||profile?.email||"N").slice(0,1).toUpperCase()}</div><div className="ns-row-copy"><strong>{profile?.name||"مستخدم Nox"}</strong><small>{profile?.email}</small></div></div><form onSubmit={saveName}><div className="ns-field"><label htmlFor="display-name">اسم العرض</label><input id="display-name" value={name} onChange={e=>setName(e.target.value)} maxLength={50}/></div><div className="ns-field"><label>البريد الإلكتروني</label><input value={profile?.email??""} readOnly dir="ltr"/></div><div className="ns-field"><label>مزود تسجيل الدخول</label><input value={profile?.provider??""} readOnly/></div><button className="ns-btn" disabled={saving||!name.trim()||name.trim()===profile?.name}>{saving?"جارٍ الحفظ…":"حفظ التغييرات"}</button></form></>:null}
 {section==="security"?<><div className="ns-row"><div className="ns-row-copy"><strong>المصادقة الثنائية</strong><small>{mfa?"يوجد عامل مصادقة موثّق على الحساب.":"لا توجد مصادقة ثنائية موثّقة حاليًا."}</small></div><span className="ns-label">{mfa?"مفعّلة":"غير مفعّلة"}</span></div><div className="ns-row"><div className="ns-row-copy"><strong>الجلسة الحالية</strong><small>حالة الجلسة التي تستخدمها الآن تتم إدارتها بواسطة Supabase.</small></div><span className="ns-label">نشطة</span></div><p className="ns-note">عرض جميع الجلسات وسجل تسجيل الدخول غير متاحين من واجهة المصادقة الحالية؛ لن نعرض بيانات غير موجودة.</p><p className="ns-note">إدارة تفعيل المصادقة الثنائية ستظهر بعد تجهيز خطوة التحقق الآمنة.</p></>:null}
 {section==="notifications"?<>{([["security","إشعارات الأمان","تنبيهات تسجيل الدخول والتغييرات الحساسة"],["account","إشعارات الحساب","التغييرات المتعلقة ببيانات الحساب"],["system","إشعارات النظام","التحديثات والصيانة والإعلانات المهمة"]] as const).map(([key,label,desc])=><div className="ns-row" key={key}><div className="ns-row-copy"><strong>{label}</strong><small>{desc}</small></div><button type="button" className="ns-switch" role="switch" aria-checked={prefs[key]} aria-label={label} onClick={()=>toggle(key)}/></div>)}<p className="ns-note">يتم حفظ التفضيلات في بيانات حسابك تلقائيًا.</p></>:null}
 {message?<p className={"ns-feedback"+(error?" ns-error":"")} role="status">{message}</p>:null}
 </section>}
 </main></>;
}
