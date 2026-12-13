"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import AccountNavigation from "@/components/account-navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import styles from "./docs.module.css";

const sections = [
  { id: "overview", label: "نظرة عامة", group: "البداية" },
  { id: "authentication", label: "المصادقة والبدء", group: "البداية" },
  { id: "gemini", label: "Gemini", group: "خدمات النصوص" },
  { id: "gptfree", label: "GPTFree", group: "خدمات النصوص" },
  { id: "gpt6", label: "GPT-6", group: "خدمات النصوص" },
  { id: "starx", label: "Star X", group: "خدمات الصور" },
  { id: "errors", label: "رموز الأخطاء", group: "المراجع" },
  { id: "resources", label: "موارد المطورين", group: "المراجع" },
];

const snippets = {
  curl: `curl -X POST "https://nox.bmg-inc.web.id/api/v1/ai/gptfree" \\\
  -H "Authorization: Bearer YOUR_NOX_API_KEY" \\\
  -H "Content-Type: application/json" \\\
  -d '{"message":"اشرح REST API"}'`,
  javascript: `const response = await fetch(
  "https://nox.bmg-inc.web.id/api/v1/ai/gptfree",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + process.env.NOX_API_KEY
    },
    body: JSON.stringify({
      message: "اشرح REST API"
    })
  }
);

const result = await response.json();`,
  python: `import requests

response = requests.post(
    "https://nox.bmg-inc.web.id/api/v1/ai/gptfree",
    headers={
        "Authorization": "Bearer YOUR_NOX_API_KEY",
        "Content-Type": "application/json"
    },
    json={"message": "اشرح REST API"}
)

result = response.json()`
};

function CodeBlock({ code, language = "json" }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { setCopied(false); }
  }
  return <div className={styles.codeBlock} dir="ltr">
    <div className={styles.codeHead}><span>{language.toUpperCase()}</span><button type="button" onClick={copy}>{copied ? "تم النسخ" : "نسخ الكود"}</button></div>
    <pre><code>{code}</code></pre>
  </div>;
}

type Account = { name: string; email: string; avatar: string | null };

