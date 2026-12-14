/**
 * Licence endpoint: GET /api/license?session_id=cs_...
 *
 * Stripe Payment Links redirect here after payment. We look the Checkout Session
 * up with Stripe, check it was paid for one of our prices, sign a licence token and
 * redirect to "/#license=<token>". The token travels in the URL fragment, which
 * browsers never send to a server, and the app (whose CSP blocks all network
 * requests) reads it from there. Errors redirect to "/#license-error=<code>".
 *
 * Written against Web standard Request/Response/fetch/crypto only, so it runs on
 * Cloudflare Pages Functions (functions/api/license.ts), and with a two-line adapter
 * on Netlify, Vercel Edge or Deno. Nothing is stored and nothing is logged here.
 */
import { PRODUCTS } from "../shared/products.ts";
import { licenseIdFor, signToken, type LicensePayload, type Sku } from "../shared/token.ts";

export interface LicenseEnv {
  /** A restricted Stripe key with read access to Checkout Sessions is enough. */
  STRIPE_SECRET_KEY?: string;
  /** The private JWK printed by `npm run keys`, as a JSON string. */
  LICENSE_PRIVATE_KEY?: string;
  STRIPE_PRICE_SINGLE?: string;
  STRIPE_PRICE_FIVE_PACK?: string;
}

export type LicenseError = "bad_session" | "not_paid" | "unknown_price" | "server_config" | "stripe_error";

const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]{8,240}$/;

interface StripeSession {
  id?: string;
  created?: number;
  livemode?: boolean;
  status?: string;
  payment_status?: string;
  line_items?: { data?: { quantity?: number; price?: { id?: string } }[] };
}

function redirect(location: string): Response {
  return new Response(null, {
    status: 303,
    headers: { Location: location, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}

const fail = (code: LicenseError) => redirect(`/#license-error=${code}`);

export async function handleLicenseRequest(request: Request, env: LicenseEnv, fetchImpl: typeof fetch = fetch): Promise<Response> {
  if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
  const sid = new URL(request.url).searchParams.get("session_id") ?? "";
  if (!SESSION_ID.test(sid)) return fail("bad_session");
  if (!env.STRIPE_SECRET_KEY || !env.LICENSE_PRIVATE_KEY || !env.STRIPE_PRICE_SINGLE || !env.STRIPE_PRICE_FIVE_PACK) {
    return fail("server_config");
  }

  let session: StripeSession;
  try {
    const res = await fetchImpl(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sid)}?expand[]=line_items`, {
      headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
    });
    if (res.status === 404) return fail("bad_session");
    if (!res.ok) return fail("stripe_error");
    session = (await res.json()) as StripeSession;
  } catch {
    return fail("stripe_error");
  }

  // "no_payment_required" covers 100%-off promotion codes the seller chose to issue.
  if (session.status !== "complete" || !["paid", "no_payment_required"].includes(String(session.payment_status))) {
    return fail("not_paid");
  }

  let credits = 0;
  const kinds = new Set<Sku>();
  for (const item of session.line_items?.data ?? []) {
    const qty = Math.max(1, Math.floor(Number(item.quantity ?? 1)));
    const price = item.price?.id;
    if (price === env.STRIPE_PRICE_SINGLE) {
      credits += PRODUCTS.single.credits * qty;
      kinds.add("single");
    } else if (price === env.STRIPE_PRICE_FIVE_PACK) {
      credits += PRODUCTS.five_pack.credits * qty;
      kinds.add("five_pack");
    } else {
      return fail("unknown_price");
    }
  }
  if (credits <= 0) return fail("unknown_price");

  const payload: LicensePayload = {
    v: 1,
    lid: await licenseIdFor(sid),
    sku: kinds.size === 1 ? [...kinds][0] : "bundle",
    credits,
    iat: Number.isInteger(session.created) ? (session.created as number) : Math.floor(Date.now() / 1000),
    mode: session.livemode ? "live" : "test",
  };

  let token: string;
  try {
    token = await signToken(payload, JSON.parse(env.LICENSE_PRIVATE_KEY) as JsonWebKey);
  } catch {
    return fail("server_config");
  }
  return redirect(`/#license=${token}`);
}
