import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import AccountNavigation from "@/components/account-navigation";
import "./dashboard.css";

type Metadata = Record<string, unknown>;

async function getAuthenticatedUser() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) redirect("/login?error=configuration");
  const cookieStore = await cookies();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (items) => {
        try { items.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); }
        catch { /* Session cookies are refreshed by the auth proxy. */ }
      },
    },
  });
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/login?next=%2Fdashboard");
  return data.user;
}

const services = [
  { name: "GPTFree", description: "توليد النصوص والمحادثة", endpoint: "/api/v1/ai/gptfree", type: "نصوص ومحادثة", icon: "G" },
  { name: "Gemini", description: "توليد النصوص", endpoint: "/api/v1/ai/gemini", type: "توليد نصوص", icon: "G" },
  { name: "ChatGPT", description: "محادثات الذكاء الاصطناعي", endpoint: "/api/v1/ai/chatgpt", type: "محادثة", icon: "C" },
  { name: "Star X", description: "إنشاء الصور", endpoint: "/api/v1/ai/star-x", type: "صور", icon: "S" },
  { name: "Image Analysis", description: "فهم الصور وتحليلها", endpoint: "/api/v1/ai/image-analysis-tool", type: "تحليل الصور", icon: "V" },
];

export default async function DashboardOverviewPage() {
  const user = await getAuthenticatedUser();
  const meta = (user.user_metadata ?? {}) as Metadata;
  const name = (typeof meta.full_name === "string" && meta.full_name) ||
    (typeof meta.name === "string" && meta.name) || user.email?.split("@")[0] || "مستخدم Nox";
  const avatarUrl = typeof meta.avatar_url === "string" ? meta.avatar_url :
    typeof meta.picture === "string" ? meta.picture : null;
  const provider = user.app_metadata?.provider === "google" ? "Google" :
    user.app_metadata?.provider === "github" ? "GitHub" : "حساب خارجي";
  const joinedAt = user.created_at ? new Date(user.created_at).toLocaleDateString("ar-EG", { year: "numeric", month: "long" }) : null;

  return <main className="nox-overview" dir="rtl">
    <AccountNavigation title="نظرة عامة" name={name} email={user.email ?? ""} avatarUrl={avatarUrl} />
    <div className="overview-content">
      <section className="overview-welcome">
        <div className="overview-welcome-copy">
          <span className="overview-eyebrow">مساحة عمل NOX</span>
          <h1>أهلًا، {name}</h1>
          <p>هذه مساحتك لإدارة حسابك والوصول إلى خدمات Nox.</p>
        </div>
        <Link href="/settings" className="overview-primary-link">إعدادات الحساب <span aria-hidden="true">←</span></Link>
      </section>

      <section className="overview-top-grid" aria-label="ملخص الحساب">
        <article className="overview-card overview-account-card">
          <div className="overview-card-heading"><span>الحساب الشخصي</span><Link href="/settings">إدارة الحساب <span>←</span></Link></div>
          <div className="overview-identity">
            <div className="overview-avatar">{avatarUrl ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer"/> : <span>{name.slice(0,1).toUpperCase()}</span>}</div>
            <div className="overview-identity-copy"><strong>{name}</strong><span dir="ltr">{user.email ?? "—"}</span></div>
          </div>
          <div className="overview-account-details">
            <div><span>حالة الحساب</span><strong><i className="overview-status-dot"/> نشط</strong></div>
            <div><span>طريقة تسجيل الدخول</span><strong>{provider}</strong></div>
            {joinedAt ? <div><span>تاريخ الانضمام</span><strong>{joinedAt}</strong></div> : null}
          </div>
        </article>

        <article className="overview-card overview-workspace-card">
          <div className="overview-card-heading"><span>مساحة العمل</span><span className="overview-live-mark">NOX</span></div>
          <div className="overview-workspace-body">
            <div className="overview-workspace-symbol" aria-hidden="true"><span/><span/><span/><span/></div>
            <strong>بوابة واحدة لخدماتك</strong>
            <p>استكشف واجهات الخدمات المتاحة واستخدم مسارات Nox مباشرة في تطبيقاتك.</p>
            <Link href="/api/openapi.json" className="overview-text-link">عرض مرجع API <span>↖</span></Link>
          </div>
        </article>
      </section>

      <section className="overview-section">
        <div className="overview-section-title">
          <div><span className="overview-eyebrow">خدمات المنصة</span><h2>خدمات Nox</h2></div>
          <span className="overview-count">{services.length} خدمات</span>
        </div>
        <div className="overview-services-grid">
          {services.map(service => <article className="overview-service-card" key={service.endpoint}>
            <div className="overview-service-top"><span className="overview-service-icon">{service.icon}</span><span className="overview-service-type">{service.type}</span></div>
            <h3>{service.name}</h3>
            <p>{service.description}</p>
            <div className="overview-endpoint"><code dir="ltr">{service.endpoint}</code><Link href="/api/openapi.json" aria-label={`مرجع ${service.name}`}>↖</Link></div>
          </article>)}
        </div>
      </section>

      <footer className="overview-footer"><span>© 2026 Bmg, Inc.</span><span>NEXUS OF XPERIENCE</span></footer>
    </div>
  </main>;
}
