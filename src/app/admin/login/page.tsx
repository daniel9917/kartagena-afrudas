import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LoginForm } from "./LoginForm";
import { getAdminLoginBackground } from "@/lib/admin/login-background-server";

export const metadata: Metadata = {
  title: "Acceso administrativo",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ next?: string }> };

export default async function AdminLoginPage({ searchParams }: Props) {
  const { next } = await searchParams;
  const backgroundImage = await getAdminLoginBackground();
  return (
    <main className="admin-login">
      <div className="admin-login__card">
        <div className="admin-login__bg" style={{ backgroundImage: `url("${backgroundImage}")` }} aria-hidden="true" />
        <div className="admin-login__content">
          <Link href="/" className="admin-login__brand" aria-label="Volver al inicio">
            <Image src="/assets/brand/ka-isotype-transparent_v2.webp" alt="" width={56} height={56} />
            <span className="eyebrow admin-login__wordmark">Kartagena Afrudas</span>
          </Link>
          <h1 className="h2" style={{ marginBottom: ".35rem" }}>Pasadizo Secreto</h1>
          <p className="small" style={{ marginBottom: 0 }}>Entre nudos, tejidos, enredos, botones, hilos, ideas, conversaciones... se esconde algo sublime.</p>
          <LoginForm nextPath={next?.startsWith("/admin") ? next : "/admin/products"} />
          <p className="admin-login__back">
            <Link href="/">← Volver al inicio</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
