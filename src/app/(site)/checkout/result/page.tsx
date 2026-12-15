import type { Metadata } from "next";
import { PaymentResult } from "@/components/checkout/PaymentResult";

export const metadata: Metadata = {
  title: "Estado del pago",
  robots: { index: false, follow: false },
  alternates: { canonical: "/checkout/result" },
};

type CheckoutResultPageProps = {
  searchParams: Promise<{ id?: string | string[] }>;
};

export default async function CheckoutResultPage({
  searchParams,
}: CheckoutResultPageProps) {
  const params = await searchParams;
  const transactionId =
    typeof params.id === "string"
      ? params.id
      : Array.isArray(params.id)
        ? (params.id[0] ?? null)
        : null;

  return (
    <section className="section surface-cream" aria-labelledby="estado-pago">
      <div className="wrap checkout-result">
        <p className="craft-note">Kartagena Afrudas</p>
        <h1 className="h1" id="estado-pago">
          Estado de tu pago.
        </h1>
        <PaymentResult transactionId={transactionId} />
      </div>
    </section>
  );
}
