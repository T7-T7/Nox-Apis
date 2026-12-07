"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Status = { required: boolean; email_verified?: boolean; mfa_verified?: boolean; organization_created?: boolean; completed?: boolean };
const css = `
.onboard{min-height:100svh;display:grid;place-items:center;padding:clamp(18px,4vw,48px) 16px;background:#000;color:#ededed;direction:rtl}
.onboard-card{width:min(560px,100%);padding:clamp(22px,4vw,34px);border:1px solid #252525;border-radius:18px;background:linear-gradient(155deg,#0d0d0d 0%,#080808 72%);box-shadow:0 24px 80px #0009}
.onboard-brand{display:flex;align-items:center;gap:11px;margin-bottom:34px}.onboard-mark{width:42px;height:42px;display:grid;place-items:center;border:1px solid #393939;border-radius:12px;background:#111;font-size:12px;font-weight:800;letter-spacing:-.7px;box-shadow:inset 0 1px #ffffff0a}.onboard-brand strong{display:block;font-size:11px;letter-spacing:.65px}.onboard-brand span{display:block;margin-top:5px;color:#777;font-size:9px;letter-spacing:1.4px}
.onboard h1{margin:0;font-size:clamp(22px,4vw,26px);font-weight:680;letter-spacing:-.65px}.onboard-sub{max-width:430px;margin:10px 0 26px;color:#929292;font-size:12px;line-height:1.9}
.onboard-steps{display:grid;gap:9px;margin:0 0 22px}.onboard-step{position:relative;display:flex;align-items:center;gap:13px;min-height:68px;padding:13px 14px;border:1px solid #242424;border-radius:12px;background:#0a0a0a;transition:border-color .2s,background .2s,transform .2s}.onboard-step.current{border-color:#666;background:linear-gradient(105deg,#151515,#0d0d0d);box-shadow:inset -2px 0 #ededed}.onboard-step.done{border-color:#303030;background:#0b0b0b}.onboard-number{width:31px;height:31px;display:grid;place-items:center;flex:0 0 auto;border:1px solid #3b3b3b;border-radius:10px;background:#111;color:#aaa;font-size:11px;font-weight:650}.onboard-step.current .onboard-number{border-color:#777;background:#ededed;color:#080808}.onboard-step.done .onboard-number{border-color:#ededed;background:#ededed;color:#080808;font-size:13px}.onboard-step strong{display:block;font-size:12px;font-weight:620;color:#e8e8e8}.onboard-step small{display:block;margin-top:5px;color:#818181;font-size:10px;line-height:1.6}
.onboard-panel{padding:21px;border:1px solid #292929;border-radius:14px;background:#080808;box-shadow:inset 0 1px #ffffff05}.onboard-panel h2{margin:0 0 8px;font-size:15px;font-weight:650;letter-spacing:-.2px}.onboard-panel p{margin:0 0 18px;color:#999;font-size:11px;line-height:1.9}
.onboard-field{display:grid;gap:8px;margin:14px 0}.onboard-field label{color:#c4c4c4;font-size:11px;font-weight:550}.onboard-field input,.onboard-field select{width:100%;height:46px;padding:0 13px;border:1px solid #333;border-radius:9px;outline:none;background:#050505;color:#eee;font:12px Arial,sans-serif;transition:border-color .18s,box-shadow .18s}.onboard-field input:focus,.onboard-field select:focus{border-color:#888;box-shadow:0 0 0 3px #ffffff0b}.onboard-field input::placeholder{color:#555}
.onboard-btn{width:100%;min-height:45px;margin-top:9px;border:1px solid #ededed;border-radius:9px;background:#ededed;color:#080808;font-size:11px;font-weight:700;cursor:pointer;transition:background .18s,transform .18s,opacity .18s}.onboard-btn:hover:not(:disabled){background:#fff;transform:translateY(-1px)}.onboard-btn:disabled{opacity:.45;cursor:not-allowed}.onboard-secondary{width:100%;min-height:41px;margin-top:9px;border:1px solid #343434;border-radius:9px;background:#111;color:#ddd;font-size:10px;cursor:pointer;transition:border-color .18s}.onboard-secondary:hover:not(:disabled){border-color:#666}.onboard-secondary:disabled{opacity:.5;cursor:not-allowed}
.onboard-error{margin:14px 0 0!important;padding:11px 12px;border:1px solid #593737;border-radius:9px;background:#170d0d;color:#e4aaaa!important;font-size:11px!important;line-height:1.8}
.onboard-qr{display:grid;justify-items:center;gap:13px;margin:17px 0;padding:18px;border:1px solid #303030;border-radius:12px;background:#fff;color:#111}.onboard-qr img{width:190px;height:190px;object-fit:contain}.onboard-secret{max-width:100%;overflow-wrap:anywhere;color:#333;font:10px monospace;text-align:center;user-select:all}.onboard-code{direction:ltr;text-align:center;letter-spacing:9px;font-size:21px!important;font-weight:650!important}
.onboard-loading{height:240px;border:1px solid #222;border-radius:14px;background:linear-gradient(90deg,#090909 25%,#171717 45%,#090909 65%);background-size:220% 100%;animation:onboardShimmer 1.4s infinite}@keyframes onboardShimmer{to{background-position-x:-220%}}
@media(max-width:480px){.onboard{padding:14px 12px}.onboard-card{padding:21px 17px;border-radius:15px}.onboard-brand{margin-bottom:29px}.onboard h1{font-size:22px}.onboard-sub{font-size:11px;margin-bottom:22px}.onboard-step{min-height:64px;padding:11px}.onboard-step small{font-size:9px}.onboard-panel{padding:17px}.onboard-qr img{width:176px;height:176px}}
@media(prefers-reduced-motion:reduce){.onboard-step,.onboard-btn,.onboard-secondary{transition:none}.onboard-loading{animation:none}}
`;


