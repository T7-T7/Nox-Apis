"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import AccountNavigation from "@/components/account-navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type ApiKey = { id: string; label: string; created_at: string; last_used_at: string | null; expires_at: string | null; revoked_at: string | null };
type OrganizationChoice = { id: string; name: string; kind: "organization" | "company" };
type ProjectChoice = { id: string; organization_id: string; name: string; slug: string };
type Account = { name: string; email: string; avatar: string | null };

const css = ".nox-keys{width:min(1040px,calc(100% - 56px));margin:0 auto;padding:34px 0 70px;color:#ededed;direction:rtl}\n.nk-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:20px;margin-bottom:23px}.nk-eyebrow{display:block;margin-bottom:8px;color:#858585;font-size:10px;letter-spacing:.5px}.nk-heading h2{margin:0;font-size:25px;font-weight:650}.nk-heading p{margin:9px 0 0;color:#929292;font-size:12px;line-height:1.9}\n.nk-primary{min-height:42px;display:inline-flex;align-items:center;justify-content:center;gap:9px;padding:0 16px;border:1px solid #ededed;border-radius:9px;background:#ededed;color:#080808;-webkit-text-fill-color:#080808;font-size:12px;font-weight:650;white-space:nowrap;cursor:pointer}.nk-primary:hover{background:#fff}.nk-primary:disabled{opacity:.5;cursor:not-allowed}.nk-primary svg,.nk-secondary svg,.nk-danger svg{width:15px;height:15px}\n.nk-list-panel{overflow:hidden;border:1px solid #292929;border-radius:11px;background:#080808}.nk-list-head{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:17px 19px;border-bottom:1px solid #242424}.nk-list-head strong{font-size:13px;font-weight:600}.nk-list-head span{color:#858585;font-size:10px}.nk-key-row{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(120px,.8fr) minmax(115px,.7fr) auto;align-items:center;gap:16px;padding:17px 19px;border-bottom:1px solid #202020}.nk-key-row:last-child{border-bottom:0}.nk-key-main{display:grid;gap:7px;min-width:0}.nk-key-title{display:flex;align-items:center;gap:8px;min-width:0}.nk-key-title strong{overflow:hidden;color:#e9e9e9;font-size:12px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}.nk-key-meta{display:grid;gap:6px;min-width:0}.nk-key-meta span{color:#777;font-size:10px}.nk-key-meta strong{overflow-wrap:anywhere;color:#c9c9c9;font-size:10px;font-weight:500}.nk-status{width:max-content;padding:5px 8px;border:1px solid #344a39;border-radius:999px;color:#a6d6b1;font-size:9px;white-space:nowrap}.nk-status.expired{border-color:#51413a;color:#c7a58e}.nk-status.revoked{border-color:#503838;color:#d29b9b}.nk-row-actions{display:flex;align-items:center;gap:7px}.nk-icon-button{width:34px;height:34px;display:grid;place-items:center;border:1px solid #333;border-radius:8px;background:#0d0d0d;color:#aaa;cursor:pointer}.nk-icon-button:hover{border-color:#777;color:#fff;background:#151515}.nk-icon-button.danger:hover{border-color:#754747;color:#e3a0a0}.nk-icon-button svg{width:15px;height:15px}\n.nk-empty{display:grid;justify-items:center;gap:10px;padding:52px 20px;text-align:center}.nk-empty-icon{width:49px;height:49px;display:grid;place-items:center;border:1px solid #343434;border-radius:13px;background:#111;color:#aaa}.nk-empty-icon svg{width:22px;height:22px}.nk-empty strong{font-size:13px;font-weight:600}.nk-empty p{max-width:340px;margin:0;color:#888;font-size:11px;line-height:1.9}.nk-loading{display:grid;gap:10px;padding:20px}.nk-skeleton{height:58px;border-radius:8px;background:linear-gradient(90deg,#101010 25%,#1a1a1a 45%,#101010 65%);background-size:220% 100%;animation:nkShimmer 1.5s infinite}@keyframes nkShimmer{to{background-position-x:-220%}}.nk-note{display:flex;align-items:flex-start;gap:9px;margin:15px 1px 0;color:#858585;font-size:10px;line-height:1.9}.nk-note svg{width:15px;height:15px;flex:0 0 auto;margin-top:1px;color:#aaa}.nk-error{margin:14px 0 0;padding:11px 13px;border:1px solid #543939;border-radius:8px;background:#160d0d;color:#e2aaaa;font-size:11px;line-height:1.8}\n.nk-overlay{position:fixed;inset:0;z-index:120;display:grid;place-items:center;padding:18px;background:#000b;backdrop-filter:blur(5px)}.nk-dialog{width:min(460px,100%);max-height:min(90vh,720px);overflow:auto;padding:22px;border:1px solid #383838;border-radius:13px;background:#090909;box-shadow:0 24px 80px #000c}.nk-dialog-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:17px}.nk-dialog-head h3{margin:0;font-size:16px;font-weight:650}.nk-close{width:32px;height:32px;display:grid;place-items:center;border:1px solid #333;border-radius:8px;background:#111;color:#aaa;cursor:pointer}.nk-close svg{width:16px;height:16px}.nk-field{display:grid;gap:8px;margin-top:15px}.nk-field label{color:#c6c6c6;font-size:11px}.nk-field input,.nk-field select{width:100%;height:43px;padding:0 12px;border:1px solid #393939;border-radius:8px;outline:0;background:#050505;color:#eee;font:12px Arial,sans-serif}.nk-field input:focus,.nk-field select:focus{border-color:#888}.nk-dialog-actions{display:flex;justify-content:flex-start;gap:9px;margin-top:20px}.nk-secondary,.nk-danger{min-height:40px;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:0 14px;border:1px solid #383838;border-radius:8px;background:#111;color:#ddd;font-size:11px;cursor:pointer}.nk-secondary:hover{border-color:#777}.nk-danger{border-color:#694040;color:#e0a4a4}.nk-danger:hover{background:#1a1010}.nk-secret{display:grid;gap:12px;margin-top:12px;padding:14px;border:1px solid #4b4b36;border-radius:9px;background:#12120d}.nk-secret strong{color:#e5dca8;font-size:11px}.nk-secret code{display:block;overflow-wrap:anywhere;padding:10px;border:1px solid #37372a;border-radius:7px;background:#090909;color:#eee;font:11px/1.8 ui-monospace,monospace;text-align:left;direction:ltr;user-select:all}.nk-secret p{margin:0;color:#aaa;font-size:10px;line-height:1.8}.nk-copy{min-height:38px;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:0 12px;border:1px solid #555;border-radius:8px;background:#1a1a1a;color:#eee;font-size:11px;cursor:pointer}.nk-copy svg{width:14px;height:14px}.nk-dialog-error{margin-top:12px;color:#e2a0a0;font-size:10px;line-height:1.8}\n@media(max-width:760px){.nox-keys{width:calc(100% - 30px);padding-top:24px}.nk-heading{align-items:flex-start;flex-direction:column}.nk-heading h2{font-size:23px}.nk-primary{min-height:40px}.nk-key-row{grid-template-columns:minmax(0,1fr) auto;gap:12px;padding:15px}.nk-key-main{grid-column:1}.nk-key-meta{grid-column:1;display:flex;flex-wrap:wrap;gap:6px 14px}.nk-row-actions{grid-column:2;grid-row:1 / span 2}.nk-key-meta span{font-size:9px}.nk-key-meta strong{font-size:9px}.nk-list-head{padding:15px}.nk-dialog{padding:18px}}@media(max-width:420px){.nk-key-meta{display:grid;grid-template-columns:1fr 1fr}.nk-list-head span{font-size:9px}}@media(prefers-reduced-motion:reduce){.nk-skeleton{animation:none}}";


