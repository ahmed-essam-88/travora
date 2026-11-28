/**
 * Provider-independent payment layer.
 * - cash_on_arrival and bank_transfer are manual: an admin/owner verifies them. Nothing is ever "paid" automatically.
 * - gateway: adapter interface only. No gateway is bundled (every real gateway charges processing fees and needs the owner's own merchant account).
 *   A payment is only marked 'verified' by a gateway adapter after the gateway's signed confirmation.
 * Card numbers / CVV are never accepted or stored by this app.
 */
export interface GatewayAdapter {
  name: string;
  createCheckout(p: { bookingRef: string; amountCents: number; currency: string }): Promise<{ url: string; providerRef: string }>;
  verifyWebhook(rawBody: string, headers: Record<string, string>): Promise<{ providerRef: string; paid: boolean } | null>;
}
export function getGateway(): GatewayAdapter | null {
  return null; // PAYMENT_GATEWAY=none by default. Implement an adapter here for your own merchant account.
}
export function ownerPaymentConfig() {
  return {
    business: process.env.OWNER_BUSINESS_NAME || "(not configured)",
    instructions: process.env.OWNER_BANK_INSTRUCTIONS || "(not configured)",
    currency: process.env.OWNER_CURRENCY || "USD",
    gateway: getGateway()?.name ?? "none",
  };
}
