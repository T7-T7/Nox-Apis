"import { createServerClient } from "@supabase/ssr";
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
  { name: "GPTFree", category: "TEXT GENERATION", description: "توليد النصوص والمحادثة", endpoint: "/api/v1/ai/gptfree", icon: "T" },
  { name: "Gemini", category: "TEXT GENERATION", description: "توليد النصوص", endpoint: "/api/v1/ai/gemini", icon: "G" },
  { name: "ChatGPT", category: "CONVERSATION", description: "محادثات الذكاء الاصطناعي", endpoint: "/api/v1/ai/chatgpt", icon: "C" },
  { name: "Star X", category: "IMAGE GENERATION", description: "إنشاء الصور", endpoint: "/api/v1/ai/star-x", icon: "S" },
  { name: "Image Analysis", category: "VISION", description: "فهم الصور وتحليلها", endpoint: "/api/v1/ai/image-analysis-tool", icon: "V" },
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

  return <main className="nox-overview" dir="rtl">
    <AccountNavigation name={name} email={user.email ?? ""} avatarUrl={avatarUrl} />
    <div className="overview-content">
      <div className="overview-breadcrumb"><span>مساحة العمل</span><i>/</i><strong>نظرة عامة</strong></div>
      <section className="overview-hero">
        <div className="overview-hero-copy">
          <span className="overview-eyebrow"><i /> NOX DEVELOPER WORKSPACE</span>
          <h1>كل شيء يبدأ <span>من هنا.</span></h1>
          <p>مرحبًا {name}، هذه نظرة سريعة على حسابك وخدمات Nox المتاحة لك.</p>
        </div>
        <div className="overview-hero-index"><span>NOX</span><small>WORKSPACE<br/>2026</small></div>
      </section>

      <section className="overview-summary" aria-label="ملخص الحساب">
        <article className="overview-summary-card">
          <span className="overview-card-label">ACCOUNT STATUS</span>
          <div className="overview-card-value"><i className="overview-green-dot"/> نشط</div>
          <p>حسابك مسجل الدخول وجاهز للاستخدام.</p>
        </article>
        <article className="overview-summary-card">
          <span className="overview-card-label">AUTH PROVIDER</span>
          <div className="overview-card-value">{provider}</div>
          <p>مزود تسجيل الدخول المرتبط بحسابك.</p>
        </article>
        <article className="overview-summary-card">
          <span className="overview-card-label">AVAILABLE SERVICES</span>
          <div className="overview-card-value">05 <small>خدمات API</small></div>
          <p>مسارات الخدمات المتاحة في بوابة Nox.</p>
        </article>
      </section>

      <section className="overview-section">
        <div className="overview-section-heading">
          <div><span className="overview-kicker">GET STARTED</span><h2>ابدأ من هنا</h2></div>
          <p>روابط أساسية للوصول إلى موارد المنصة.</p>
        </div>
        <div className="overview-shortcuts">
          <Link href="/help/getting-started" className="overview-shortcut">
            <span className="overview-shortcut-icon">↗</span><span><strong>البدء مع Nox</strong><small>خطوات الاتصال وإرسال أول طلب.</small></span><b>↖</b>
          </Link>
          <Link href="/help/api-keys" className="overview-shortcut">
            <span className="overview-shortcut-icon">⌘</span><span><strong>مفاتيح API</strong><small>التفويض وصيغة المفاتيح وحمايتها.</small></span><b>↖</b>
          </Link>
          <Link href="/settings" className="overview-shortcut">
            <span className="overview-shortcut-icon">⚙</span><span><strong>إعدادات الحساب</strong><small>عرض بيانات حسابك وتعديل اسم العرض.</small></span><b>↖</b>
          </Link>
        </div>
      </section>

      <section className="overview-section overview-services">
        <div className="overview-section-heading">
          <div><span className="overview-kicker">NOX API GATEWAY</span><h2>خدمات Nox</h2></div>
          <Link href="/api/openapi.json" className="overview-reference-link">مرجع API <span>↖</span></Link>
        </div>
        <div className="overview-service-list">
          {services.map((service, index) => <article className="overview-service-row" key={service.endpoint}>
            <span className="overview-service-index">{String(index + 1).padStart(2, "0")}</span>
            <span className="overview-service-icon">{service.icon}</span>
            <div className="overview-service-copy"><div><strong>{service.name}</strong><small>{service.category}</small></div><p>{service.description}</p></div>
            <code dir="ltr">{service.endpoint}</code>
            <Link href="/api/openapi.json" aria-label={`تفاصيل ${service.name}`} className="overview-service-open">↖</Link>
          </article>)}
        </div>
      </section>

      <aside className="overview-note"><span>i</span><p>لن نعرض أرقام استهلاك أو إحصاءات غير متصلة بمصدر بيانات فعلي. ستظهر بيانات الاستخدام عند اكتمال ربط واجهتها.</p></aside>
      <footer className="overview-footer"><span>© 2026 Bmg, Inc.</span><span>NEXUS OF XPERIENCE</span></footer>
    </div>
  </main>;
}