function readableApiError(message: string) {
  const value = (message || "").toLowerCase();
  if (value.includes("two-factor authentication required")) return "يلزم تفعيل المصادقة الثنائية من إعدادات أمان الحساب قبل إدارة المفاتيح.";
  if (value.includes("recent authenticator verification required")) return "يلزم إعادة تأكيد هويتك باستخدام تطبيق المصادقة. يجب أن يكون التأكيد خلال آخر ساعتين.";
  if (value.includes("api key limit reached")) return "وصلت إلى الحد الأقصى لعدد المفاتيح المسموح به في باقتك الحالية.";
  if (value.includes("project key creation permission required")) return "لا تملك صلاحية إنشاء مفتاح في هذا المشروع.";
  if (value.includes("organization membership required")) return "لم تعد لديك عضوية في المؤسسة المحددة.";
  if (value.includes("account is suspended")) return "الحساب موقوف حاليًا، لذلك لا يمكن إدارة مفاتيح API.";
  if (value.includes("invalid key")) return "تعذر إنشاء مفتاح صالح. حاول مرة أخرى.";
  return "تعذر تنفيذ العملية حاليًا. حاول مرة أخرى، وإذا استمرت المشكلة تواصل مع الدعم.";
}

function makeApiKey() {
  const bytes = new Uint8Array(26);
  crypto.getRandomValues(bytes);
  return "nox_" + Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
}
function formatDate(value: string | null | undefined) {
  if (!value) return "لم يُستخدم بعد";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
}
function getExpiry(days: string) {
  if (days === "never") return undefined;
  const date = new Date();
  date.setDate(date.getDate() + Number(days));
  return date.toISOString();
}

