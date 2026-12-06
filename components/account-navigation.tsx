"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Props = { name: string; email: string; avatarUrl?: string | null };

const links = [
  ["/dashboard", "نظرة عامة", "WORKSPACE"],
  ["/settings", "الإعدادات", "ACCOUNT"],
  ["/help/getting-started", "مركز المساعدة", "GUIDE"],
  ["/help/api-keys", "مفاتيح API", "SECURITY"],
  ["/", "الصفحة الرئيسية", "NOX"],
] as const;

const styles = `
.nox-account-header{position:relative;z-index:60;height:68px;display:flex;align-items:center;justify-content:space-between;padding:0 max(22px,calc((100vw - 1320px)/2));border-bottom:1px solid #262626;background:rgba(0,0,0,.96);backdrop-filter:blur(14px);direction:rtl}
.nox-account-brand{display:flex;align-items:center;gap:10px;color:#ededed}.nox-account-brand img{width:35px;height:35px;object-fit:contain}.nox-account-brand-copy{display:grid;gap:4px}.nox-account-brand-copy strong{font:700 14px/1 Arial,sans-serif;letter-spacing:1.7px}.nox-account-brand-copy small{color:#777;font:8px/1 Arial,sans-serif;letter-spacing:1px}
.nox-account-menu{position:relative}.nox-account-trigger{min-width:76px;height:48px;display:flex;align-items:center;justify-content:center;gap:10px;padding:4px 11px 4px 6px;border:1px solid #303030;border-radius:999px;background:#0b0b0b;color:#eee;cursor:pointer;transition:border-color .18s,background .18s}.nox-account-trigger:hover,.nox-account-trigger[aria-expanded=true]{border-color:#666;background:#111}.nox-account-trigger:focus-visible{outline:2px solid #888;outline-offset:3px}.nox-account-avatar-frame{width:36px;height:36px;display:grid;place-items:center;overflow:hidden;border:1px solid #555;border-radius:50%;background:#171717;color:#eee;font:600 13px Arial,sans-serif;box-shadow:inset 0 0 0 3px #0b0b0b}.nox-account-avatar-frame img{width:100%;height:100%;object-fit:cover}.nox-account-chevron{width:13px;height:13px;display:block;flex:0 0 auto;color:#aaa;transition:transform .22s ease,color .18s}.nox-account-trigger[aria-expanded=true] .nox-account-chevron{transform:rotate(180deg);color:#fff}
.nox-account-popover{position:absolute;top:calc(100% + 12px);inset-inline-end:0;width:min(290px,calc(100vw - 28px));padding:9px;border:1px solid #303030;border-radius:11px;background:#080808;box-shadow:0 18px 55px rgba(0,0,0,.62);animation:noxMenuIn .14s ease-out}@keyframes noxMenuIn{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}
.nox-account-profile{display:flex;align-items:center;gap:11px;padding:10px 9px 13px;border-bottom:1px solid #242424;margin-bottom:7px}.nox-account-profile-avatar{width:38px;height:38px;display:grid;place-items:center;overflow:hidden;flex:0 0 auto;border:1px solid #343434;border-radius:50%;background:#151515;color:#ddd;font:600 12px Arial,sans-serif}.nox-account-profile-avatar img{width:100%;height:100%;object-fit:cover}.nox-account-profile-copy{display:grid;gap:5px;min-width:0}.nox-account-profile-copy strong,.nox-account-profile-copy small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nox-account-profile-copy strong{color:#ededed;font-size:12px;font-weight:600}.nox-account-profile-copy small{color:#777;font-size:10px;direction:ltr;text-align:right}
.nox-account-menu-link{min-height:43px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 10px;border-radius:7px;color:#a1a1a1;font-size:12px;transition:background .15s,color .15s}.nox-account-menu-link:hover,.nox-account-menu-link[aria-current=page]{background:#141414;color:#ededed}.nox-account-menu-link span:last-child{color:#666;font:9px Arial,sans-serif;letter-spacing:.2px}
@media(max-width:600px){.nox-account-header{height:62px;padding-inline:15px}.nox-account-brand img{width:32px;height:32px}.nox-account-brand-copy strong{font-size:13px}.nox-account-trigger{min-width:70px;height:43px}.nox-account-avatar-frame{width:33px;height:33px}}@media(prefers-reduced-motion:reduce){.nox-account-popover{animation:none}.nox-account-menu-link{transition:none}}
`;

export default function AccountNavigation({ name, email, avatarUrl }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const initial = (name || email || "N").trim().charAt(0).toUpperCase();

  useEffect(() => {
    const outside = (event: MouseEvent) => { if (root.current && !root.current.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", outside); document.removeEventListener("keydown", escape); };
  }, []);

  return <>
    <style>{styles}</style>
    <header className="nox-account-header">
      <Link href="/dashboard" className="nox-account-brand" aria-label="Nox - نظرة عامة">
        <span className="nox-account-brand-copy"><strong>NOX</strong><small>NEXUS OF XPERIENCE</small></span>
        <img src="/brand/logo_nox.png" alt="" />
      </Link>
      <div className="nox-account-menu" ref={root}>
        <button className="nox-account-trigger" type="button" aria-label="قائمة الحساب والتنقل" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}>
          {avatarUrl ? <span className="nox-account-avatar-frame"><img src={avatarUrl} alt="" referrerPolicy="no-referrer" /></span> : <span className="nox-account-avatar-frame">{initial}</span>}<svg className="nox-account-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 6 4.5 4 4.5-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        {open ? <div className="nox-account-popover" role="menu">
          <div className="nox-account-profile">
            <span className="nox-account-profile-avatar">{avatarUrl ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer" /> : initial}</span>
            <span className="nox-account-profile-copy"><strong>{name || "مستخدم Nox"}</strong><small>{email}</small></span>
          </div>
          {links.map(([href, label, detail]) => <Link key={href} href={href} role="menuitem" className="nox-account-menu-link" aria-current={pathname === href ? "page" : undefined} onClick={() => setOpen(false)}><span>{label}</span><span>{detail}</span></Link>)}
        </div> : null}
      </div>
    </header>
  </>;
}
