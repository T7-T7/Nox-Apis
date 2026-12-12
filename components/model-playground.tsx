"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";

type ModelId = "chatgpt" | "gemini" | "gptfree";
type Role = "user" | "assistant";
type Message = { id: string; role: Role; content: string };
type Thread = { messages: Message[]; sessionId: string | null; latency: number | null; rate: number | null };
const MODELS = [
  { id: "chatgpt" as const, label: "ChatGPT", model: "GPT-6", endpoint: "/api/v1/ai/chatgpt" },
  { id: "gemini" as const, label: "Gemini", model: "Gemini", endpoint: "/api/v1/ai/gemini" },
  { id: "gptfree" as const, label: "GPTFree", model: "GPTFree", endpoint: "/api/v1/ai/gptfree" },
];
const EMPTY: Thread = { messages: [], sessionId: null, latency: null, rate: null };
const makeId = () => typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()) + Math.random();

export default function ModelPlayground() {
  const [model, setModel] = useState<ModelId>("chatgpt");
  const [threads, setThreads] = useState<Record<ModelId, Thread>>({ chatgpt: { ...EMPTY }, gemini: { ...EMPTY }, gptfree: { ...EMPTY } });
  const [system, setSystem] = useState("");
  const [drafts, setDrafts] = useState([""]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [activeMessage, setActiveMessage] = useState<string | null>(null);
  const current = MODELS.find(item => item.id === model)!;
  const thread = threads[model];

  function setThread(next: (value: Thread) => Thread) {
    setThreads(value => ({ ...value, [model]: next(value[model]) }));
  }

  function extractText(value: unknown): string {
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
        try {
          const parsed = JSON.parse(trimmed) as Record<string, unknown>;
          if (parsed.success === true && typeof parsed.response === "string") return parsed.response;
          if (parsed.success === true && parsed.result && typeof parsed.result === "object" && typeof (parsed.result as Record<string, unknown>).message === "string") {
            return (parsed.result as Record<string, unknown>).message as string;
          }
        } catch { /* Keep model-authored JSON unchanged. */ }
      }
      return value;
    }
    if (value && typeof value === "object") {
      const object = value as Record<string, unknown>;
      if (typeof object.message === "string") return object.message;
      if (typeof object.response === "string") return object.response;
    }
    return "";
  }

  async function sendPrompt(prompt: string, previous: Thread): Promise<Thread> {
    const started = performance.now();
    const userMessage: Message = { id: makeId(), role: "user", content: prompt };
    const withUser = { ...previous, messages: [...previous.messages, userMessage] };
    setThreads(value => ({ ...value, [model]: withUser }));
    const history = withUser.messages;
    const message = system.trim() ? "تعليمات النظام:\n" + system.trim() + "\n\nرسالة المستخدم:\n" + prompt : prompt;
    let payload: Record<string, unknown>;
    if (model === "gemini") {
      payload = { prompt, instruction: system.trim() || undefined, sessionId: previous.sessionId || undefined };
    } else if (model === "chatgpt") {
      payload = { message, model: "GPT-6", sessionId: previous.sessionId || undefined };
    } else {
      payload = { message, history: history.slice(0, -1).map(item => ({ type: item.role === "assistant" ? "agent" : "user", content: item.content })) };
    }

    const response = await fetch(current.endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" },
      credentials: "same-origin", cache: "no-store", body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok || data.success === false) throw new Error(typeof data.error === "string" ? data.error : "تعذر تنفيذ الطلب. حاول مرة أخرى.");
    const result = model === "chatgpt"
      ? extractText(data.result)
      : extractText(data.response);
    if (!result.trim()) throw new Error("الخدمة لم تُرجع نصًا صالحًا.");
    const elapsed = Math.max(1, Math.round(performance.now() - started));
    const approximateTokens = Math.max(1, Math.round(result.length / 4));
    const next: Thread = {
      messages: [...withUser.messages, { id: makeId(), role: "assistant", content: result }],
      sessionId: typeof data.sessionId === "string" ? data.sessionId : previous.sessionId,
      latency: elapsed,
      rate: Math.round(approximateTokens / (elapsed / 1000)),
    };
    setThreads(value => ({ ...value, [model]: next }));
    return next;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompts = drafts.map(value => value.trim()).filter(Boolean);
    if (!prompts.length || busy) return;
    setBusy(true); setError(""); setDrafts([""]);
    try {
      let next = thread;
      for (const prompt of prompts) next = await sendPrompt(prompt, next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع.");
    } finally { setBusy(false); }
  }

  function addDraft() { setDrafts(value => [...value, ""]); }
  function changeDraft(index: number, value: string) { setDrafts(items => items.map((item, i) => i === index ? value : item)); }
  function removeDraft(index: number) { setDrafts(items => items.filter((_, i) => i !== index)); }
  function reset() {
    if (busy) return;
    setThreads(value => ({ ...value, [model]: { ...EMPTY } }));
    setError("");
  }
  function removeMessage(id: string) {
    setThread(value => ({ ...value, messages: value.messages.filter(item => item.id !== id) }));
    setActiveMessage(null);
  }
  function editMessage(id: string) {
    const message = thread.messages.find(item => item.id === id);
    if (!message) return;
    if (message.role === "user") {
      setDrafts(value => [...value, message.content]);
      removeMessage(id);
    } else {
      void navigator.clipboard?.writeText(message.content);
      setActiveMessage(null);
    }
  }
  function onEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return <main className="nox-playground" dir="rtl">
    <form className="pg-workspace" onSubmit={submit} dir="rtl">
      <div className="pg-model-row">
        <label className="pg-model-picker">
          <select value={model} onChange={event => { setModel(event.target.value as ModelId); setError(""); setActiveMessage(null); }} disabled={busy}>
            {MODELS.map(item => <option value={item.id} key={item.id}>{item.model}</option>)}
          </select><span className="pg-select-arrows" aria-hidden="true"><svg viewBox="0 0 16 20"><path d="m3 7 5-5 5 5M3 13l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
        </label>
        <button type="button" className={showCode ? "pg-square active" : "pg-square"} onClick={() => setShowCode(value => !value)} aria-label="عرض مسار الطلب"><CodeIcon/></button>
        <button type="button" className={showSettings ? "pg-square active" : "pg-square"} onClick={() => setShowSettings(value => !value)} aria-label="الإعدادات"><SettingsIcon/></button>
      </div>

      {showCode && <div className="pg-code"><span>POST</span><code>{current.endpoint}</code><small>يتم تنفيذ الطلب عبر خادم Nox.</small></div>}
      {showSettings && <div className="pg-settings"><strong>إعدادات الطلب</strong><p>الخدمة: {current.label} · النموذج: {current.model}</p><p>المحادثة مستقلة عن بقية النماذج.</p></div>}

      <section className="pg-system">
        <label htmlFor="pg-system">تعليمات النظام</label>
        <textarea id="pg-system" value={system} onChange={event => setSystem(event.target.value)} placeholder="اكتب تعليمات اختيارية للنموذج..." rows={2}/>
      </section>

      <section className="pg-messages" aria-live="polite">
        {thread.messages.map((item, index) => <article key={item.id} className={"pg-turn " + item.role + (activeMessage === item.id ? " focused" : "")} onClick={() => setActiveMessage(activeMessage === item.id ? null : item.id)}>
          <div className="pg-turn-head"><span>{(item.role === "user" ? "المستخدم" : "المساعد")}</span>
            {activeMessage === item.id && <div className="pg-turn-actions">
              <button type="button" onClick={event => { event.stopPropagation(); editMessage(item.id); }} aria-label={item.role === "assistant" ? "نسخ الرد" : "تعديل الرسالة"}>{item.role === "assistant" ? <CopyIcon/> : <EditIcon/>}</button>
              <button type="button" onClick={event => { event.stopPropagation(); removeMessage(item.id); }} aria-label="حذف الرسالة"><RemoveIcon/></button>
            </div>}
          </div>
          <div className="pg-turn-content">{item.content}</div>
        </article>)}
        {busy && <article className="pg-turn assistant"><div className="pg-turn-head">المساعد</div><div className="pg-thinking"><i/><i/><i/> جارٍ إنشاء الرد...</div></article>}
      </section>

      {thread.latency !== null && <div className="pg-performance"><span>{thread.latency} ms</span><b className="pg-performance-mark"><NoxPulse/></b><span>{thread.rate} رمز/ث <small>تقريبًا</small></span></div>}
      {error && <div className="pg-error" role="alert">{error}</div>}

      <section className="pg-composer">
        {drafts.map((draft, index) => <div className="pg-user-input" key={index}>
          <div className="pg-input-label"><span>المستخدم</span>{drafts.length > 1 && <button type="button" onClick={() => removeDraft(index)} aria-label="حذف حقل الرسالة"><RemoveIcon/></button>}</div>
          <textarea value={draft} onChange={event => changeDraft(index, event.target.value)} onKeyDown={onEnter} placeholder="اكتب رسالتك هنا..." rows={2} disabled={busy}/>
        </div>)}
      </section>

      <footer className="pg-actions">
        <div className="pg-left-actions">
          <button type="button" className="pg-add" onClick={addDraft} disabled={busy}><PlusIcon/> إضافة رسالة</button>
          <button type="button" className="pg-delete" onClick={reset} disabled={busy || thread.messages.length === 0} aria-label="مسح المحادثة"><TrashIcon/></button>
        </div>
        <button type="submit" className="pg-submit" disabled={busy || !drafts.some(value => value.trim())}>{busy ? "جارٍ الإرسال..." : "إرسال"}</button>
      </footer>
    </form>
  </main>;
}