export default function ApiKeysPage() {
  const [account, setAccount] = useState<Account>({ name: "", email: "", avatar: null });
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationChoice[]>([]);
  const [projects, setProjects] = useState<ProjectChoice[]>([]);
  const [selectedOrganizationId, setSelectedOrganizationId] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [dialog, setDialog] = useState<"create" | "delete" | "edit" | null>(null);
  const [selected, setSelected] = useState<ApiKey | null>(null);
  const [label, setLabel] = useState("");
  const [expiry, setExpiry] = useState("never");
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [newSecret, setNewSecret] = useState("");
  const [copied, setCopied] = useState(false);
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);

  const loadKeys = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const { data, error } = await supabase.rpc("bmg_list_api_keys");
    if (error) { setLoadError(readableApiError(error.message)); setKeys([]); }
    else setKeys((data ?? []) as ApiKey[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) { window.location.replace("/login?next=%2Fkeys"); return; }
      const meta = user.user_metadata ?? {};
      if (!active) return;
      setAccount({
        name: (typeof meta.full_name === "string" && meta.full_name) || (typeof meta.name === "string" && meta.name) || user.email?.split("@")[0] || "مستخدم Nox",
        email: user.email ?? "",
        avatar: typeof meta.avatar_url === "string" ? meta.avatar_url : typeof meta.picture === "string" ? meta.picture : null,
      });
      const [orgResult, projectResult] = await Promise.all([
        supabase.from("organizations").select("id,name,kind").is("archived_at", null).order("created_at", { ascending: true }),
        supabase.from("projects").select("id,organization_id,name,slug").order("created_at", { ascending: true }),
      ]);
      if (!active) return;
      if (!orgResult.error && !projectResult.error) {
        const orgRows = (orgResult.data ?? []) as OrganizationChoice[];
        const projectRows = (projectResult.data ?? []) as ProjectChoice[];
        setOrganizations(orgRows);
        setProjects(projectRows);
        const firstOrg = orgRows[0];
        const firstProject = firstOrg ? projectRows.find(project => project.organization_id === firstOrg.id) : undefined;
        setSelectedOrganizationId(firstOrg?.id ?? "");
        setSelectedProjectId(firstProject?.id ?? "");
      } else {
        setLoadError("تعذر تحميل المؤسسات والمشاريع المتاحة. حدّث الصفحة ثم حاول مرة أخرى.");
      }
      await loadKeys();
    })();
    return () => { active = false; };
  }, [loadKeys, supabase]);

  function openCreate() {
    setLabel(""); setExpiry("never"); setDialogError(""); setNewSecret(""); setCopied(false);
    const firstOrg = organizations[0];
    const firstProject = firstOrg ? projects.find(project => project.organization_id === firstOrg.id) : undefined;
    setSelectedOrganizationId(firstOrg?.id ?? "");
    setSelectedProjectId(firstProject?.id ?? "");
    setDialog("create");
  }
  function openEdit(key: ApiKey) {
    setSelected(key); setLabel(key.label); setDialogError(""); setDialog("edit");
  }
  async function createKey(event: FormEvent) {
    event.preventDefault();
    if (!label.trim()) { setDialogError("اكتب اسمًا واضحًا للمفتاح."); return; }
    if (!selectedOrganizationId || !selectedProjectId || !projects.some(project => project.id === selectedProjectId && project.organization_id === selectedOrganizationId)) { setDialogError("اختر مؤسسة ومشروعًا صالحين قبل إنشاء المفتاح."); return; }
    setBusy(true); setDialogError("");
    const secret = makeApiKey();
    const expiration = getExpiry(expiry);
    const { error } = await supabase.rpc("bmg_create_api_key", {
      p_key: secret, p_label: label.trim(), p_project_id: selectedProjectId, ...(expiration ? { p_expires_at: expiration } : {}),
    });
    setBusy(false);
    if (error) { setDialogError(readableApiError(error.message)); return; }
    setNewSecret(secret);
    await loadKeys();
  }
  async function updateKey(event: FormEvent) {
    event.preventDefault();
    if (!selected || !label.trim()) return;
    setBusy(true); setDialogError("");
    const { error } = await supabase.rpc("bmg_update_api_key", {
      p_id: selected.id, p_label: label.trim(), ...(selected.expires_at ? { p_expires_at: selected.expires_at } : {}),
    });
    setBusy(false);
    if (error) { setDialogError(readableApiError(error.message)); return; }
    setDialog(null); setSelected(null); await loadKeys();
  }
  async function deleteKey() {
    if (!selected) return;
    setBusy(true); setDialogError("");
    const { error } = await supabase.rpc("bmg_delete_api_key", { p_id: selected.id });
    setBusy(false);
    if (error) { setDialogError(readableApiError(error.message)); return; }
    setKeys(current => current.filter(key => key.id !== selected.id));
    setDialog(null); setSelected(null);
  }
  async function copySecret() {
    try { await navigator.clipboard.writeText(newSecret); setCopied(true); }
    catch { setDialogError("تعذر النسخ تلقائيًا. حدّد المفتاح وانسخه يدويًا."); }
  }

  return <>
    <AccountNavigation title="مفاتيح API" name={account.name} email={account.email} avatarUrl={account.avatar} />
    <style>{css}</style>
    <main className="nox-keys">
      <section className="nk-heading"><div><span className="nk-eyebrow">إدارة الوصول · API ACCESS</span><h2>مفاتيح API</h2><p>أنشئ مفاتيح الوصول الخاصة بك، وتابع استخدامها، واحذف المفاتيح التي لم تعد تحتاج إليها.</p></div><button className="nk-primary" type="button" onClick={openCreate}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>إنشاء مفتاح جديد</button></section>
      <section className="nk-list-panel">
        <div className="nk-list-head"><strong>كل المفاتيح</strong><span>{loading ? "جارٍ التحميل" : keys.length + " مفتاح"}</span></div>
        {loading ? <div className="nk-loading"><div className="nk-skeleton"/><div className="nk-skeleton"/><div className="nk-skeleton"/></div> :
          keys.length === 0 ? <div className="nk-empty"><span className="nk-empty-icon"><svg viewBox="0 0 24 24" fill="none"><path d="M7.5 14.5a5 5 0 1 1 3.8 1.7L9 18.5H7v2H4v-3l4.1-4.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></span><strong>لا توجد مفاتيح API حتى الآن</strong><p>أنشئ أول مفتاح للوصول إلى خدمات Nox من تطبيقاتك ومشروعاتك.</p></div> :
          keys.map(key => {
            const expired = !!key.expires_at && new Date(key.expires_at).getTime() <= Date.now();
            const revoked = !!key.revoked_at;
            const status = revoked ? "معطّل" : expired ? "منتهي" : "نشط";
            return <article className="nk-key-row" key={key.id}>
              <div className="nk-key-main"><div className="nk-key-title"><strong>{key.label}</strong><span className={"nk-status " + (revoked ? "revoked" : expired ? "expired" : "")}>{status}</span></div></div>
              <div className="nk-key-meta"><span>تاريخ الإنشاء <strong>{formatDate(key.created_at)}</strong></span><span>آخر استخدام <strong>{formatDate(key.last_used_at)}</strong></span></div>
              <div className="nk-key-meta"><span>تاريخ الانتهاء</span><strong>{key.expires_at ? formatDate(key.expires_at) : "بدون انتهاء"}</strong></div>
              <div className="nk-row-actions">
                <button className="nk-icon-button" type="button" title="تعديل الاسم" aria-label={"تعديل " + key.label} onClick={() => openEdit(key)}><svg viewBox="0 0 24 24" fill="none"><path d="m14 6 4 4M4 20l4.5-1 10.7-10.7a2.1 2.1 0 0 0-3-3L5.5 16 4 20Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
                <button className="nk-icon-button danger" type="button" title="حذف المفتاح" aria-label={"حذف " + key.label} onClick={() => { setSelected(key); setDialogError(""); setDialog("delete"); }}><svg viewBox="0 0 24 24" fill="none"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
              </div>
            </article>;
          })
        }
      </section>
      {loadError ? <p className="nk-error" role="alert">{loadError}</p> : null}
      <p className="nk-note"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3 3.8 7v5.5c0 4.4 3.4 7.5 8.2 8.5 4.8-1 8.2-4.1 8.2-8.5V7L12 3Z" stroke="currentColor" strokeWidth="1.5"/><path d="M12 8v4m0 3h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg><span>تعامل مع مفاتيح API ككلمات مرور. لا تشاركها أو تضعها داخل تطبيقات الواجهة الأمامية. المفتاح الكامل يظهر مرة واحدة فقط عند إنشائه.</span></p>
    </main>
    {dialog ? <div className="nk-overlay" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !busy) setDialog(null); }}>
      <section className="nk-dialog" role="dialog" aria-modal="true" aria-labelledby="nk-dialog-title">
        <div className="nk-dialog-head"><h3 id="nk-dialog-title">{dialog === "create" ? (newSecret ? "تم إنشاء المفتاح" : "إنشاء مفتاح API") : dialog === "edit" ? "تعديل اسم المفتاح" : "حذف مفتاح API"}</h3><button className="nk-close" type="button" aria-label="إغلاق" onClick={() => !busy && setDialog(null)}><svg viewBox="0 0 24 24" fill="none"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></button></div>
        {dialog === "create" && !newSecret ? <form onSubmit={createKey}><div className="nk-field"><label htmlFor="nk-label">اسم المفتاح</label><input id="nk-label" value={label} onChange={event => setLabel(event.target.value)} placeholder="مثال: تطبيق الهاتف" maxLength={60} autoFocus required/></div><div className="nk-field"><label htmlFor="nk-organization">المؤسسة</label><select id="nk-organization" value={selectedOrganizationId} onChange={event => { const id = event.target.value; setSelectedOrganizationId(id); setSelectedProjectId(projects.find(project => project.organization_id === id)?.id ?? ""); }} required><option value="">اختر المؤسسة</option>{organizations.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}</select></div><div className="nk-field"><label htmlFor="nk-project">المشروع</label><select id="nk-project" value={selectedProjectId} onChange={event => setSelectedProjectId(event.target.value)} required disabled={!selectedOrganizationId || !projects.some(project => project.organization_id === selectedOrganizationId)}><option value="">اختر المشروع</option>{projects.filter(project => project.organization_id === selectedOrganizationId).map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></div>{organizations.length === 0 ? <p className="nk-dialog-error">لا توجد مؤسسة متاحة لحسابك. أنشئ مؤسسة أولًا من صفحة المؤسسات.</p> : null}{selectedOrganizationId && !projects.some(project => project.organization_id === selectedOrganizationId) ? <p className="nk-dialog-error">لا يوجد مشروع داخل هذه المؤسسة. أضف مشروعًا أولًا.</p> : null}<div className="nk-field"><label htmlFor="nk-expiry">مدة الصلاحية</label><select id="nk-expiry" value={expiry} onChange={event => setExpiry(event.target.value)}><option value="never">بدون تاريخ انتهاء</option><option value="30">30 يومًا</option><option value="90">90 يومًا</option><option value="365">سنة واحدة</option></select></div>{dialogError ? <p className="nk-dialog-error" role="alert">{dialogError}</p> : null}<div className="nk-dialog-actions"><button className="nk-primary" type="submit" disabled={busy || !selectedProjectId}>{busy ? "جارٍ الإنشاء..." : "إنشاء المفتاح"}</button><button className="nk-secondary" type="button" onClick={() => setDialog(null)} disabled={busy}>إلغاء</button></div></form> : null}
        {dialog === "create" && newSecret ? <div className="nk-secret"><strong>انسخ المفتاح الآن واحتفظ به في مكان آمن.</strong><code>{newSecret}</code><p>لن تتمكن من عرض القيمة الكاملة مرة أخرى بعد إغلاق هذه النافذة.</p><button className="nk-copy" type="button" onClick={copySecret}>{copied ? "تم النسخ" : "نسخ المفتاح"}</button>{dialogError ? <p className="nk-dialog-error">{dialogError}</p> : null}<div className="nk-dialog-actions"><button className="nk-primary" type="button" onClick={() => setDialog(null)}>تم</button></div></div> : null}
        {dialog === "edit" ? <form onSubmit={updateKey}><div className="nk-field"><label htmlFor="nk-edit-label">اسم المفتاح</label><input id="nk-edit-label" value={label} onChange={event => setLabel(event.target.value)} maxLength={60} required/></div>{dialogError ? <p className="nk-dialog-error" role="alert">{dialogError}</p> : null}<div className="nk-dialog-actions"><button className="nk-primary" type="submit" disabled={busy}>{busy ? "جارٍ الحفظ..." : "حفظ التعديل"}</button><button className="nk-secondary" type="button" onClick={() => setDialog(null)} disabled={busy}>إلغاء</button></div></form> : null}
        {dialog === "delete" ? <><p style={{color:"#aaa",fontSize:12,lineHeight:1.9}}>سيتم حذف المفتاح <strong style={{color:"#eee"}}>{selected?.label}</strong> نهائيًا، ولن تتمكن التطبيقات التي تستخدمه من الوصول إلى خدمات Nox.</p>{dialogError ? <p className="nk-dialog-error" role="alert">{dialogError}</p> : null}<div className="nk-dialog-actions"><button className="nk-danger" type="button" onClick={deleteKey} disabled={busy}>{busy ? "جارٍ الحذف..." : "حذف نهائي"}</button><button className="nk-secondary" type="button" onClick={() => setDialog(null)} disabled={busy}>إلغاء</button></div></> : null}
      </section>
    </div> : null}
  </>;
}
