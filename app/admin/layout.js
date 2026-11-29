"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import "./admin.css";
import { SOURCE_LABELS } from "../../components/admin/useSettings";

const NAV = [
  { href: "/admin", label: "Overview", icon: "▦" },
  { href: "/admin/site", label: "Site & content", icon: "✎" },
  { href: "/admin/pricing", label: "Pricing", icon: "◈" },
  { href: "/admin/tools", label: "Tools", icon: "⚒" },
];

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/admin/login";
  const [brand, setBrand] = useState({ name: "MyPDF Tools", source: null });

  // The panel has its own chrome — hide the public header/footer.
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
    router.replace("/admin/login");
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
              <span className="padm-nav-ic" aria-hidden="true">{item.icon}</span>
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
              <span className="padm-nav-ic" aria-hidden="true">↗</span>
              View site
            </Link>
            <button type="button" onClick={signOut}>
              <span className="padm-nav-ic" aria-hidden="true">⏻</span>
              Sign out
            </button>
          </nav>
        </div>
      </aside>
      <div className="padm-main">{children}</div>
    </div>
  );
}