export default function DocsPage() {
  const [account, setAccount] = useState<Account>({ name: "", email: "", avatar: null });
  const [selectedService, setSelectedService] = useState<"gemini" | "gptfree" | "gpt6" | "starx">("gemini");
  const [categoryMenu, setCategoryMenu] = useState(false);
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) { window.location.replace("/login?next=%2Fdocs"); return; }
      if (!active) return;
      const meta = user.user_metadata ?? {};
      setAccount({
        name: (typeof meta.full_name === "string" && meta.full_name) || (typeof meta.name === "string" && meta.name) || user.email?.split("@")[0] || "مستخدم Nox",
        email: user.email ?? "",
        avatar: typeof meta.avatar_url === "string" ? meta.avatar_url : typeof meta.picture === "string" ? meta.picture : null,
      });
    })();
    return () => { active = false; };
  }, [supabase]);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("overview");
  const [language, setLanguage] = useState<keyof typeof snippets>("javascript");
  const [feedback, setFeedback] = useState("");
  const visibleSections = useMemo(() => sections.filter(item => item.id !== "gemini" && item.id !== "gptfree" && item.id !== "gpt6" && item.id !== "starx" || item.id === selectedService), [selectedService]);
  const filtered = useMemo(() => visibleSections.filter(item => (item.label + " " + item.group).toLowerCase().includes(query.trim().toLowerCase())), [query, visibleSections]);
  const groups = [...new Set(filtered.map(item => item.group))];

  return <div className={styles.page} dir="rtl">
    <AccountNavigation title="المستندات" name={account.name} email={account.email} avatarUrl={account.avatar} />
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarTop}><strong>المستندات</strong><span>دليل المطورين</span></div>
        <label className={styles.search}><svg viewBox="0 0 24 24" fill="none"><circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.6"/><path d="m16 16 5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg><input value={query} onChange={e => setQuery(e.target.value)} placeholder="ابحث في المستندات..." /></label>
        <nav className={styles.sideNav} aria-label="أقسام المستندات">
          {groups.map(group => <div className={styles.navGroup} key={group}><h3>{group}</h3>{filtered.filter(item => item.group === group).map(item => <a key={item.id} href={`#${item.id}`} className={active === item.id ? styles.active : ""} onClick={() => setActive(item.id)}>{item.label}</a>)}</div>)}
          {filtered.length === 0 ? <p className={styles.noResults}>لا توجد نتائج مطابقة.</p> : null}
        </nav>
        <div className={styles.sidebarFoot}><span className={styles.statusDot}/><span>توثيق Nox API</span><Link href="/api/openapi.json">OpenAPI</Link></div>
      </aside>

      <main className={styles.content}>
        <div className={styles.breadcrumb}><span>مساحة العمل</span><i>/</i><strong>المستندات</strong></div>
        <div className={styles.categoryBar}>
          <div><span className={styles.categoryEyebrow}>مركز توثيق Nox</span><strong>{({gemini:"Gemini",gptfree:"GPTFree",gpt6:"GPT-6",starx:"Star X"} as const)[selectedService]}</strong><small>اختر الخدمة لعرض توثيقها وأمثلة الطلب والاستجابة الخاصة بها.</small></div>
          <button type="button" className={styles.categoryTrigger} aria-expanded={categoryMenu} onClick={() => setCategoryMenu(value => !value)}>{({gemini:"Gemini",gptfree:"GPTFree",gpt6:"GPT-6",starx:"Star X"} as const)[selectedService]}<span>⌄</span></button>
        </div>
        {categoryMenu ? <><button type="button" className={styles.sheetBackdrop} aria-label="إغلاق القائمة" onClick={() => setCategoryMenu(false)} /><div className={styles.categorySheet} role="dialog" aria-modal="true" aria-label="اختيار نوع التوثيق"><div className={styles.sheetHandle}/><div className={styles.sheetTitle}>اختر الخدمة</div>{([{id:"gemini",label:"Gemini",desc:"توليد النصوص ومتابعة الجلسات"},{id:"gptfree",label:"GPTFree",desc:"توليد النصوص وسجل المحادثة"},{id:"gpt6",label:"GPT-6",desc:"محادثات GPT-6"},{id:"starx",label:"Star X",desc:"إنشاء الصور وتعديلها"}] as const).map(service => <button key={service.id} type="button" className={selectedService === service.id ? styles.sheetChoiceActive : styles.sheetChoice} onClick={() => { setSelectedService(service.id); setCategoryMenu(false); setActive(service.id); }}>{service.label}<span>{service.desc}</span>{selectedService === service.id ? "✓" : ""}</button>)}</div></> : null}
        <section id="overview" className={styles.hero}>
          <span className={styles.eyebrow}><i/> توثيق المطورين · NOX APIS</span>
          <h1>ابدأ البناء مع <span>Nox</span>.</h1>
          <p>Nox هي واجهة API التي تتعامل معها مباشرة للوصول إلى خدمات المنصة. من هنا ستجد طريقة المصادقة، وصيغ الطلبات، والاستجابات، وأمثلة عملية تساعدك على دمج الخدمات في تطبيقك.</p>
          <div className={styles.heroLinks}><Link href="/api/openapi.json" className={styles.primaryButton}>فتح مرجع API <b>↗</b></Link><Link href="/playground" className={styles.secondaryButton}>اختبر النماذج</Link></div>
          <div className={styles.heroMeta}><span>واجهة موحّدة</span><i/><span>مفتاح Nox واحد</span><i/><span>أمثلة JavaScript وPython وcURL</span></div>
        </section>

        <section className={styles.section} aria-labelledby="quickstart-title">
          <div className={styles.sectionHeading}><span>01 / QUICK START</span><h2 id="quickstart-title">أول طلب API في ثلاث خطوات</h2><p>ابدأ بمفتاح من لوحة Nox، ثم أرسل طلبًا إلى نقطة النهاية المناسبة.</p></div>
          <div className={styles.steps}>
            <article><b>01</b><h3>أنشئ مفتاح API</h3><p>أنشئ مفتاحًا من صفحة مفاتيح API داخل حسابك، واختر المؤسسة والمشروع المناسبين.</p><Link href="/keys">إدارة المفاتيح ↗</Link></article>
            <article><b>02</b><h3>احفظ المفتاح بأمان</h3><p>ضع المفتاح في متغير بيئة أو مخزن أسرار خادمي. لا تضعه في كود المتصفح أو مستودع عام.</p><code>NOX_API_KEY</code></article>
            <article><b>03</b><h3>أرسل أول طلب</h3><p>استخدم عنوان Nox مع ترويسة التفويض وصيغة JSON المطلوبة للخدمة.</p><a href="#gptfree">شاهد مثال الطلب ↓</a></article>
          </div>
        </section>

        <section id="authentication" className={styles.section}>
          <div className={styles.sectionHeading}><span>02 / AUTHENTICATION</span><h2>المصادقة وقواعد الطلب</h2><p>طلبات التطبيقات الخارجية تحتاج إلى مفتاح API صالح. صفحات الاختبار الرسمية داخل Nox لها وضع اختبار منفصل دون مفتاح.</p></div>
          <div className={styles.infoGrid}>
            <div><small>عنوان API الأساسي</small><code dir="ltr">https://nox.bmg-inc.web.id</code></div>
            <div><small>طريقة الطلب</small><code dir="ltr">POST · application/json</code></div>
            <div><small>ترويسة التفويض</small><code dir="ltr">Authorization: Bearer YOUR_NOX_API_KEY</code></div>
          </div>
          <div className={styles.notice}><b>مهم</b><p>لا ترسل مفتاح Nox إلى تطبيق المتصفح أو تطبيق الهاتف مباشرة. نفّذ طلبات API من الخادم الخاص بتطبيقك حتى لا ينكشف المفتاح للمستخدمين.</p></div>
          <h3 className={styles.subheading}>مثال اتصال عام</h3>
          <div className={styles.tabs}>{(Object.keys(snippets) as Array<keyof typeof snippets>).map(key => <button type="button" key={key} onClick={() => setLanguage(key)} className={language === key ? styles.tabActive : ""}>{key === "curl" ? "cURL" : key === "javascript" ? "JavaScript" : "Python"}</button>)}</div>
          <CodeBlock code={snippets[language]} language={language}/>
        </section>

        {selectedService === "gemini" ? <section id="gemini" className={styles.section}>
          <div className={styles.serviceTitle}><div><span>03 / TEXT SERVICE</span><h2>Gemini</h2><p>توليد النصوص مع إمكانية متابعة سياق الجلسة.</p></div><code dir="ltr">POST /api/v1/ai/gemini</code></div>
          <h3 className={styles.subheading}>جسم الطلب</h3>
          <CodeBlock code={JSON.stringify({prompt:"اشرح الفرق بين let و const",instruction:"أجب باللغة العربية"},null,2)}/>
          <div className={styles.fieldTable}><div><b>prompt</b><span>مطلوب · نص من 1 إلى 30,000 حرف.</span></div><div><b>instruction</b><span>اختياري · تعليمات لتوجيه الإجابة.</span></div><div><b>sessionId</b><span>اختياري · لمتابعة جلسة سابقة.</span></div></div>
          <h3 className={styles.subheading}>استجابة ناجحة — JSON</h3>
          <CodeBlock code={JSON.stringify({success:true,response:"النص الناتج من النموذج",sessionId:"ENCRYPTED_SESSION_VALUE",method:"gemini-web",conversationId:null,responseId:null,access:"api_key"},null,2)}/>
        </section> : null}

        {selectedService === "gptfree" ? <section id="gptfree" className={styles.section}>
          <div className={styles.serviceTitle}><div><span>04 / TEXT SERVICE</span><h2>GPTFree</h2><p>توليد النص مع إمكانية إرسال سجل محادثة سابق.</p></div><code dir="ltr">POST /api/v1/ai/gptfree</code></div>
          <h3 className={styles.subheading}>جسم الطلب</h3>
          <CodeBlock code={JSON.stringify({message:"اشرح REST API",history:[{type:"user",content:"ما معنى HTTP؟"},{type:"assistant",content:"هو بروتوكول اتصال..."}]},null,2)}/>
          <div className={styles.fieldTable}><div><b>message</b><span>مطلوب · نص من 1 إلى 30,000 حرف.</span></div><div><b>history</b><span>اختياري · حتى 20 رسالة، وكل عنصر يحتوي type وcontent.</span></div></div>
          <h3 className={styles.subheading}>استجابة ناجحة — JSON</h3>
          <CodeBlock code={JSON.stringify({success:true,response:"النص الناتج",provider:"gptfree",access:"api_key"},null,2)}/>
        </section> : null}

        {selectedService === "gpt6" ? <section id="gpt6" className={styles.section}>
          <div className={styles.serviceTitle}><div><span>05 / TEXT SERVICE</span><h2>GPT-6</h2><p>محادثة نصية مع إمكانية متابعة الجلسة نفسها.</p></div><code dir="ltr">POST /api/v1/ai/chatgpt</code></div>
          <h3 className={styles.subheading}>جسم الطلب</h3>
          <CodeBlock code={JSON.stringify({message:"اشرح async/await",model:"GPT-6"},null,2)}/>
          <div className={styles.fieldTable}><div><b>message</b><span>مطلوب · نص من 1 إلى 30,000 حرف.</span></div><div><b>model</b><span>اختياري · القيمة المدعومة GPT-6 فقط.</span></div><div><b>sessionId</b><span>اختياري · قيمة مشفرة من الاستجابة السابقة.</span></div></div>
          <h3 className={styles.subheading}>استجابة ناجحة — JSON</h3>
          <CodeBlock code={JSON.stringify({success:true,result:{think:"",message:"النص الناتج من GPT-6"},sessionId:"ENCRYPTED_SESSION_VALUE",provider:"chatgpt",model:"GPT-6",access:"api_key"},null,2)}/>
          <div className={styles.notice}><b>ملاحظة تنفيذ</b><p>مسار GPT-6 يعتمد على واجهة ChatGPT Web داخلية غير رسمية، وليس OpenAI API الرسمية. قد يتغير هذا التنفيذ أو يتوقف دون إشعار.</p></div>
        </section> : null}

        {selectedService === "starx" ? <section id="starx" className={styles.section}>
          <div className={styles.serviceTitle}><div><span>06 / IMAGE SERVICE</span><h2>Star X</h2><p>إنشاء الصور وتعديل المشهد والخلفية والإضاءة.</p></div><code dir="ltr">POST /api/v1/ai/star-x</code></div>
          <h3 className={styles.subheading}>الإجراءات المدعومة</h3>
          <div className={styles.fieldTable}><div><b>generate-image</b><span>إنشاء صورة من وصف نصي؛ لا يحتاج imageUrl.</span></div><div><b>edit-scene</b><span>تعديل مشهد؛ يحتاج imageUrl وprompt.</span></div><div><b>change-background</b><span>تغيير الخلفية؛ يحتاج imageUrl وprompt.</span></div><div><b>improve-lighting</b><span>تحسين الإضاءة؛ يحتاج imageUrl ولا يحتاج prompt.</span></div></div>
          <h3 className={styles.subheading}>مثال إنشاء صورة</h3>
          <CodeBlock code={JSON.stringify({action:"generate-image",prompt:"A cinematic photograph of a modern glass house beside a lake at sunset"},null,2)}/>
          <div className={styles.notice}><b>شكل الاستجابة</b><p>الاستجابة الناجحة صورة ثنائية من نوع image/* وليست JSON. استخدم response.blob() في المتصفح أو response.arrayBuffer() في Node.js. نصوص prompt الخاصة بـ Star X يجب أن تكون باللغة الإنجليزية.</p></div>
        </section> : null}

        <section id="errors" className={styles.section}>
          <div className={styles.sectionHeading}><span>07 / ERROR HANDLING</span><h2>رموز الأخطاء</h2><p>تحقق من حالة HTTP وجسم الاستجابة قبل التعامل مع النتيجة.</p></div>
          <div className={styles.errorTable}><div><code>400</code><b>طلب غير صالح</b><span>JSON غير صحيح أو حقل مطلوب مفقود أو قيمة غير مدعومة.</span></div><div><code>401</code><b>غير مصرح</b><span>مفتاح API مفقود أو غير صالح.</span></div><div><code>403</code><b>ممنوع</b><span>الحساب موقوف أو المفتاح لا يملك صلاحية الخدمة.</span></div><div><code>413</code><b>حجم الطلب كبير</b><span>تجاوز حد حجم الطلب أو حد النص.</span></div><div><code>429</code><b>تجاوز الحد</b><span>تجاوز معدل الطلبات أو الحصة؛ افحص Retry-After عند وجودها.</span></div><div><code>502</code><b>فشل التنفيذ</b><span>فشل مزود التنفيذ أو لم يُرجع نتيجة صالحة.</span></div><div><code>503</code><b>غير متاح مؤقتًا</b><span>الخدمة أو نظام التفويض غير متاح مؤقتًا.</span></div></div>
        </section>

        <section id="resources" className={styles.section}>
          <div className={styles.sectionHeading}><span>08 / DEVELOPER RESOURCES</span><h2>موارد المطورين</h2><p>روابط مباشرة للمواصفات والوثائق القابلة للمعالجة آليًا.</p></div>
          <div className={styles.resources}><Link href="/api/openapi.json"><span><b>OpenAPI 3.1</b><small>المواصفات الآلية الكاملة للواجهات</small></span><i>↗</i></Link><Link href="/docs.md"><span><b>Markdown</b><small>نسخة نصية من توثيق Nox</small></span><i>↗</i></Link><Link href="/llms.txt"><span><b>LLM index</b><small>فهرس مختصر مخصص للأدوات والنماذج</small></span><i>↗</i></Link></div>
        </section>

        <section className={styles.feedback}><strong>هل كانت هذه الصفحة مفيدة؟</strong><div>{["نعم","لا"].map(value => <button key={value} type="button" onClick={() => setFeedback(value)} className={feedback === value ? styles.feedbackActive : ""}>{value}</button>)}<button type="button" onClick={() => setFeedback("لدي اقتراح")} className={feedback === "لدي اقتراح" ? styles.feedbackActive : ""}>لدي اقتراح</button></div>{feedback === "لدي اقتراح" ? <p>يمكنك إرسال اقتراحك عبر دعم Nox. لم يتم إعداد قناة استقبال الاقتراحات داخل المنصة بعد.</p> : feedback ? <span>شكرًا لملاحظتك.</span> : null}</section>
        <footer className={styles.footer}><span>© 2026 Bmg, Inc.</span><span>توثيق Nox API</span><Link href="/">العودة إلى Nox</Link></footer>
      </main>
    </div>
  </div>;
}
