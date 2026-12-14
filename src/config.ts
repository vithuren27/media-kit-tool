import raw from "../site.config.json" with { type: "json" };
import { PRODUCTS, type ProductId } from "../shared/products.ts";

/**
 * Seller configuration (site.config.json). Checkout switches itself on only when
 * every item below is filled in; until then the app is free and unlocked, which
 * is what development and self-hosting want.
 */
export interface ProductConfig {
  label: string;
  price: number;
  url: string;
}

export interface SiteConfig {
  site_url: string;
  operator: {
    legal_name: string;
    trade_name: string;
    address: string;
    email: string;
    phone: string;
    privacy_officer: string;
    governing_province: string;
  };
  hosting: { provider: string; email_provider: string };
  checkout: {
    provider_name: string;
    currency: string;
    products: Record<ProductId, ProductConfig>;
    license_public_key: JsonWebKey | null;
    revoked_license_ids: string[];
  };
  legal: {
    terms_effective_date: string;
    privacy_effective_date: string;
    refund_days: number;
    reviewed_by_lawyer: boolean;
  };
}

export const CONFIG = raw as unknown as SiteConfig;

/** What still has to be filled in before checkout can be switched on. */
export function checkoutMissing(c: SiteConfig = CONFIG): string[] {
  const missing: string[] = [];
  const need = (ok: unknown, what: string) => {
    if (!ok) missing.push(what);
  };
  need(c.site_url, "site_url");
  need(c.operator.legal_name, "operator.legal_name");
  need(c.operator.address, "operator.address");
  need(c.operator.email, "operator.email");
  need(c.operator.phone, "operator.phone");
  for (const id of Object.keys(PRODUCTS) as ProductId[]) {
    need(c.checkout.products[id]?.url, `checkout.products.${id}.url`);
    need(c.checkout.products[id]?.price > 0, `checkout.products.${id}.price`);
  }
  need(c.checkout.license_public_key, "checkout.license_public_key");
  need(c.legal.terms_effective_date, "legal.terms_effective_date");
  need(c.legal.privacy_effective_date, "legal.privacy_effective_date");
  return missing;
}

export function checkoutEnabled(c: SiteConfig = CONFIG): boolean {
  return checkoutMissing(c).length === 0;
}

/** "USD $19" — the currency is always shown, as consumer protection rules expect. */
export function formatPrice(amount: number, c: SiteConfig = CONFIG): string {
  const n = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return `${c.checkout.currency} $${n}`;
}