function CodeIcon(){return <svg viewBox="0 0 24 24"><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>}
function SettingsIcon(){return <svg viewBox="0 0 24 24"><path d="M4 7h7m4 0h5M4 17h3m4 0h9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><circle cx="13" cy="7" r="2" fill="none" stroke="currentColor" strokeWidth="1.8"/><circle cx="9" cy="17" r="2" fill="none" stroke="currentColor" strokeWidth="1.8"/></svg>}
function PlusIcon(){return <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>}
function TrashIcon(){return <svg viewBox="0 0 24 24"><path d="M4 7h16m-10 0V4h4v3m4 0-1 13H7L6 7m4 4v5m4-5v5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>}
function EditIcon(){return <svg viewBox="0 0 24 24"><path d="m4 16.5-.8 4.3 4.3-.8L20 7.5 16.5 4 4 16.5Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/></svg>}
function RemoveIcon(){return <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.7"/><path d="M8 12h8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>}
function CopyIcon(){return <svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" fill="none" stroke="currentColor" strokeWidth="1.7"/></svg>}

function NoxPulse(){return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 17h6l3-8 5 15 3-7h7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="4" cy="17" r="2" fill="#35A7FF"/><circle cx="28" cy="17" r="2" fill="#35A7FF"/></svg>}

function NoxMark(){return <svg className="pg-brand-mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M6 25V7h5l10 12V7h5v18h-5L11 13v12H6Z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"/><circle cx="25" cy="7" r="3" fill="#35A7FF"/><circle cx="7" cy="25" r="2.5" fill="#35A7FF"/></svg>}
