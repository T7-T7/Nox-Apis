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
  { name: "GPTFree", category: "TEXT GENERATION", description: "توليد النصوص والمحادثة", endpoint: "/api/v1/ai/gptfree", type: "T" },
  { name: "Gemini", category: "TEXT GENERATION", description: "توليد النصوص", endpoint: "/api/v1/ai/gemini", type: "G" },
  { name: "ChatGPT", category: "CONVERSATION", description: "محادثات الذكاء الاصطناعي", endpoint: "/api/v1/ai/chatgpt", type: "C" },
  { name: "Star X", category: "IMAGE GENERATION", description: "إنشاء الصور وتعديل المشهد والخلفية والإضاءة", endpoint: "/api/v1/ai/star-x", type: "S" },
  { name: "Image Analysis", category: "VISION", description: "فهم الصور وتحليلها", endpoint: "/api/v1/ai/image-analysis-tool", type: "V" },
];

function ArrowIcon() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 15 15 5M6 5h9v9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default async function DashboardOverviewPage() {
  const user = await getAuthenticatedUser();
  const metadata = (user.user_metadata ?? {}) as UserMetadata;
  const displayName =
    (typeof metadata.full_name === "string" && metadata.full_name) ||
    (typeof metadata.name === "string" && metadata.name) ||
    user.email?.split("@")[0] ||
    "مستخدم Nox";
  const provider = user.app_metadata?.provider;
  const initial = displayName.trim().charAt(0).toUpperCase() || "N";

  return (
    <main className="dashboard-page" dir="rtl">
      <header className="dashboard-header">
        <Link href="/" className="dashboard-brand" aria-label="Nox">
          <span className="dashboard-brand-word"><strong>NOX</strong><small>NEXUS OF XPERIENCE</small></span>
          <Image src="/brand/logo_nox.png" alt="" width={38} height={38} priority />
        </Link>
        <nav className="dashboard-top-links" aria-label="روابط عامة">
          <Link href="/">الموقع العام</Link>
          <Link href="/help/getting-started">مركز المساعدة</Link>
          <Link href="/api/openapi.json">مرجع API</Link>
        </nav>
        <div className="dashboard-user">
          <span className="dashboard-avatar" aria-hidden="true">{initial}</span>
          <span className="dashboard-user-copy"><strong>{displayName}</strong><small>{user.email ?? "حساب Nox"}</small></span>
        </div>
      </header>

      <div className="dashboard-layout">
        <aside className="dashboard-sidebar">
          <span className="dashboard-sidebar-label">WORKSPACE</span>
          <Link href="/dashboard" className="dashboard-nav-link active" aria-current="page"><span className="dashboard-nav-symbol">⌂</span>نظرة عامة</Link>
          <div className="dashboard-sidebar-divider" />
          <span className="dashboard-sidebar-label">DEVELOPER RESOURCES</span>
          <Link href="/help/getting-started" className="dashboard-nav-link"><span className="dashboard-nav-symbol">↗</span>البدء مع Nox</Link>
          <Link href="/help/api-keys" className="dashboard-nav-link"><span className="dashboard-nav-symbol">⌘</span>مفاتيح API</Link>
          <Link href="/docs.md" className="dashboard-nav-link"><span className="dashboard-nav-symbol">≡</span>التوثيق</Link>
          <Link href="/api/openapi.json" className="dashboard-nav-link"><span className="dashboard-nav-symbol">⌁</span>مرجع API</Link>
          <div className="dashboard-sidebar-bottom">
            <span className="dashboard-sidebar-status"><i /> ACCOUNT SESSION</span>
            <span>مساحة خاصة بحسابك</span>
          </div>
        </aside>

        <section className="dashboard-main">
          <div className="dashboard-welcome">
            <div className="dashboard-welcome-copy">
              <span className="dashboard-eyebrow"><i /> ACCOUNT WORKSPACE <b> / </b> OVERVIEW</span>
              <h1>مساحة عملك، <span>من هنا تبدأ.</span></h1>
              <p>أهلًا {displayName}، كل ما تحتاجه للوصول إلى خدمات Nox ومتابعة مواردك في مكان واحد.</p>
            </div>
            <div className="dashboard-welcome-mark" aria-hidden="true">
              <span className="dashboard-mark-orbit orbit-one" />
              <span className="dashboard-mark-orbit orbit-two" />
              <Image src="/brand/logo_nox.png" alt="" width={76} height={76} priority />
            </div>
          </div>

          <div className="dashboard-overview-grid">
            <article className="dashboard-overview-card account-overview-card">
              <div className="dashboard-overview-card-top"><span>ACCOUNT STATUS</span><span className="dashboard-status-pill"><i /> نشط</span></div>
              <div className="dashboard-overview-main-value">حسابك جاهز</div>
              <p>{user.email ?? "لا يوجد بريد مرتبط"}</p>
              <div className="dashboard-card-bottom"><span>طريقة تسجيل الدخول</span><strong>{providerLabel(provider)}</strong></div>
            </article>
            <article className="dashboard-overview-card service-overview-card">
              <div className="dashboard-overview-card-top"><span>AVAILABLE SERVICES</span><span className="dashboard-card-index">01 — 05</span></div>
              <div className="dashboard-overview-main-value">05 <small>خدمات API</small></div>
              <p>خدمات متاحة ضمن واجهة Nox الموحدة.</p>
              <div className="dashboard-mini-bars" aria-hidden="true"><i /><i /><i /><i /><i /></div>
            </article>
            <article className="dashboard-overview-card access-overview-card">
              <div className="dashboard-overview-card-top"><span>AUTHENTICATION</span><span className="dashboard-card-index">OAUTH</span></div>
              <div className="dashboard-overview-main-value">{providerLabel(provider)}</div>
              <p>تم تسجيل الدخول عبر مزود حسابك.</p>
              <div className="dashboard-card-bottom"><span>حالة الجلسة</span><strong className="dashboard-session-state"><i /> مسجلة</strong></div>
            </article>
          </div>

          <section className="dashboard-section dashboard-start-section">
            <div className="dashboard-section-heading">
              <div><span className="dashboard-section-kicker">YOUR NEXT STEP</span><h2>ابدأ باستخدام Nox</h2></div>
              <p>مسارات واضحة تساعدك على الانتقال من الحساب إلى أول تكامل.</p>
            </div>
            <div className="dashboard-action-grid">
              <Link href="/help/getting-started" className="dashboard-action-card">
                <span className="dashboard-action-number">01 / START</span>
                <span className="dashboard-action-icon">↗</span>
                <strong>ابدأ مع Nox</strong>
                <small>تعرف على طريقة الاتصال وأرسل أول طلب إلى خدمات Nox.</small>
                <span className="dashboard-action-arrow"><ArrowIcon /></span>
              </Link>
              <Link href="/help/api-keys" className="dashboard-action-card">
                <span className="dashboard-action-number">02 / SECURITY</span>
                <span className="dashboard-action-icon">⌘</span>
                <strong>مفاتيح API</strong>
                <small>تعرف على صيغة المفاتيح والتفويض وقواعد الحماية.</small>
                <span className="dashboard-action-arrow"><ArrowIcon /></span>
              </Link>
              <Link href="/api/openapi.json" className="dashboard-action-card">
                <span className="dashboard-action-number">03 / REFERENCE</span>
                <span className="dashboard-action-icon">{"{}"}</span>
                <strong>مرجع API</strong>
                <small>راجع تفاصيل المسارات وطرق الطلب والاستجابة.</small>
                <span className="dashboard-action-arrow"><ArrowIcon /></span>
              </Link>
            </div>
          </section>

          <section className="dashboard-section dashboard-services-section">
            <div className="dashboard-section-heading">
              <div><span className="dashboard-section-kicker">NOX API GATEWAY</span><h2>الخدمات المتاحة</h2></div>
              <span className="dashboard-service-count">05 SERVICES</span>
            </div>
            <div className="dashboard-services-list">
              {services.map((service, index) => (
                <article className="dashboard-service-row" key={service.endpoint}>
                  <span className="dashboard-service-number">{String(index + 1).padStart(2, "0")}</span>
                  <span className="dashboard-service-glyph">{service.type}</span>
                  <div className="dashboard-service-info"><div><strong>{service.name}</strong><small>{service.category}</small></div><p>{service.description}</p></div>
                  <code dir="ltr">{service.endpoint}</code>
                  <Link href="/api/openapi.json" className="dashboard-service-link" aria-label={`تفاصيل ${service.name}`}><ArrowIcon /></Link>
                </article>
              ))}
            </div>
          </section>

          <div className="dashboard-honesty-note"><span>i</span><p>إحصاءات الاستهلاك وإدارة مفاتيح API ستظهر هنا عند اكتمال ربط واجهاتها الفعلية. لا نعرض أرقامًا تقديرية على أنها بيانات حقيقية.</p></div>
          <footer className="dashboard-footer"><span>© 2026 Bmg, Inc.</span><span>NEXUS OF XPERIENCE</span></footer>
        </section>
      </div>
    </main>
  );
}
