import type { SiteConfig } from "./config.ts";
import { formatPrice } from "./config.ts";
import { toHtml } from "./preview.ts";

/**
 * The app's own Terms of Use and Privacy Policy (legal/*.md) are filled from
 * site.config.json at build time, so the seller details are written once.
 * Anything not filled in yet shows as a highlighted blank.
 */

function lookup(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
}

/** Values the legal pages use that are worked out from the config rather than typed in. */
function computed(c: SiteConfig): Record<string, string> {
  return {
    "prices.single": formatPrice(c.checkout.products.single.price, c),
    "prices.five_pack": formatPrice(c.checkout.products.five_pack.price, c),
    "operator.display_name": c.operator.legal_name
      ? c.operator.trade_name && c.operator.trade_name !== c.operator.legal_name
        ? `${c.operator.legal_name}, operating as ${c.operator.trade_name}`
        : c.operator.legal_name
      : "",
    "operator.privacy_contact": c.operator.privacy_officer || (c.operator.legal_name ? `Privacy Officer, ${c.operator.legal_name}` : ""),
  };
}

/** For worked-out values, the setting to fill in when they come out blank. */
const SOURCE_KEY: Record<string, string> = {
  "operator.display_name": "operator.legal_name",
  "operator.privacy_contact": "operator.privacy_officer",
};

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Replaces {{key}} with the config value. Use { html: true } when filling an HTML
 * page directly; Markdown is escaped later, when it is converted to HTML.
 */
export function fillPlaceholders(text: string, c: SiteConfig, opts: { html?: boolean } = {}): string {
  const extra = computed(c);
  const out = (s: string) => (opts.html ? escapeHtml(s) : s);
  return text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, path: string) => {
    const v = path in extra ? extra[path] : lookup(c, path);
    if (v === undefined || v === null || v === "") return out(`[____ ${SOURCE_KEY[path] ?? path} ____]`);
    if (typeof v === "boolean") return v ? "yes" : "no";
    if (typeof v === "object") return out(`[____ ${path} ____]`);
    return out(String(v));
  });
}

export function stripComments(md: string): string {
  return md.replace(/<!--[\s\S]*?-->/g, "");
}

/** Markdown with placeholders, to the HTML body of a legal page. */
export function renderLegal(md: string, c: SiteConfig): string {
  const body = toHtml(fillPlaceholders(stripComments(md), c), { links: true });
  const review = c.legal.reviewed_by_lawyer
    ? ""
    : '<p class="review-banner" role="note"><strong>Draft pending legal review.</strong> This document has not been reviewed by a lawyer yet and will change.</p>\n';
  return review + body;
}
