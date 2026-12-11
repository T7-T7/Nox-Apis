"use client";

import { useMemo, useState, type FormEvent, type KeyboardEvent } from "react";

type ModelId = "chatgpt" | "gemini" | "gptfree";
type Role = "user" | "assistant";
type Message = { id: string; role: Role; content: string; createdAt: number; editing?: boolean };
type Thread = { messages: Message[]; sessionId: string | null; latency: number | null };
const MODELS: { id: ModelId; label: string; model: string; endpoint: string; description: string }[] = [
  { id: "chatgpt", label: "ChatGPT", model: "GPT-6", endpoint: "/api/v1/ai/chatgpt", description: "محادثة GPT-6" },
  { id: "gemini", label: "Gemini", model: "Gemini", endpoint: "/api/v1/ai/gemini", description: "محادثة Gemini" },
  { id: "gptfree", label: "GPTFree", model: "GPTFree", endpoint: "/api/v1/ai/gptfree", description: "محادثة GPTFree" },
];
const EMPTY_THREAD: Thread = { messages: [], sessionId: null, latency: null };
const id = () => typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()) + Math.random();

export default function ModelPlayground() {
  const [model, setModel] = useState<ModelId>("chatgpt");
  const [threads, setThreads] = useState<Record<ModelId, Thread>>({
    chatgpt: { ...EMPTY_THREAD }, gemini: { ...EMPTY_THREAD }, gptfree: { ...EMPTY_THREAD },
  });
  const [system, setSystem] = useState("");
  const [drafts, setDrafts] = useState([""]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showSystem, setShowSystem] = useState(true);
  const [showCode, setShowCode] = useState(false);
  const currentModel = MODELS.find(item => item.id === model)!;
  const thread = threads[model];
  const conversation = useMemo(() => thread.messages, [thread.messages]);

  function updateThread(next: (current: Thread) => Thread) {
    setThreads(current => ({ ...current, [model]: next(current[model]) }));
  }

  async function sendPrompt(prompt: string, previous: Thread): Promise<Thread> {
    const started = performance.now();
    const userMessage: Message = { id: id(), role: "user", content: prompt, createdAt: Date.now() };
    const withUser: Thread = { ...previous, messages: [...previous.messages, userMessage] };
    setThreads(current => ({ ...current, [model]: withUser }));
    updateThread(current => ({ ...current, messages: [...current.messages, userMessage] }));
    const history = withUser.messages.filter(item => item.role === "user" || item.role === "assistant");
    let payload: Record<string, unknown>;
    if (model === "gemini") {
      payload = { prompt, instruction: system.trim() || undefined, sessionId: previous.sessionId || undefined };
    } else if (model === "chatgpt") {
      payload = {
        message: system.trim() ? "تعليمات النظام:\n" + system.trim() + "\n\nرسالة المستخدم:\n" + prompt : prompt,
        model: "GPT-6",
        sessionId: previous.sessionId || undefined,
      };
    } else {
      payload = {
        message: system.trim() ? "تعليمات النظام:\n" + system.trim() + "\n\nرسالة المستخدم:\n" + prompt : prompt,
        history: history.slice(0, -1).map(item => ({ type: item.role === "assistant" ? "agent" : "user", content: item.content })),
      };
    }

    const response = await fetch(currentModel.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok || data.success === false) {
      throw new Error(typeof data.error === "string" ? data.error : "تعذر تنفيذ الطلب. حاول مرة أخرى.");
    }
    const result = model === "chatgpt"
      ? (data.result && typeof data.result === "object" ? (data.result as Record<string, unknown>).message : null)
      : data.response;
    if (typeof result !== "string" || !result.trim()) throw new Error("الخدمة لم تُرجع نصًا صالحًا.");
    const assistantMessage: Message = { id: id(), role: "assistant", content: result, createdAt: Date.now() };
    const nextSession = typeof data.sessionId === "string" ? data.sessionId : previous.sessionId;
    const nextThread: Thread = { messages: [...withUser.messages, assistantMessage], sessionId: nextSession, latency: Math.round(performance.now() - started) };
    setThreads(current => ({ ...current, [model]: nextThread }));
    return nextThread;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompts = drafts.map(value => value.trim()).filter(Boolean);
    if (!prompts.length || busy) return;
    setBusy(true);
    setError("");
    setDrafts([""]);
    try {
      let workingThread = threads[model];
      for (const prompt of prompts) workingThread = await sendPrompt(prompt, workingThread);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع.");
    } finally {
      setBusy(false);
    }
  }

  function handleDraftKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  function resetThread() {
    if (busy) return;
    setThreads(current => ({ ...current, [model]: { ...EMPTY_THREAD } }));
    setError("");
  }

  function updateMessage(messageId: string, content: string) {
    updateThread(current => ({ ...current, messages: current.messages.map(item => item.id === messageId ? { ...item, content } : item) }));
  }

  function removeMessage(messageId: string) {
    updateThread(current => ({ ...current, messages: current.messages.filter(item => item.id !== messageId) }));
  }

  return <main className="nox-playground" dir="rtl">
    <div className="pg-shell">
      <header className="pg-heading">
        <div><span className="pg-eyebrow">NOX / DEVELOPER TOOLS</span><h1>اختبار النماذج</h1><p>جرّب خدمات الذكاء الاصطناعي من خلال واجهة واحدة.</p></div>
        <span className="pg-session-state"><i/> جلسة اختبار</span>
      </header>

      <section className="pg-model-toolbar" aria-label="اختيار النموذج">
        <label className="pg-model-select"><span>النموذج</span>
          <select value={model} onChange={event => { setModel(event.target.value as ModelId); setError(""); }} disabled={busy}>
            {MODELS.map(item => <option value={item.id} key={item.id}>{item.label} · {item.model}</option>)}
          </select>
        </label>
        <button type="button" className={showCode ? "pg-tool-button selected" : "pg-tool-button"} onClick={() => setShowCode(value => !value)} aria-label="عرض صيغة الطلب" title="صيغة الطلب"><CodeIcon/></button>
        <button type="button" className={showSystem ? "pg-tool-button selected" : "pg-tool-button"} onClick={() => setShowSystem(value => !value)} aria-label="إعدادات التعليمات" title="تعليمات النظام"><SlidersIcon/></button>
      </section>

      {showCode && <section className="pg-code-panel"><div className="pg-section-heading"><strong>مسار الخدمة</strong><span>POST</span></div><code dir="ltr">{currentModel.endpoint}</code><p>يتم إرسال الطلب من المتصفح إلى خادم Nox. لا تحتاج إلى إدخال مفتاح API في صفحة الاختبار.</p></section>}

      {showSystem && <section className="pg-system-panel">
        <div className="pg-field-heading"><label htmlFor="pg-system">تعليمات النظام</label><span>اختياري</span></div>
        <textarea id="pg-system" value={system} onChange={event => setSystem(event.target.value)} placeholder="اكتب تعليمات توجه سلوك النموذج..." rows={2}/>
        <p>تُرسل التعليمات مع الطلب. طريقة تمريرها تختلف حسب الخدمة المختارة.</p>
      </section>}

      <section className="pg-conversation" aria-live="polite">
        {conversation.length === 0 ? <div className="pg-empty"><div className="pg-empty-mark"><SparkIcon/></div><strong>ابدأ محادثة جديدة</strong><p>اختر النموذج واكتب رسالتك في الأسفل لتجربة الخدمة.</p></div> : conversation.map((message,index) => <article className={"pg-message " + message.role} key={message.id}>
          <div className="pg-message-head"><span>{message.role === "user" ? "USER" : "ASSISTANT"}</span><div className="pg-message-actions">
            {message.role === "assistant" && <button type="button" onClick={() => { void navigator.clipboard?.writeText(message.content); }} aria-label="نسخ الرد"><CopyIcon/></button>}
            <button type="button" onClick={() => removeMessage(message.id)} aria-label="حذف الرسالة"><TrashIcon/></button>
          </div></div>
          <div className="pg-message-content">{message.content}</div>
        </article>)}
      </section>

      {thread.latency !== null && <div className="pg-metrics"><span>{thread.latency} ms</span><i/> <span>{currentModel.label}</span></div>}
      {error && <div className="pg-error" role="alert">{error}</div>}

      <form className="pg-composer" onSubmit={handleSubmit}>
        {drafts.map((draft,index) => <div className="pg-draft" key={index}>
          <div className="pg-draft-label"><span>USER {drafts.length > 1 ? index + 1 : ""}</span>{drafts.length > 1 && <button type="button" onClick={() => setDrafts(current => current.filter((_,i) => i !== index))} aria-label="حذف حقل الرسالة"><TrashIcon/></button>}</div>
          <textarea value={draft} onChange={event => setDrafts(current => current.map((item,i) => i === index ? event.target.value : item))} onKeyDown={handleDraftKey} placeholder="اكتب رسالة المستخدم..." rows={2} disabled={busy}/>
        </div>)}
        <div className="pg-composer-footer">
          <div className="pg-composer-tools">
            <button type="button" className="pg-secondary-button" onClick={() => setDrafts(current => [...current, ""])} disabled={busy}><PlusIcon/> إضافة</button>
            <button type="button" className="pg-icon-button" onClick={resetThread} disabled={busy || conversation.length === 0} aria-label="مسح المحادثة"><TrashIcon/></button>
          </div>
          <button type="submit" className="pg-submit-button" disabled={busy || !drafts.some(value => value.trim())}>{busy ? <><span className="pg-spinner"/> جارٍ الإرسال</> : <>إرسال الطلب <SendIcon/></>}</button>
        </div>
      </form>
    </div>
  </main>;
}

function CodeIcon(){return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m8 8-4 4 4 4m8-8 4 4-4 4m-3-11-2 14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>}
function SlidersIcon(){return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h8m4 0h4M4 17h3m4 0h9M12 4v6M9 14v6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/><circle cx="14" cy="7" r="2" stroke="currentColor" strokeWidth="1.7"/><circle cx="9" cy="17" r="2" stroke="currentColor" strokeWidth="1.7"/></svg>}
function SparkIcon(){return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m12 3 1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8L12 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" stroke="currentColor" strokeWidth="1.2"/></svg>}
function CopyIcon(){return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.6"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" stroke="currentColor" strokeWidth="1.6"/></svg>}
function TrashIcon(){return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16m-10 0V4h4v3m4 0-1 13H7L6 7m4 4v5m4-5v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>}
function PlusIcon(){return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>}
function SendIcon(){return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12 14-7-5 14-2-6-7-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/></svg>}
