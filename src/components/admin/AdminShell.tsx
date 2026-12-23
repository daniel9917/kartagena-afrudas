"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { logoutAction } from "@/lib/admin/auth-actions";

type AdminUser = { email: string; role: "ADMIN" | "MOD" };

type IconProps = { className?: string };

function ProductsIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M7 7.5V6a2 2 0 1 1 4 0v1.5" />
      <path d="M3.5 7.5h11l-1 10.5a1 1 0 0 1-1 .9H5.5a1 1 0 0 1-1-.9l-1-10.5Z" />
      <path d="M14.5 11.5h3.8a1 1 0 0 1 1 .86l.7 5.14a1 1 0 0 1-1 1.14h-5" />
    </svg>
  );
}

function CalendarIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.2" />
      <path d="M8 3.5v3M16 3.5v3M3.5 9.5h17" />
      <path d="M8 13h2.2v2.2H8z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function PersonalizeIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h6M14 18h6" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="8" cy="12" r="2" />
      <circle cx="12" cy="18" r="2" />
    </svg>
  );
}

function UserAddIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M15.5 8.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
      <path d="M6.5 19c0-2.8 2.4-4.8 6-4.8 1.1 0 2.1.2 3 .5" />
      <path d="M18 14v5M15.5 16.5h5" />
    </svg>
  );
}

function LogoutIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M9 4.5H6.5A2 2 0 0 0 4.5 6.5v11a2 2 0 0 0 2 2H9" />
      <path d="M13 8l4 4-4 4" />
      <path d="M17 12H9" />
    </svg>
  );
}

function ServicesIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3.5c-2.5 0-4.5 2-4.5 4.5 0 1.6.8 3 2.1 3.8L8 19.5h8l-1.6-7.7A4.5 4.5 0 0 0 16.5 8c0-2.5-2-4.5-4.5-4.5Z" />
      <path d="M9 12h6" />
    </svg>
  );
}

const NAV = [
  { href: "/admin/products", label: "Productos", icon: ProductsIcon, adminOnly: false },
  { href: "/admin/services", label: "Servicios", icon: ServicesIcon, adminOnly: false },
  { href: "/admin/calendar", label: "Calendario", icon: CalendarIcon, adminOnly: false },
  { href: "/admin/personalizar", label: "Personalizar", icon: PersonalizeIcon, adminOnly: true },
  { href: "/admin/users/new", label: "Crear usuario mod", icon: UserAddIcon, adminOnly: true },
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
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`admin-nav__link${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
                title={item.label}
              >
                <span className="admin-nav__icon">
                  <Icon />
                </span>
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
              <span className="admin-nav__icon">
                <LogoutIcon />
              </span>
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
