"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import AccountNavigation from "@/components/account-navigation";

type Profile = { name: string; email: string; avatar: string | null; provider: string; createdAt: string };
const css = `
.nox-settings{--border:#252525;--muted:#969696;min-height:calc(100vh - 68px);width:min(900px,calc(100% - 40px));margin:auto;padding:42px 0 32px;color:#ededed;font-family:Arial,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,sans-serif}
.nox-settings *{box-sizing:border-box}.ns-heading{display:flex;justify-content:space-between;align-items:center;padding-bottom:30px;border-bottom:1px solid var(--border)}
.ns-kicker,.ns-caption,.ns-footer{color:#666;font:500 10px/1.5 "Geist Mono",Consolas,monospace;letter-spacing:1px}
.ns-heading h1{margin:12px 0 7px;font-size:30px;font-weight:650}.ns-heading p{margin:0;color:var(--muted);font-size:13px;line-height:1.8}
.ns-mark{width:48px;height:48px;display:grid;place-items:center;border:1px solid #303030;border-radius:12px;background:#0b0b0b;font:600 20px monospace}
.ns-panel{margin-top:17px;padding:24px 25px;border:1px solid var(--border);border-radius:9px;background:#090909}
.ns-panel-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:19px;border-bottom:1px solid #1d1d1d}
.ns-panel-head>div{display:flex;align-items:center;gap:12px}.ns-index{color:#686868;font:11px monospace}.ns-panel h2{margin:0;font-size:15px;font-weight:600}
.ns-profile{display:flex;align-items:center;gap:15px;padding:22px 0}.ns-avatar{width:66px;height:66px;display:grid;place-items:center;overflow:hidden;border:1px solid #333;border-radius:50%;background:#151515;color:#ddd;font-size:22px}.ns-avatar img{width:100%;height:100%;object-fit:cover}
.ns-identity{display:grid;gap:6px;min-width:0}.ns-identity strong{font-size:15px}.ns-identity span{color:var(--muted);font-size:12px;direction:ltr;text-align:right;overflow-wrap:anywhere}.ns-identity small{color:#777;font-size:11px}
.ns-form label{display:block;margin-bottom:9px;color:#c8c8c8;font-size:12px}.ns-input-row{display:flex;gap:9px}.ns-input-row input{height:43px;min-width:0;flex:1;padding:0 12px;border:1px solid #303030;border-radius:6px;outline:0;background:#050505;color:#ededed;font:13px Arial,sans-serif}.ns-input-row input:focus{border-color:#777}.ns-input-row button{height:43px;padding:0 17px;border:1px solid #ededed;border-radius:6px;background:#ededed;color:#080808;font-size:12px;font-weight:600;cursor:pointer}.ns-input-row button:disabled{opacity:.4;cursor:not-allowed}
.ns-help{display:flex;justify-content:space-between;gap:12px;margin-top:8px;color:#666;font-size:10px}.ns-feedback{margin:12px 0 0;font-size:12px}.ns-success{color:#75c995}.ns-error{color:#e18c8c}
.ns-detail{min-height:66px;display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:1px solid #1b1b1b}.ns-detail:last-child{border:0}.ns-detail>div{display:grid;gap:7px}.ns-detail span{color:var(--muted);font-size:11px}.ns-detail strong{font-size:12px;font-weight:500}.ns-tag{padding:5px 8px;border:1px solid #292929;border-radius:5px;color:#777;font-size:10px;white-space:nowrap}.ns-connected{color:#9ccea9!important}.ns-note{margin:14px 0 0;color:#707070;font-size:11px;line-height:1.9}.ns-footer{display:flex;justify-content:space-between;padding-top:24px;font-size:9px}
@media(max-width:600px){.nox-settings{width:calc(100% - 30px);padding-top:36px}.ns-heading h1{font-size:26px}.ns-heading p{max-width:270px;font-size:12px}.ns-mark{width:42px;height:42px}.ns-panel{padding:19px 16px;margin-top:13px}.ns-caption{font-size:8px;letter-spacing:.4px}.ns-input-row{flex-direction:column}.ns-input-row button{width:100%}.ns-footer{font-size:8px}}
`;

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [savedName, setSavedName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error || !user) { window.location.replace("/login?next=%2Fsettings"); return; }
        const meta = user.user_metadata ?? {};
        const displayName = typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : "";
        if (!active) return;
        setName(displayName); setSavedName(displayName);
        setProfile({
          name: displayName,
          email: user.email ?? "",
          avatar: typeof meta.avatar_url === "string" ? meta.avatar_url : typeof meta.picture === "string" ? meta.picture : null,
          provider: user.app_metadata?.provider ?? "حساب خارجي",
          createdAt: user.created_at,
        });
      } catch {
        if (active) setFeedback({ text: "تعذر تحميل بيانات الحساب. أعد تحميل الصفحة.", error: true });
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = name.trim();
    if (!value || value.length > 50 || value === savedName || saving) return;
    setSaving(true); setFeedback(null);
    try {
      const { error } = await getSupabaseBrowserClient().auth.updateUser({ data: { full_name: value } });
      if (error) throw error;
      setSavedName(value);
      setProfile(current => current ? { ...current, name: value } : current);
      setFeedback({ text: "تم تحديث اسم العرض.", error: false });
    } catch (cause) {
      setFeedback({ text: cause instanceof Error ? cause.message : "تعذر حفظ التغييرات.", error: true });
    } finally { setSaving(false); }
  }

  const provider = profile?.provider === "google" ? "Google" : profile?.provider === "github" ? "GitHub" : "حساب خارجي";
  const joined = profile ? new Intl.DateTimeFormat("ar", { year: "numeric", month: "long", day: "numeric" }).format(new Date(profile.createdAt)) : "—";
  const initial = (profile?.name || profile?.email || "N").slice(0, 1).toUpperCase();

  return <><AccountNavigation name={savedName || profile?.name || ""} email={profile?.email || ""} avatarUrl={profile?.avatar || null} /><main className="nox-settings" dir="rtl">
    <style>{css}</style>
    <header className="ns-heading"><div><span className="ns-kicker">ACCOUNT / PREFERENCES</span><h1>إعدادات الحساب</h1><p>إدارة بيانات حسابك الأساسية في Nox.</p></div><span className="ns-mark">N.</span></header>
    {loading ? <><section className="ns-panel"><div className="ns-panel-head"><div><span className="ns-index">01</span><h2>الملف الشخصي</h2></div></div><p style={{color:"#777",fontSize:12}}>جارٍ تحميل بيانات الحساب...</p></section></> : profile ? <>
      <section className="ns-panel"><div className="ns-panel-head"><div><span className="ns-index">01</span><h2>الملف الشخصي</h2></div><span className="ns-caption">PROFILE INFORMATION</span></div>
        <div className="ns-profile"><div className="ns-avatar">{profile.avatar ? <Image src={profile.avatar} alt="صورة الحساب" width={66} height={66} unoptimized referrerPolicy="no-referrer"/> : initial}</div><div className="ns-identity"><strong>{savedName || "لم يتم تحديد اسم"}</strong><span>{profile.email}</span><small>متصل عبر {provider}</small></div></div>
        <form className="ns-form" onSubmit={save}><label htmlFor="nox-display-name">اسم العرض</label><div className="ns-input-row"><input id="nox-display-name" value={name} onChange={e=>{setName(e.target.value);setFeedback(null)}} maxLength={50} placeholder="اكتب الاسم الذي يظهر داخل Nox" autoComplete="name"/><button type="submit" disabled={!name.trim() || name.trim()===savedName || saving}>{saving?"جارٍ الحفظ...":"حفظ التغييرات"}</button></div><div className="ns-help"><span>هذا الاسم خاص بواجهة Nox، حتى 50 حرفًا.</span><span>{name.length}/50</span></div>{feedback?<p className={`ns-feedback ${feedback.error?"ns-error":"ns-success"}`} role={feedback.error?"alert":"status"}>{feedback.text}</p>:null}</form>
      </section>
      <section className="ns-panel"><div className="ns-panel-head"><div><span className="ns-index">02</span><h2>بيانات تسجيل الدخول</h2></div><span className="ns-caption">SIGN-IN DETAILS</span></div>
        <div className="ns-detail"><div><span>البريد الإلكتروني</span><strong dir="ltr">{profile.email || "غير متاح"}</strong></div><span className="ns-tag">للقراءة فقط</span></div>
        <div className="ns-detail"><div><span>مزود تسجيل الدخول</span><strong>{provider}</strong></div><span className="ns-connected">● متصل</span></div>
        <p className="ns-note">تغيير البريد أو كلمة المرور يتم من مزود الحساب نفسه، وليس من هذه الصفحة.</p>
      </section>
      <section className="ns-panel"><div className="ns-panel-head"><div><span className="ns-index">03</span><h2>معلومات الحساب</h2></div><span className="ns-caption">ACCOUNT DETAILS</span></div>
        <div className="ns-detail"><div><span>تاريخ إنشاء الحساب</span><strong>{joined}</strong></div><span className="ns-tag">تاريخ الحساب</span></div>
      </section>
    </> : <section className="ns-panel"><p style={{color:"#aaa",fontSize:13}}>لم نتمكن من قراءة بيانات الحساب.</p></section>}
    <footer className="ns-footer"><span>NOX ACCOUNT SETTINGS</span><span>© 2026 Bmg, Inc.</span></footer>
  </main></>;
}
