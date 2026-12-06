"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import AccountNavigation from "@/components/account-navigation";

type Profile = { name: string; email: string; avatar: string | null; provider: string; createdAt: string };
const css = `
.nox-settings{--border:#2b2b2b;--muted:#999;min-height:calc(100vh - 68px);width:min(980px,calc(100% - 64px));margin:auto;padding:38px 0 34px;color:#ededed;font-family:Arial,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,sans-serif}
.nox-settings *{box-sizing:border-box}.ns-heading{display:flex;justify-content:space-between;align-items:center;padding:0 0 28px;border-bottom:1px solid var(--border)}
.ns-kicker,.ns-caption,.ns-footer{color:#777;font:500 10px/1.5 "Geist Mono",Consolas,monospace;letter-spacing:1px}
.ns-heading h1{margin:12px 0 8px;font-size:32px;font-weight:700;letter-spacing:-.4px}.ns-heading p{margin:0;color:var(--muted);font-size:13px;line-height:1.9}
.ns-mark{width:54px;height:54px;display:grid;place-items:center;border:1px solid #414141;border-radius:15px;background:linear-gradient(145deg,#171717,#090909);font:650 21px monospace}
.ns-panel{margin-top:16px;padding:25px 26px;border:1px solid var(--border);border-radius:14px;background:linear-gradient(145deg,#101010,#090909);box-shadow:0 10px 30px #00000018}
.ns-panel-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:19px;border-bottom:1px solid #252525}
.ns-panel-head>div{display:flex;align-items:center;gap:12px}.ns-index{width:27px;height:27px;display:grid;place-items:center;border:1px solid #333;border-radius:8px;background:#151515;color:#aaa;font:10px monospace}.ns-panel h2{margin:0;font-size:15px;font-weight:650}
.ns-profile{display:flex;align-items:center;gap:16px;padding:23px 0}.ns-avatar{width:72px;height:72px;display:grid;place-items:center;overflow:hidden;border:1px solid #555;border-radius:50%;background:#171717;color:#eee;font-size:22px;box-shadow:inset 0 0 0 4px #0b0b0b}.ns-avatar img{width:100%;height:100%;object-fit:cover}
.ns-identity{display:grid;gap:7px;min-width:0}.ns-identity strong{font-size:15px}.ns-identity span{color:var(--muted);font-size:12px;direction:ltr;text-align:right;overflow-wrap:anywhere}.ns-identity small{color:#888;font-size:11px}
.ns-form label{display:block;margin-bottom:10px;color:#d0d0d0;font-size:12px}.ns-input-row{display:flex;gap:10px}.ns-input-row input{height:46px;min-width:0;flex:1;padding:0 14px;border:1px solid #383838;border-radius:9px;outline:0;background:#050505;color:#ededed;font:13px Arial,sans-serif;transition:border-color .18s,background .18s}.ns-input-row input:focus{border-color:#858585;background:#090909}.ns-input-row input::placeholder{color:#666}.ns-input-row button{min-height:46px;padding:0 19px;border:1px solid #ededed;border-radius:9px;background:#ededed;color:#080808;font-size:12px;font-weight:700;cursor:pointer;transition:background .18s,color .18s,border-color .18s}.ns-input-row button:hover:not(:disabled){border-color:#fff;background:#fff}.ns-input-row button:disabled{opacity:.42;cursor:not-allowed}
.ns-help{display:flex;justify-content:space-between;gap:12px;margin-top:9px;color:#777;font-size:10px}.ns-feedback{margin:13px 0 0;font-size:12px}.ns-success{color:#9bd4aa}.ns-error{color:#e18c8c}
.ns-detail{min-height:72px;display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:1px solid #222}.ns-detail:last-child{border:0}.ns-detail>div{display:grid;gap:8px}.ns-detail span{color:var(--muted);font-size:11px}.ns-detail strong{font-size:12px;font-weight:550}.ns-tag{padding:6px 10px;border:1px solid #333;border-radius:999px;background:#111;color:#999;font-size:10px;white-space:nowrap}.ns-connected{color:#a6d6b1!important}.ns-note{margin:15px 0 0;padding:12px 14px;border:1px solid #292929;border-radius:9px;background:#0b0b0b;color:#888;font-size:11px;line-height:1.9}.ns-footer{display:flex;justify-content:space-between;padding-top:25px;font-size:9px}
@media(max-width:600px){.nox-settings{width:calc(100% - 32px);padding-top:27px}.ns-heading{padding-bottom:22px}.ns-heading h1{font-size:27px}.ns-heading p{max-width:260px;font-size:12px}.ns-mark{width:46px;height:46px;border-radius:12px}.ns-panel{padding:19px 16px;margin-top:12px;border-radius:12px}.ns-caption{font-size:8px;letter-spacing:.4px}.ns-panel-head{align-items:flex-start}.ns-profile{gap:13px;padding:19px 0}.ns-avatar{width:60px;height:60px}.ns-input-row{flex-direction:column}.ns-input-row button{width:100%}.ns-detail{min-height:68px}.ns-footer{font-size:8px}}
@media(prefers-reduced-motion:reduce){.ns-input-row input,.ns-input-row button{transition:none}}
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
