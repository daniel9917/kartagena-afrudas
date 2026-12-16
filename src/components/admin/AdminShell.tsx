"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@/lib/admin/auth-actions";

type AdminUser = { email: string; role: "ADMIN" | "MOD" };

const NAV = [
  { href: "/admin/products", label: "Productos", adminOnly: false },
  { href: "/admin/calendar", label: "Calendario", adminOnly: false },
  { href: "/admin/personalizar", label: "Personalizar", adminOnly: true },
  { href: "/admin/users/new", label: "Crear usuario mod", adminOnly: true },
] as const;

export function AdminShell({ user, children }: { user: AdminUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("ka_admin_sidebar");
    if (saved === "collapsed") setCollapsed(true);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("ka_admin_sidebar", collapsed ? "collapsed" : "expanded");
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const items = NAV.filter((item) => !item.adminOnly || user.role === "ADMIN");

  return (
    <div className={`admin-shell${collapsed ? " is-collapsed" : ""}`}>
      <button
        type="button"
        className="admin-mobile-bar"
        aria-expanded={mobileOpen}
        aria-controls="admin-sidebar"
        onClick={() => setMobileOpen((v) => !v)}
      >
        <span className="admin-mobile-bar__brand">Kartagena Afrudas</span>
        <span className="admin-mobile-bar__toggle">{mobileOpen ? "Cerrar" : "Menú"}</span>
      </button>

      {mobileOpen && <button type="button" className="admin-backdrop" aria-label="Cerrar menú" onClick={() => setMobileOpen(false)} />}

      <aside id="admin-sidebar" className={`admin-sidebar${mobileOpen ? " is-open" : ""}`}>
        <div className="admin-sidebar__top">
          <Link href="/admin/products" className="admin-sidebar__brand" aria-label="Panel administrativo">
            <Image src="/assets/brand/ka-isotype_mono-cream_v2.webp" alt="" width={36} height={36} className="admin-sidebar__mark" />
            <span className="admin-sidebar__brand-text">
              <span className="admin-sidebar__brand-name">Kartagena Afrudas</span>
              <span className="admin-sidebar__brand-sub">Panel</span>
            </span>
          </Link>
          <button
            type="button"
            className="admin-collapse-btn"
            aria-label={collapsed ? "Expandir panel lateral" : "Colapsar panel lateral"}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((v) => !v)}
          >
            <span aria-hidden="true" className="admin-collapse-btn__icon">{collapsed ? "»" : "«"}</span>
          </button>
        </div>

        <nav className="admin-nav" aria-label="Navegación administrativa">
          {items.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/") || (item.href === "/admin/products" && pathname.startsWith("/admin/products"));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`admin-nav__link${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
                title={item.label}
              >
                <span className="admin-nav__dot" aria-hidden="true" />
                <span className="admin-nav__label">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar__bottom">
          <p className="admin-sidebar__user" title={user.email}>
            <span className="admin-sidebar__user-email">{user.email}</span>
            <span className="admin-sidebar__user-role">{user.role === "ADMIN" ? "Admin" : "Mod"}</span>
          </p>
          <form action={logoutAction}>
            <button type="submit" className="admin-logout" title="Cerrar sesión">
              <span className="admin-nav__dot" aria-hidden="true" />
              <span className="admin-nav__label">Cerrar sesión</span>
            </button>
          </form>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-main__inner">{children}</div>
      </main>
    </div>
  );
}
