"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Props = { title?: string; name: string; email: string; avatarUrl?: string | null };
const links = [
  ["/dashboard", "نظرة عامة", "WORKSPACE"],
  ["/keys", "مفاتيح API", "DEVELOPMENT"],
  ["/playground", "اختبار النماذج", "DEVELOPMENT"],
  ["/docs", "المستندات", "DEVELOPMENT"],
  ["/organizations", "المؤسسات", "WORKSPACE"],
  ["/settings", "الإعدادات", "ACCOUNT"],
] as const;

const styles = `
.nox-account-header{position:sticky;top:0;z-index:80;height:66px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 max(18px,calc((100vw - 1120px)/2));border-bottom:1px solid #292929;background:#000;color:#ededed;direction:rtl;transform:translateY(0);transition:transform .2s ease}
.nox-account-header[data-hidden=true]{transform:translateY(-105%)}
.nox-account-title{grid-column:2;margin:0;color:#ededed;font-size:15px;font-weight:650;white-space:nowrap}
.nox-account-actions{display:flex;align-items:center;gap:10px}.nox-account-actions.start{grid-column:1;justify-self:start}.nox-account-actions.end{grid-column:3;justify-self:end}
.nox-account-menu-button{width:40px;height:40px;display:grid;place-items:center;border:1px solid #303030;border-radius:10px;background:#0a0a0a;color:#ddd;cursor:pointer;transition:border-color .16s,background .16s}
.nox-account-menu-button:hover,.nox-account-menu-button[aria-expanded=true]{border-color:#666;background:#141414}
.nox-account-menu-button:focus-visible{outline:2px solid #888;outline-offset:3px}
.nox-account-menu-button svg{width:18px;height:18px}
.nox-account-avatar{width:40px;height:40px;display:grid;place-items:center;overflow:hidden;border:1px solid #444;border-radius:50%;background:#151515;color:#eee;font-size:13px;font-weight:600}
.nox-account-avatar img{width:100%;height:100%;object-fit:cover}
.nox-account-popover{position:absolute;top:calc(100% + 9px);inset-inline-start:18px;width:min(285px,calc(100vw - 30px));padding:9px;border:1px solid #303030;border-radius:11px;background:#080808;box-shadow:0 18px 55px #000b;animation:noxMenuIn .14s ease-out}
@keyframes noxMenuIn{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}
.nox-account-profile{display:flex;align-items:center;gap:11px;padding:10px 9px 13px;border-bottom:1px solid #242424;margin-bottom:7px}
.nox-account-profile-avatar{width:38px;height:38px;display:grid;place-items:center;overflow:hidden;flex:0 0 auto;border:1px solid #343434;border-radius:50%;background:#151515;color:#ddd;font-size:12px}
.nox-account-profile-avatar img{width:100%;height:100%;object-fit:cover}
.nox-account-profile-copy{display:grid;gap:5px;min-width:0}.nox-account-profile-copy strong,.nox-account-profile-copy small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nox-account-profile-copy strong{font-size:12px;font-weight:600}.nox-account-profile-copy small{color:#888;font-size:10px;direction:ltr;text-align:right}
.nox-account-menu-link{min-height:42px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 10px;border-radius:7px;color:#aaa;font-size:12px;transition:background .15s,color .15s}
.nox-account-menu-link:hover,.nox-account-menu-link[aria-current=page]{background:#151515;color:#fff}.nox-account-menu-link span:last-child{color:#666;font:9px Arial,sans-serif;letter-spacing:.3px}
@media(max-width:600px){.nox-account-header{height:60px;padding-inline:14px}.nox-account-title{font-size:14px}.nox-account-menu-button,.nox-account-avatar{width:37px;height:37px}}
@media(prefers-reduced-motion:reduce){.nox-account-header,.nox-account-popover,.nox-account-menu-link{transition:none;animation:none}}
`;

export default function AccountNavigation({ title = "Nox", name, email, avatarUrl }: Props) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const initial = (name || email || "N").trim().charAt(0).toUpperCase();

  useEffect(() => {
    let previous = window.scrollY;
    const onScroll = () => {
      const current = window.scrollY;
      if (current < 12) setHidden(false);
      else if (current > previous + 3) setHidden(true);
      else if (current < previous - 3) setHidden(false);
      previous = current;
    };
    const outside = (event: MouseEvent) => { if (root.current && !root.current.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => { window.removeEventListener("scroll", onScroll); document.removeEventListener("mousedown", outside); document.removeEventListener("keydown", escape); };
  }, []);

  return <>
    <style>{styles}</style>
    <header className="nox-account-header" data-hidden={hidden}>
      <div className="nox-account-actions start" ref={root}>
        <button className="nox-account-menu-button" type="button" aria-label="فتح قائمة التنقل" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
        </button>
        {open ? <div className="nox-account-popover" role="menu">
          <div className="nox-account-profile">
            <span className="nox-account-profile-avatar">{avatarUrl ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer"/> : initial}</span>
            <span className="nox-account-profile-copy"><strong>{name || "مستخدم Nox"}</strong><small>{email}</small></span>
          </div>
          {links.map(([href, label, detail]) => <Link key={href} href={href} role="menuitem" className="nox-account-menu-link" aria-current={pathname === href ? "page" : undefined} onClick={() => setOpen(false)}><span>{label}</span><span>{detail}</span></Link>)}
        </div> : null}
      </div>
      <h1 className="nox-account-title">{title}</h1>
      <div className="nox-account-actions end"><span className="nox-account-avatar">{avatarUrl ? <img src={avatarUrl} alt="صورة الحساب" referrerPolicy="no-referrer"/> : initial}</span></div>
    </header>
  </>;
}
