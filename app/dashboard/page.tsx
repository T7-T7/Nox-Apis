import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import "./dashboard.css";

type UserMetadata = Record<string, unknown>;

async function getAuthenticatedUser() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !supabaseKey) redirect("/login?error=configuration");

  const cookieStore = await cookies();
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // The proxy refreshes cookies when the route is entered.
        }
      },
    },
  });

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/login?next=%2Fdashboard");
  return data.user;
}

function providerLabel(provider: unknown) {
  if (provider === "google") return "Google";
  if (provider === "github") return "GitHub";
  return "مزود حساب خارجي";
}

const services = [
  { name: "GPTFree", description: "توليد النصوص والمحادثة", endpoint: "/api/v1/ai/gptfree" },
  { name: "Gemini", description: "توليد النصوص", endpoint: "/api/v1/ai/gemini" },
  { name: "ChatGPT", description: "محادثات الذكاء الاصطناعي", endpoint: "/api/v1/ai/chatgpt" },
  { name: "Star X", description: "إنشاء الصور وتعديل المشهد والخلفية والإضاءة", endpoint: "/api/v1/ai/star-x" },
  { name: "Image Analysis", description: "فهم الصور وتحليلها", endpoint: "/api/v1/ai/image-analysis-tool" },
];

export default async function DashboardOverviewPage() {
  const user = await getAuthenticatedUser();
  const metadata = (user.user_metadata ?? {}) as UserMetadata;
  const displayName =
    (typeof metadata.full_name === "string" && metadata.full_name) ||
    (typeof metadata.name === "string" && metadata.name) ||
    user.email?.split("@")[0] ||
    "مستخدم Nox";
  const provider = user.app_metadata?.provider;

  return (
    <main className="dashboard-page" dir="rtl">
      <header className="dashboard-header">
        <Link href="/" className="dashboard-brand" aria-label="Nox">
          <span className="dashboard-brand-word"><small>NEXUS OF XPERIENCE</small><strong>NOX</strong></span>
          <Image src="/brand/logo_nox.png" alt="" width={38} height={38} priority />
        </Link>
        <nav className="dashboard-top-links" aria-label="روابط عامة">
          <Link href="/">الموقع العام</Link>
          <Link href="/docs.md">التوثيق</Link>
          <Link href="/api/openapi.json">مرجع API</Link>
        </nav>
        <div className="dashboard-user">
          <span className="dashboard-user-dot" />
          <span><strong>{displayName}</strong><small>{user.email ?? "حساب Nox"}</small></span>
        </div>
      </header>

      <div className="dashboard-layout">
        <aside className="dashboard-sidebar">
          <span className="dashboard-sidebar-label">مساحة العمل</span>
          <Link href="/dashboard" className="dashboard-nav-link active" aria-current="page"><span>⌂</span>نظرة عامة</Link>
          <div className="dashboard-sidebar-divider" />
          <span className="dashboard-sidebar-label">الموارد</span>
          <Link href="/docs.md" className="dashboard-nav-link"><span>≡</span>التوثيق</Link>
          <Link href="/api/openapi.json" className="dashboard-nav-link"><span>⌁</span>مرجع API</Link>
          <Link href="https://chat.whatsapp.com/JvIsngFNWwIEvacsMqKUzX?s=cl&p=a&iam=2" className="dashboard-nav-link" target="_blank"><span>↗</span>مجتمع الدعم</Link>
          <div className="dashboard-sidebar-foot">مساحة خاصة بحسابك</div>
        </aside>

        <section className="dashboard-main">
          <div className="dashboard-page-heading">
            <div><span className="dashboard-kicker">ACCOUNT WORKSPACE</span><h1>نظرة عامة</h1><p>مرحبًا {displayName}، دي نقطة البداية لإدارة اتصالك بخدمات Nox.</p></div>
            <span className="dashboard-session"><i /> جلسة مسجلة</span>
          </div>

          <div className="dashboard-summary-grid">
            <article className="dashboard-summary-card">
              <span className="dashboard-card-label">الحساب</span>
              <strong className="dashboard-card-value">نشط</strong>
              <small>{user.email ?? "لا يوجد بريد مرتبط"}</small>
            </article>
            <article className="dashboard-summary-card">
              <span className="dashboard-card-label">طريقة تسجيل الدخول</span>
              <strong className="dashboard-card-value">{providerLabel(provider)}</strong>
              <small>مصادقة عبر OAuth</small>
            </article>
            <article className="dashboard-summary-card">
              <span className="dashboard-card-label">الخدمات المتاحة</span>
              <strong className="dashboard-card-value">05</strong>
              <small>مسارات API ظاهرة في المشروع</small>
            </article>
          </div>

          <section className="dashboard-section">
            <div className="dashboard-section-heading"><div><span className="dashboard-kicker">GET STARTED</span><h2>ابدأ من هنا</h2></div><p>المراجع الأساسية للاتصال بالخدمات وفهم طريقة استخدامها.</p></div>
            <div className="dashboard-action-grid">
              <Link href="/api/openapi.json" className="dashboard-action-card"><span className="dashboard-action-icon">{"{}"}</span><strong>مرجع API</strong><small>راجع المسارات وطرق الطلب والاستجابة.</small><span className="dashboard-action-arrow">↗</span></Link>
              <Link href="/docs.md" className="dashboard-action-card"><span className="dashboard-action-icon">≡</span><strong>التوثيق</strong><small>ابدأ بخطوات التكامل ومتطلبات الخدمات.</small><span className="dashboard-action-arrow">↗</span></Link>
              <Link href="/" className="dashboard-action-card"><span className="dashboard-action-icon">⌂</span><strong>استكشف Nox</strong><small>اعرف الخدمات المتاحة وطريقة عمل المنصة.</small><span className="dashboard-action-arrow">↗</span></Link>
            </div>
          </section>

          <section className="dashboard-section dashboard-services-section">
            <div className="dashboard-section-heading"><div><span className="dashboard-kicker">AVAILABLE API SERVICES</span><h2>الخدمات المتاحة</h2></div><span className="dashboard-service-count">5 خدمات</span></div>
            <div className="dashboard-services-list">
              {services.map((service, index) => (
                <article className="dashboard-service-row" key={service.endpoint}>
                  <span className="dashboard-service-number">{String(index + 1).padStart(2, "0")}</span>
                  <div><strong>{service.name}</strong><small>{service.description}</small></div>
                  <code dir="ltr">{service.endpoint}</code>
                </article>
              ))}
            </div>
          </section>
          <p className="dashboard-data-note">تُعرض هنا الخدمات والمسارات الموجودة في المشروع. إحصاءات الاستهلاك وإدارة مفاتيح API ستظهر عند ربط واجهاتها الفعلية بلوحة الحساب.</p>
        </section>
      </div>
    </main>
  );
}
