import { createHmac, randomInt } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { escapeHtml, getOnboardingClients, sendNoxEmail } from "@/lib/onboarding/server";

export const runtime = "nodejs";

export async function POST() {
  try {
    const { adminClient, user } = await getOnboardingClients();
    const { data: state, error } = await adminClient.from("account_onboarding")
      .select("required,email_verified_at,email_code_sent_at")
      .eq("user_id", user.id).maybeSingle();
    if (error || !state || !state.required) return NextResponse.json({ error: "لا توجد عملية تفعيل مطلوبة لهذا الحساب." }, { status: 403 });
    if (state.email_verified_at) return NextResponse.json({ ok: true, verified: true });
    if (state.email_code_sent_at && Date.now() - new Date(state.email_code_sent_at).getTime() < 60_000) {
      return NextResponse.json({ error: "انتظر دقيقة قبل طلب رمز جديد." }, { status: 429 });
    }
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const secret = process.env.SUPABASE_SECRET_KEY;
    if (!secret) throw new Error("Missing server secret.");
    const codeHash = createHmac("sha256", secret).update(`${user.id}:${code}`).digest("hex");
    const { error: updateError } = await adminClient.from("account_onboarding").update({
      email_code_hash: codeHash,
      email_code_expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
      email_code_sent_at: new Date().toISOString(),
      email_attempts: 0,
    }).eq("user_id", user.id).is("email_verified_at", null);
    if (updateError) throw updateError;
    const template = await readFile(join(process.cwd(), "قالب.html"), "utf8");
    const username = escapeHtml(String(user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "مستخدم Nox"));
    const html = template.replaceAll("{{USERNAME}}", username).replaceAll("{{CODE}}", code);
    await sendNoxEmail(user.email || "", "رمز تأكيد حسابك في Nox", html);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "تعذر إرسال رمز التحقق.";
    const status = message === "Authentication required" ? 401 : 500;
    return NextResponse.json({ error: status === 401 ? "سجّل الدخول أولًا." : message }, { status });
  }
}
