import type { PaymentIntentInput, PaymentResult } from "@/lib/commerce/types";

export interface PaymentGateway {
  createPayment(input: PaymentIntentInput): Promise<PaymentResult>;
}

export const paymentGateway: PaymentGateway = {
  async createPayment(input) {
    if (input.amountCop <= 0) {
      throw new Error("El total del pedido no es válido.");
    }

    return {
      status: "succeeded",
      providerReference: `mock-${crypto.randomUUID()}`,
    };
  },
};
