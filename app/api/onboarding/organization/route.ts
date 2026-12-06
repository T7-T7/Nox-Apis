import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { escapeHtml, getOnboardingClients, sendNoxEmail } from "@/lib/onboarding/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { name?: string; kind?: string };
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const kind = body.kind;
    if (name.length < 2 || name.length > 100 || (kind !== "organization" && kind !== "company")) {
      return NextResponse.json({ error: "أدخل اسمًا من حرفين إلى 100 حرف واختر مؤسسة أو شركة." }, { status: 400 });
    }

    const { userClient, adminClient, user } = await getOnboardingClients();
    const { data: state, error: stateError } = await adminClient.from("account_onboarding")
      .select("required,email_verified_at,mfa_verified_at,organization_id,welcome_sent_at,welcome_claimed_at")
      .eq("user_id", user.id).maybeSingle();
    if (stateError || !state?.required) return NextResponse.json({ error: "لا توجد عملية تفعيل مطلوبة." }, { status: 403 });
    if (!state.email_verified_at || !state.mfa_verified_at) return NextResponse.json({ error: "أكمل تأكيد البريد والمصادقة الثنائية أولًا." }, { status: 403 });

    let organizationId = state.organization_id as string | null;
    if (!organizationId) {
      const [{ data: assurance }, { data: factors }] = await Promise.all([
        userClient.auth.mfa.getAuthenticatorAssuranceLevel(),
        userClient.auth.mfa.listFactors(),
      ]);
      if (assurance?.currentLevel !== "aal2" || !factors?.totp?.some(factor => factor.status === "verified")) {
        return NextResponse.json({ error: "جلسة المصادقة الثنائية غير مؤكدة. أعد التحقق من تطبيق المصادقة." }, { status: 403 });
      }
      const { data, error } = await userClient.rpc("bmg_complete_onboarding_organization", { p_name: name, p_kind: kind });
      if (error || typeof data !== "string") {
        console.error("[onboarding] organization creation failed:", error?.message);
        return NextResponse.json({ error: "تعذر إنشاء المؤسسة. تحقق من الاسم وحاول مرة أخرى." }, { status: 400 });
      }
      organizationId = data;
    }

    const { data: latest, error: latestError } = await adminClient.from("account_onboarding")
      .select("welcome_sent_at,welcome_claimed_at")
      .eq("user_id", user.id).maybeSingle();
    if (latestError) throw latestError;

    if (!latest?.welcome_sent_at) {
      const nowMs = Date.now();
      const cutoff = new Date(nowMs - 10 * 60_000).toISOString();
      const { data: claimed, error: claimError } = await adminClient.from("account_onboarding")
        .update({ welcome_claimed_at: new Date(nowMs).toISOString() })
        .eq("user_id", user.id)
        .is("welcome_sent_at", null)
        .or(`welcome_claimed_at.is.null,welcome_claimed_at.lt.${cutoff}`)
        .select("user_id").maybeSingle();
      if (claimError) throw claimError;
      if (claimed) {
        const template = await readFile(join(process.cwd(), "قالب2.html"), "utf8");
        const username = escapeHtml(String(user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "مستخدم Nox"));
        const html = template.replaceAll("{{USERNAME}}", username).replaceAll("{{LOGIN_URL}}", "https://nox.bmg-inc.web.id/dashboard");
        try {
          await sendNoxEmail(user.email || "", "مرحبًا بك في Nox", html);
          await adminClient.from("account_onboarding").update({ welcome_sent_at: new Date().toISOString() }).eq("user_id", user.id);
        } catch (emailError) {
          console.error("[onboarding] welcome email pending retry:", emailError);
          return NextResponse.json({ ok: true, organizationId, welcomePending: true });
        }
      }
    }
    return NextResponse.json({ ok: true, organizationId, welcomePending: !latest?.welcome_sent_at });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: message === "Authentication required" ? "سجّل الدخول أولًا." : "تعذر إكمال إعداد المؤسسة." }, { status: message === "Authentication required" ? 401 : 500 });
  }
}
