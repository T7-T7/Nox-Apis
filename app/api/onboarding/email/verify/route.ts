import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOnboardingClients } from "@/lib/onboarding/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { code?: string };
    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!/^\d{6}$/.test(code)) return NextResponse.json({ error: "أدخل رمز التحقق المكوّن من 6 أرقام." }, { status: 400 });
    const { adminClient, user } = await getOnboardingClients();
    const { data: state, error } = await adminClient.from("account_onboarding")
      .select("required,email_verified_at,email_code_hash,email_code_expires_at,email_attempts")
      .eq("user_id", user.id).maybeSingle();
    if (error || !state || !state.required) return NextResponse.json({ error: "لا توجد عملية تفعيل مطلوبة." }, { status: 403 });
    if (state.email_verified_at) return NextResponse.json({ ok: true, verified: true });
    if (!state.email_code_hash || !state.email_code_expires_at || new Date(state.email_code_expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "انتهت صلاحية الرمز. اطلب رمزًا جديدًا." }, { status: 400 });
    }
    if ((state.email_attempts || 0) >= 5) return NextResponse.json({ error: "تم تجاوز عدد المحاولات. اطلب رمزًا جديدًا." }, { status: 429 });
    const secret = process.env.SUPABASE_SECRET_KEY;
    if (!secret) throw new Error("Missing server secret.");
    const expected = Buffer.from(state.email_code_hash, "hex");
    const actual = Buffer.from(createHmac("sha256", secret).update(`${user.id}:${code}`).digest("hex"), "hex");
    const valid = expected.length === actual.length && timingSafeEqual(expected, actual);
    if (!valid) {
      await adminClient.from("account_onboarding").update({ email_attempts: (state.email_attempts || 0) + 1 }).eq("user_id", user.id);
      return NextResponse.json({ error: "رمز التحقق غير صحيح." }, { status: 400 });
    }
    const { error: updateError } = await adminClient.from("account_onboarding").update({
      email_verified_at: new Date().toISOString(), email_code_hash: null, email_code_expires_at: null, email_attempts: 0,
    }).eq("user_id", user.id);
    if (updateError) throw updateError;
    return NextResponse.json({ ok: true, verified: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: message === "Authentication required" ? "سجّل الدخول أولًا." : "تعذر التحقق من الرمز." }, { status: message === "Authentication required" ? 401 : 500 });
  }
}
