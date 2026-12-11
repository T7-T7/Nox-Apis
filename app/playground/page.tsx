import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AccountNavigation from "@/components/account-navigation";
import ModelPlayground from "@/components/model-playground";
import "./playground.css";

export const dynamic = "force-dynamic";

export default async function PlaygroundPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) redirect("/login?error=configuration");
  const cookieStore = await cookies();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: items => {
        try { items.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); }
        catch { /* Session refresh is handled by the auth proxy. */ }
      },
    },
  });
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/login?next=%2Fplayground");
  const user = data.user;
  const metadata = user.user_metadata ?? {};
  const name = (typeof metadata.full_name === "string" && metadata.full_name) ||
    (typeof metadata.name === "string" && metadata.name) || user.email?.split("@")[0] || "مستخدم Nox";
  const avatarUrl = typeof metadata.avatar_url === "string" ? metadata.avatar_url :
    typeof metadata.picture === "string" ? metadata.picture : null;

  return <div className="nox-playground-page" dir="rtl">
    <AccountNavigation title="اختبار النماذج" name={name} email={user.email ?? ""} avatarUrl={avatarUrl}/>
    <ModelPlayground/>
  </div>;
}
