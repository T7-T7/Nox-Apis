import { NextResponse } from "next/server";
import { getOnboardingClients } from "@/lib/onboarding/server";

export const runtime = "nodejs";

export async function POST() {
  try {
    const { userClient, adminClient, user } = await getOnboardingClients();
    const { data: state } = await adminClient.from("account_onboarding").select("required,email_verified_at")
      .eq("user_id", user.id).maybeSingle();
    if (!state?.required || !state.email_verified_at) return NextResponse.json({ error: "أكد بريدك الإلكتروني أولًا." }, { status: 403 });
    const [{ data: assurance, error: assuranceError }, { data: factors, error: factorsError }] = await Promise.all([
      userClient.auth.mfa.getAuthenticatorAssuranceLevel(),
      userClient.auth.mfa.listFactors(),
    ]);
    const verifiedTotp = factors?.totp?.some(factor => factor.status === "verified");
    if (assuranceError || factorsError || assurance?.currentLevel !== "aal2" || !verifiedTotp) {
      return NextResponse.json({ error: "أكمل التحقق من تطبيق المصادقة قبل المتابعة." }, { status: 403 });
    }
    const { error } = await adminClient.from("account_onboarding").update({ mfa_verified_at: new Date().toISOString() }).eq("user_id", user.id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: message === "Authentication required" ? "سجّل الدخول أولًا." : "تعذر تأكيد المصادقة الثنائية." }, { status: message === "Authentication required" ? 401 : 500 });
  }
}
