"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import "./admin.css";
import { SOURCE_LABELS } from "../../components/admin/useSettings";

const NAV = [
  { href: "/mp-desk-4q8z2m7", label: "Overview", icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { href: "/mp-desk-4q8z2m7/site", label: "Site & content", icon: "M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1ZM14 6l3 3" },
  { href: "/mp-desk-4q8z2m7/pricing", label: "Pricing", icon: "M12 3v18M16.5 6.5c-.8-1-2.4-1.5-4.5-1.5-2.8 0-4.5 1.3-4.5 3.2 0 4.4 9.4 2.3 9.4 6.6 0 1.9-2 3.2-4.9 3.2-2.2 0-4-.7-4.9-1.9" },
  { href: "/mp-desk-4q8z2m7/tools", label: "Tools", icon: "M14.5 6.5a4 4 0 0 1 5.6 4.6L12 19.2a2 2 0 0 1-2.8 0l-2-2a2 2 0 0 1 0-2.8l8.1-8.1a4 4 0 0 1-.8.1Z" },
];

function NavIcon({ path }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/mp-desk-4q8z2m7/login";
  const [brand, setBrand] = useState({ name: "MyPDF Tools", source: null });

  // The panel has its own chrome: hide the public header/footer.
  useEffect(() => {
    document.body.classList.add("adm-mode");
    return () => document.body.classList.remove("adm-mode");
  }, []);

  // Brand name + storage source for the sidebar (middleware has already
  // verified the session before any of this renders).
  useEffect(() => {
    if (isLogin) return;
    let active = true;
    fetch("/api/admin/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.settings) {
          setBrand({ name: data.settings.siteName, source: data.source });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isLogin, pathname]);

  async function signOut() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    router.replace("/mp-desk-4q8z2m7/login");
    router.refresh();
  }

  if (isLogin) return <div className="padm-login-wrap">{children}</div>;

  return (
    <div className="padm-shell">
      <aside className="padm-side">
        <div className="padm-brand">
          <span className="padm-brand-mark">{(brand.name || "M").charAt(0)}</span>
          <span>
            <span className="padm-brand-name">{brand.name}</span>
            <span className="padm-brand-sub" style={{ display: "block" }}>
              Control room
            </span>
          </span>
        </div>

        <div className="padm-nav-label">Manage</div>
        <nav className="padm-nav">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? "active" : ""}
            >
              <span className="padm-nav-ic"><NavIcon path={item.icon} /></span>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="padm-side-foot">
          {brand.source && (
            <p className="padm-store">
              Settings stored in <b>{SOURCE_LABELS[brand.source] || brand.source}</b>
            </p>
          )}
          <nav className="padm-nav">
            <Link href="/" target="_blank">
              <span className="padm-nav-ic"><NavIcon path="M7 17 17 7M9 7h8v8" /></span>
              View site
            </Link>
            <button type="button" onClick={signOut}>
              <span className="padm-nav-ic"><NavIcon path="M12 3v8M6.3 6.5a8 8 0 1 0 11.4 0" /></span>
              Sign out
            </button>
          </nav>
        </div>
      </aside>
      <div className="padm-main">{children}</div>
    </div>
  );
}