export default function OnboardingPage() {
  const router = useRouter();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [status,setStatus] = useState<Status|null>(null);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [code,setCode] = useState("");
  const [sent,setSent] = useState(false);
  const [factorId,setFactorId] = useState("");
  const [qr,setQr] = useState("");
  const [secret,setSecret] = useState("");
  const [totpCode,setTotpCode] = useState("");
  const [orgName,setOrgName] = useState("");
  const [orgKind,setOrgKind] = useState<"organization"|"company">("organization");
  const [hasUnverified,setHasUnverified] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const { data:{user}, error:userError } = await supabase.auth.getUser();
    if(userError || !user){ window.location.replace("/login?next=%2Fonboarding"); return; }
    const { data, error:statusError } = await supabase.rpc("bmg_get_onboarding_status");
    if(statusError){setError("تعذر تحميل حالة التسجيل. أعد المحاولة.");setLoading(false);return;}
    const next = data as Status;
    if(!next.required || next.completed){router.replace("/dashboard");return;}
    setStatus(next);
    if(next.mfa_verified){await fetch("/api/onboarding/mfa/confirm",{method:"POST"});}
    const {data:factors}=await supabase.auth.mfa.listFactors();
    const unverified=factors?.totp?.find(f=>String(f.status)==="unverified");
    setHasUnverified(Boolean(unverified));
    setFactorId(unverified?.id || "");
    setLoading(false);
  },[router,supabase]);

  useEffect(()=>{void load();},[load]);

  async function sendCode(){
    setBusy(true);setError("");
    try{const response=await fetch("/api/onboarding/email/send",{method:"POST"});const result=await response.json();if(!response.ok)throw new Error(result.error||"تعذر إرسال الرمز.");setSent(true);}
    catch(e){setError(e instanceof Error?e.message:"تعذر إرسال الرمز.");}
    finally{setBusy(false);}
  }
  async function verifyEmail(){
    setBusy(true);setError("");
    try{const response=await fetch("/api/onboarding/email/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})});const result=await response.json();if(!response.ok)throw new Error(result.error||"الرمز غير صحيح.");setStatus(s=>s?{...s,email_verified:true}:s);setCode("");}
    catch(e){setError(e instanceof Error?e.message:"تعذر التحقق.");}
    finally{setBusy(false);}
  }
  async function enroll(){
    setBusy(true);setError("");
    try{
      if(factorId && hasUnverified){await supabase.auth.mfa.unenroll({factorId});setFactorId("");}
      const {data,error:e}=await supabase.auth.mfa.enroll({factorType:"totp",friendlyName:"Nox Authenticator"});
      if(e||!data)throw e||new Error("تعذر إنشاء عامل المصادقة.");
      setFactorId(data.id);setHasUnverified(true);setSecret(data.totp.secret);
      const qrCode=data.totp.qr_code;
      setQr(qrCode.startsWith("data:")?qrCode:`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrCode)}`);
    }catch(e){setError(e instanceof Error?e.message:"تعذر إعداد تطبيق المصادقة.");}
    finally{setBusy(false);}
  }
  async function verifyTotp(){
    if(!factorId){setError("أنشئ إعداد تطبيق المصادقة أولًا.");return;}
    setBusy(true);setError("");
    try{
      const {data:challenge,error:challengeError}=await supabase.auth.mfa.challenge({factorId});
      if(challengeError||!challenge)throw challengeError||new Error("تعذر بدء التحقق.");
      const {error:verifyError}=await supabase.auth.mfa.verify({factorId,challengeId:challenge.id,code:totpCode.trim()});
      if(verifyError)throw verifyError;
      await supabase.auth.refreshSession();
      const response=await fetch("/api/onboarding/mfa/confirm",{method:"POST"});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"لم يتم تأكيد المصادقة.");
      setStatus(s=>s?{...s,mfa_verified:true}:s);setQr("");setSecret("");setTotpCode("");setHasUnverified(false);
    }catch(e){setError(e instanceof Error?e.message:"رمز تطبيق المصادقة غير صحيح.");}
    finally{setBusy(false);}
  }
  async function createOrganization(){
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/onboarding/organization",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:orgName,kind:orgKind})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"تعذر إنشاء المؤسسة.");
      setStatus(s=>s?{...s,organization_created:true,completed:true}:s);
      router.replace("/dashboard");
    }catch(e){setError(e instanceof Error?e.message:"تعذر إنشاء المؤسسة.");}
    finally{setBusy(false);}
  }

  const current = !status?.email_verified ? 1 : !status?.mfa_verified ? 2 : 3;
  const steps=[{title:"تأكيد البريد الإلكتروني",desc:"إدخال رمز التحقق المرسل إلى بريد الحساب",done:Boolean(status?.email_verified)},{title:"المصادقة الثنائية",desc:"ربط تطبيق Authenticator والتحقق من الرمز",done:Boolean(status?.mfa_verified)},{title:"إنشاء المؤسسة",desc:"تحديد اسم المؤسسة أو الشركة",done:Boolean(status?.organization_created)}];

  return <><style>{css}</style><main className="onboard"><section className="onboard-card">
    <div className="onboard-brand"><div className="onboard-mark">NOX</div><div><strong>NEXUS OF XPERIENCE</strong><span>ACCOUNT SETUP</span></div></div>
    <h1>إكمال إعداد حسابك</h1><p className="onboard-sub">أكمل الخطوات التالية لتفعيل حسابك والوصول إلى منصة Nox. لا يمكن تخطي أي خطوة.</p>
    {loading?<div className="onboard-loading"/>:<>
      <div className="onboard-steps">{steps.map((step,index)=><div className={`onboard-step ${current===index+1?"current":""} ${step.done?"done":""}`} key={step.title}><span className="onboard-number">{step.done?"✓":index+1}</span><div><strong>{step.title}</strong><small>{step.desc}</small></div></div>)}</div>
      <section className="onboard-panel">
        {current===1?<><h2>تأكيد ملكية البريد</h2><p>سنرسل رمزًا مكوّنًا من 6 أرقام إلى بريد الحساب. صلاحية الرمز 10 دقائق ويُستخدم مرة واحدة.</p>
          {!sent?<button className="onboard-btn" disabled={busy} onClick={sendCode}>{busy?"جارٍ الإرسال…":"إرسال رمز التحقق"}</button>:<><div className="onboard-field"><label htmlFor="email-code">رمز التحقق</label><input id="email-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="000000"/></div><button className="onboard-btn" disabled={busy||code.length!==6} onClick={verifyEmail}>{busy?"جارٍ التحقق…":"تأكيد البريد"}</button><button className="onboard-secondary" disabled={busy} onClick={sendCode}>إعادة إرسال الرمز</button></>}
        </>:null}
        {current===2?<><h2>إعداد تطبيق المصادقة</h2><p>استخدم Google Authenticator أو أي تطبيق يدعم TOTP. امسح رمز QR ثم أدخل الرمز الظاهر في التطبيق.</p>
          {!qr?<><button className="onboard-btn" disabled={busy} onClick={enroll}>{busy?"جارٍ التجهيز…":hasUnverified?"إعادة إعداد تطبيق المصادقة":"إعداد Authenticator"}</button></>:<><div className="onboard-qr"><img src={qr} alt="رمز QR لإعداد تطبيق المصادقة"/><div className="onboard-secret">{secret}</div></div><div className="onboard-field"><label htmlFor="totp-code">رمز التطبيق</label><input id="totp-code" className="onboard-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={totpCode} onChange={e=>setTotpCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="000000"/></div><button className="onboard-btn" disabled={busy||totpCode.length!==6} onClick={verifyTotp}>{busy?"جارٍ التحقق…":"تأكيد المصادقة الثنائية"}</button></>}
        </>:null}
        {current===3?<><h2>إنشاء مؤسستك الأولى</h2><p>سيتم تسجيلك مالكًا للمؤسسة، وسيُنشأ المشروع الافتراضي تلقائيًا. يمكنك إضافة مشاريع أخرى لاحقًا.</p>
          <div className="onboard-field"><label htmlFor="org-name">اسم المؤسسة</label><input id="org-name" maxLength={100} value={orgName} onChange={e=>setOrgName(e.target.value)} placeholder="مثال: Bmg"/></div>
          <div className="onboard-field"><label htmlFor="org-kind">نوع الكيان</label><select id="org-kind" value={orgKind} onChange={e=>setOrgKind(e.target.value as "organization"|"company")}><option value="organization">مؤسسة</option><option value="company">شركة</option></select></div>
          <button className="onboard-btn" disabled={busy||orgName.trim().length<2} onClick={createOrganization}>{busy?"جارٍ إنشاء المؤسسة…":"إنشاء المؤسسة وإكمال التسجيل"}</button>
        </>:null}
        {error?<p className="onboard-error" role="alert">{error}</p>:null}
      </section>
    </>}
  </section></main></>;
}
