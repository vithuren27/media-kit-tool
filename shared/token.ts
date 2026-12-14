/**
 * Licence tokens: "amk1.<payload>.<signature>", both parts base64url.
 * The payload is JSON; the signature is ECDSA P-256 with SHA-256 over "amk1.<payload>".
 *
 * Only Web Crypto is used, so this file runs unchanged in the browser (verify),
 * a Cloudflare Pages Function (sign) and Node 22+ scripts (sign).
 * A token holds no personal information.
 */
export const TOKEN_PREFIX = "amk1";

export type Sku = "single" | "five_pack" | "bundle" | "comp";

export interface LicensePayload {
  v: 1;
  /** Random or derived licence id. Never the Stripe session id itself. */
  lid: string;
  sku: Sku;
  credits: number;
  /** Purchase time, Unix seconds. */
  iat: number;
  mode: "live" | "test";
}

const ALG = { name: "ECDSA", namedCurve: "P-256" } as const;
const SIG = { name: "ECDSA", hash: "SHA-256" } as const;
const SKUS: Sku[] = ["single", "five_pack", "bundle", "comp"];

export function b64urlEncode(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function b64urlDecode(s: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error("Invalid base64url");
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const utf8 = (s: string) => new TextEncoder().encode(s);

export function isPayload(p: unknown): p is LicensePayload {
  if (!p || typeof p !== "object") return false;
  const o = p as Record<string, unknown>;
  return (
    o.v === 1 &&
    typeof o.lid === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(o.lid) &&
    typeof o.sku === "string" && (SKUS as string[]).includes(o.sku) &&
    Number.isInteger(o.credits) && (o.credits as number) >= 1 && (o.credits as number) <= 1000 &&
    Number.isInteger(o.iat) && (o.iat as number) > 0 &&
    (o.mode === "live" || o.mode === "test")
  );
}

/** Strip fields that make importKey reject a key exported with other usages. */
function cleanJwk(jwk: JsonWebKey): JsonWebKey {
  const { key_ops: _ops, ext: _ext, ...rest } = jwk;
  return rest;
}

export async function signToken(payload: LicensePayload, privateJwk: JsonWebKey): Promise<string> {
  if (!isPayload(payload)) throw new Error("Invalid licence payload");
  const key = await crypto.subtle.importKey("jwk", cleanJwk(privateJwk), ALG, false, ["sign"]);
  const body = `${TOKEN_PREFIX}.${b64urlEncode(utf8(JSON.stringify(payload)))}`;
  const sig = new Uint8Array(await crypto.subtle.sign(SIG, key, utf8(body)));
  return `${body}.${b64urlEncode(sig)}`;
}

/** Returns the payload if the token is well formed and signed by the matching private key. */
export async function verifyToken(token: string, publicJwk: JsonWebKey): Promise<LicensePayload | null> {
  const parts = token.trim().split(".");
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) return null;
  try {
    const key = await crypto.subtle.importKey("jwk", cleanJwk(publicJwk), ALG, false, ["verify"]);
    const ok = await crypto.subtle.verify(SIG, key, b64urlDecode(parts[2]), utf8(`${parts[0]}.${parts[1]}`));
    if (!ok) return null;
    const payload: unknown = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
    return isPayload(payload) ? payload : null;
  } catch {
    return null;
  }
}

export async function generateKeyPair(): Promise<{ publicJwk: JsonWebKey; privateJwk: JsonWebKey }> {
  const pair = await crypto.subtle.generateKey(ALG, true, ["sign", "verify"]);
  const publicJwk = cleanJwk(await crypto.subtle.exportKey("jwk", pair.publicKey));
  const privateJwk = cleanJwk(await crypto.subtle.exportKey("jwk", pair.privateKey));
  return { publicJwk, privateJwk };
}

/** A stable licence id for a checkout, so re-visiting the success link never doubles credits. */
export async function licenseIdFor(checkoutId: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", utf8(`amk-lid:${checkoutId}`)));
  return b64urlEncode(digest.slice(0, 16));
}
