import { beforeAll, describe, expect, it } from "vitest";
import { generateKeyPair, licenseIdFor, signToken, verifyToken, b64urlDecode, b64urlEncode, type LicensePayload } from "../shared/token";
import { LicenseWallet, dealKey, decideExport, parseLicenseHash, type StorageLike } from "../src/license";
import { handleLicenseRequest, type LicenseEnv } from "../server/license";
import { checkoutEnabled, checkoutMissing, formatPrice, type SiteConfig } from "../src/config";
import { ambassadorDeal, collabDeal, fullDeal } from "./fixtures";

let keys: { publicJwk: JsonWebKey; privateJwk: JsonWebKey };
let otherKeys: { publicJwk: JsonWebKey; privateJwk: JsonWebKey };

beforeAll(async () => {
  keys = await generateKeyPair();
  otherKeys = await generateKeyPair();
});

const payload = (o: Partial<LicensePayload> = {}): LicensePayload => ({
  v: 1, lid: "abcdefgh12345678", sku: "five_pack", credits: 5, iat: 1767225600, mode: "live", ...o,
});

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
}

describe("licence tokens", () => {
  it("round-trips a signed payload", async () => {
    const t = await signToken(payload(), keys.privateJwk);
    expect(t).toMatch(/^amk1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    expect(await verifyToken(t, keys.publicJwk)).toEqual(payload());
    expect(await verifyToken(`  ${t}\n`, keys.publicJwk)).toEqual(payload());
  });

  it("rejects a token signed by another key", async () => {
    const t = await signToken(payload(), otherKeys.privateJwk);
    expect(await verifyToken(t, keys.publicJwk)).toBeNull();
  });

  it("rejects an edited payload", async () => {
    const t = await signToken(payload({ credits: 1 }), keys.privateJwk);
    const [p, body, sig] = t.split(".");
    const edited = JSON.parse(new TextDecoder().decode(b64urlDecode(body)));
    edited.credits = 500;
    const forged = `${p}.${b64urlEncode(new TextEncoder().encode(JSON.stringify(edited)))}.${sig}`;
    expect(await verifyToken(forged, keys.publicJwk)).toBeNull();
  });

  it("rejects malformed tokens", async () => {
    for (const bad of ["", "amk1", "amk1.x.y", "amk2.a.b", "amk1.!!!.???", "a.b.c.d"]) {
      expect(await verifyToken(bad, keys.publicJwk)).toBeNull();
    }
  });

  it("refuses to sign an invalid payload", async () => {
    await expect(signToken(payload({ credits: 0 }), keys.privateJwk)).rejects.toThrow();
    await expect(signToken(payload({ lid: "short" }), keys.privateJwk)).rejects.toThrow();
    await expect(signToken({ ...payload(), sku: "gold" } as unknown as LicensePayload, keys.privateJwk)).rejects.toThrow();
  });

  it("derives a stable, opaque licence id from the checkout id", async () => {
    const a = await licenseIdFor("cs_test_abc123456789");
    expect(a).toBe(await licenseIdFor("cs_test_abc123456789"));
    expect(a).not.toBe(await licenseIdFor("cs_test_abc123456780"));
    expect(a).not.toContain("cs_");
    expect(a).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });
});

describe("what a credit covers", () => {
  it("ignores case, spacing and punctuation in names", () => {
    const a = dealKey(fullDeal());
    const b = dealKey(fullDeal({ brand_legal_name: "  MAPLE OAT FOODS, INC ", creator_legal_name: "alex rivera" }));
    expect(a?.key).toBe(b?.key);
    expect(a?.label).toBe("Brand deal: Maple Oat Foods Inc. and Alex Rivera");
  });

  it("treats another brand, creator or document type as a new contract", () => {
    const base = dealKey(fullDeal())!.key;
    expect(dealKey(fullDeal({ brand_legal_name: "Other Co" }))!.key).not.toBe(base);
    expect(dealKey(fullDeal({ creator_legal_name: "Sam Lee" }))!.key).not.toBe(base);
    expect(dealKey(ambassadorDeal())!.key).not.toBe(base);
  });

  it("uses the collaborator for collaborations", () => {
    expect(dealKey(collabDeal())!.label).toBe("Collaboration: Jamie Chen and Alex Rivera");
  });

  it("is undecided until both parties are named", () => {
    expect(dealKey(fullDeal({ brand_legal_name: undefined }))).toBeNull();
    expect(dealKey(fullDeal({ creator_legal_name: "  " }))).toBeNull();
    expect(dealKey(fullDeal({ brand_legal_name: "!!!" }))).toBeNull();
  });
});

describe("download decision", () => {
  const d = (o: Partial<Parameters<typeof decideExport>[0]>) => decideExport({ enabled: true, draft: false, unlocked: false, remaining: 0, ...o });
  it("never charges for drafts", () => {
    expect(d({ draft: true })).toBe("draft");
    expect(d({ draft: true, remaining: 3 })).toBe("draft");
    expect(d({ draft: true, enabled: false })).toBe("draft");
  });
  it("is free when checkout is off", () => expect(d({ enabled: false })).toBe("final"));
  it("re-downloads unlocked contracts free", () => expect(d({ unlocked: true })).toBe("final"));
  it("uses a credit when one is left", () => expect(d({ remaining: 1 })).toBe("use_credit"));
  it("asks to buy when none are left", () => expect(d({ remaining: 0 })).toBe("needs_purchase"));
});

describe("licence links", () => {
  it("reads a licence or an error from the address", () => {
    expect(parseLicenseHash("#license=amk1.a.b")).toEqual({ token: "amk1.a.b" });
    expect(parseLicenseHash("#license-error=not_paid")).toEqual({ error: "not_paid" });
    expect(parseLicenseHash("#builder")).toEqual({});
    expect(parseLicenseHash("")).toEqual({});
  });
});

describe("licence wallet", () => {
  const wallet = (storage = new MemoryStorage(), revoked: string[] = []) => new LicenseWallet(storage, keys.publicJwk, revoked);

  it("adds credits once per purchase", async () => {
    const w = wallet();
    const t = await signToken(payload(), keys.privateJwk);
    expect(await w.add(t)).toMatchObject({ ok: true, duplicate: false });
    expect(await w.add(t)).toMatchObject({ ok: true, duplicate: true });
    expect((await w.state()).total).toBe(5);
  });

  it("counts the same licence id once even if the token differs", async () => {
    const w = wallet();
    await w.add(await signToken(payload({ iat: 1 }), keys.privateJwk));
    await w.add(await signToken(payload({ iat: 2 }), keys.privateJwk));
    const st = await w.state();
    expect(st.licenses).toHaveLength(1);
    expect(st.total).toBe(5);
  });

  it("rejects bad and revoked keys", async () => {
    const w = wallet(new MemoryStorage(), ["revokedid1234567"]);
    expect(await w.add("amk1.nope.nope")).toMatchObject({ ok: false });
    expect(await w.add(await signToken(payload(), otherKeys.privateJwk))).toMatchObject({ ok: false });
    expect(await w.add(await signToken(payload({ lid: "revokedid1234567" }), keys.privateJwk))).toMatchObject({ ok: false, error: expect.stringMatching(/cancelled/) });
    expect((await w.state()).total).toBe(0);
  });

  it("stops counting a key revoked after it was added", async () => {
    const storage = new MemoryStorage();
    await wallet(storage).add(await signToken(payload({ lid: "refunded12345678" }), keys.privateJwk));
    const st = await wallet(storage, ["refunded12345678"]).state();
    expect(st.total).toBe(0);
    expect(st.rejected).toBe(1);
  });

  it("uses one credit per contract and re-unlocks free", async () => {
    const w = wallet();
    await w.add(await signToken(payload({ credits: 1, sku: "single" }), keys.privateJwk));
    expect(await w.isUnlocked("brand_deal|acme|alex")).toBe(false);
    expect(await w.unlock("brand_deal|acme|alex", "Brand deal: Acme and Alex")).toBe(true);
    expect(await w.isUnlocked("brand_deal|acme|alex")).toBe(true);
    expect(await w.unlock("brand_deal|acme|alex", "again")).toBe(true);
    expect((await w.state()).remaining).toBe(0);
    expect(await w.unlock("brand_deal|other|alex", "Brand deal: Other and Alex")).toBe(false);
  });

  it("survives a reload from storage", async () => {
    const storage = new MemoryStorage();
    const w = wallet(storage);
    await w.add(await signToken(payload(), keys.privateJwk));
    await w.unlock("k1", "one");
    const again = wallet(storage);
    expect(await again.isUnlocked("k1")).toBe(true);
    expect((await again.state()).remaining).toBe(4);
  });

  it("restores a backup on another device", async () => {
    const a = wallet();
    await a.add(await signToken(payload(), keys.privateJwk));
    await a.unlock("k1", "one");
    const b = wallet();
    expect(b.importFile(JSON.stringify(a.exportFile()))).toEqual({ added: 1, unlocks: 1 });
    expect((await b.state()).remaining).toBe(4);
    expect(await b.isUnlocked("k1")).toBe(true);
    expect(b.importFile(JSON.stringify(a.exportFile()))).toEqual({ added: 0, unlocks: 0 });
  });

  it("does not let an edited backup unlock more contracts than its credits", async () => {
    const w = wallet();
    const t = await signToken(payload({ credits: 1, sku: "single" }), keys.privateJwk);
    const unlocks = ["k1", "k2", "k3"].map((key) => ({ key, label: key, at: "2026-01-01T00:00:00.000Z" }));
    w.importFile(JSON.stringify({ v: 1, tokens: [t], unlocks }));
    expect(await w.isUnlocked("k1")).toBe(true);
    expect(await w.isUnlocked("k2")).toBe(false);
    expect(await w.isUnlocked("k3")).toBe(false);
    expect((await w.state()).remaining).toBe(0);
  });

  it("rejects files that are not backups", () => {
    expect(() => wallet().importFile(JSON.stringify({ format: "ai-media-kit/answers" }))).toThrow(/backup/);
  });

  it("starts empty when storage is corrupt or blocked", async () => {
    const s = new MemoryStorage();
    s.setItem("amk.wallet.v1", "{not json");
    expect((await wallet(s).state()).total).toBe(0);
    const blocked: StorageLike = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
    const w = new LicenseWallet(blocked, keys.publicJwk);
    expect(await w.add(await signToken(payload(), keys.privateJwk))).toMatchObject({ ok: true });
    expect((await w.state()).total).toBe(5);
  });
});

describe("licence endpoint", () => {
  const SID = "cs_test_a1B2c3D4e5F6g7H8";
  let env: LicenseEnv;
  beforeAll(() => {
    env = { STRIPE_SECRET_KEY: "rk_test_x", LICENSE_PRIVATE_KEY: JSON.stringify(keys.privateJwk), STRIPE_PRICE_SINGLE: "price_single", STRIPE_PRICE_FIVE_PACK: "price_five" };
  });

  const session = (o: Record<string, unknown> = {}) => ({
    id: SID, created: 1767225600, livemode: false, status: "complete", payment_status: "paid",
    line_items: { data: [{ quantity: 1, price: { id: "price_five" } }] }, ...o,
  });

  function stripe(body: unknown, status = 200) {
    const calls: { url: string; auth: string | null }[] = [];
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      calls.push({ url, auth: new Headers(init?.headers).get("Authorization") });
      return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    }) as unknown as typeof fetch;
    return { fetchImpl, calls };
  }

  const get = (sid: string | null, e: LicenseEnv = env, f = stripe(session()).fetchImpl, method = "GET") =>
    handleLicenseRequest(new Request(`https://example.com/api/license${sid === null ? "" : `?session_id=${sid}`}`, { method }), e, f);

  async function tokenFrom(res: Response) {
    expect(res.status).toBe(303);
    const loc = res.headers.get("Location")!;
    expect(loc.startsWith("/#license=")).toBe(true);
    return verifyToken(loc.slice("/#license=".length), keys.publicJwk);
  }

  it("issues a licence for a paid five-pack", async () => {
    const s = stripe(session());
    const res = await get(SID, env, s.fetchImpl);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
    const p = await tokenFrom(res);
    expect(p).toMatchObject({ sku: "five_pack", credits: 5, mode: "test", iat: 1767225600, lid: await licenseIdFor(SID) });
    expect(s.calls[0].url).toBe(`https://api.stripe.com/v1/checkout/sessions/${SID}?expand[]=line_items`);
    expect(s.calls[0].auth).toBe("Bearer rk_test_x");
  });

  it("issues the same licence id when the link is opened twice", async () => {
    const a = await tokenFrom(await get(SID));
    const b = await tokenFrom(await get(SID));
    expect(a!.lid).toBe(b!.lid);
  });

  it("counts quantities and mixed baskets", async () => {
    const p = await tokenFrom(await get(SID, env, stripe(session({ line_items: { data: [
      { quantity: 2, price: { id: "price_single" } },
      { quantity: 1, price: { id: "price_five" } },
    ] } })).fetchImpl));
    expect(p).toMatchObject({ sku: "bundle", credits: 7 });
  });

  it("accepts a 100% discount and marks live sessions", async () => {
    const p = await tokenFrom(await get(SID, env, stripe(session({ payment_status: "no_payment_required", livemode: true, line_items: { data: [{ quantity: 1, price: { id: "price_single" } }] } })).fetchImpl));
    expect(p).toMatchObject({ sku: "single", credits: 1, mode: "live" });
  });

  const errorOf = (res: Response) => res.headers.get("Location");

  it("refuses unpaid or open checkouts", async () => {
    expect(errorOf(await get(SID, env, stripe(session({ payment_status: "unpaid" })).fetchImpl))).toBe("/#license-error=not_paid");
    expect(errorOf(await get(SID, env, stripe(session({ status: "open" })).fetchImpl))).toBe("/#license-error=not_paid");
  });

  it("refuses prices that are not ours", async () => {
    expect(errorOf(await get(SID, env, stripe(session({ line_items: { data: [{ quantity: 1, price: { id: "price_other" } }] } })).fetchImpl))).toBe("/#license-error=unknown_price");
    expect(errorOf(await get(SID, env, stripe(session({ line_items: { data: [] } })).fetchImpl))).toBe("/#license-error=unknown_price");
  });

  it("refuses malformed or unknown session ids without calling Stripe", async () => {
    for (const sid of [null, "", "abc", "cs_test_short", "cs_live_abc/../../x1234567", "pi_test_1234567890"]) {
      const s = stripe(session());
      expect(errorOf(await get(sid, env, s.fetchImpl))).toBe("/#license-error=bad_session");
      expect(s.calls).toHaveLength(0);
    }
    expect(errorOf(await get(SID, env, stripe({ error: {} }, 404).fetchImpl))).toBe("/#license-error=bad_session");
  });

  it("reports Stripe and configuration problems", async () => {
    expect(errorOf(await get(SID, env, stripe({ error: {} }, 500).fetchImpl))).toBe("/#license-error=stripe_error");
    const throwing = (async () => { throw new Error("network"); }) as unknown as typeof fetch;
    expect(errorOf(await get(SID, env, throwing))).toBe("/#license-error=stripe_error");
    expect(errorOf(await get(SID, { ...env, STRIPE_SECRET_KEY: undefined }))).toBe("/#license-error=server_config");
    expect(errorOf(await get(SID, { ...env, LICENSE_PRIVATE_KEY: "not json" }))).toBe("/#license-error=server_config");
  });

  it("only answers GET", async () => {
    const res = await get(SID, env, stripe(session()).fetchImpl, "POST");
    expect(res.status).toBe(405);
  });
});

describe("checkout configuration", () => {
  const complete = (): SiteConfig => ({
    site_url: "https://contracts.example.com",
    operator: { legal_name: "Example Media Inc.", trade_name: "Creator Contract Builder", address: "1 Main St, Toronto, ON", email: "hello@example.com", phone: "+1 416 555 0100", privacy_officer: "", governing_province: "Ontario" },
    hosting: { provider: "Cloudflare, Inc.", email_provider: "Example Mail" },
    checkout: {
      provider_name: "Stripe", currency: "USD",
      products: { single: { label: "Single contract", price: 19, url: "https://buy.stripe.com/test_1" }, five_pack: { label: "Five-pack", price: 49, url: "https://buy.stripe.com/test_5" } },
      license_public_key: { kty: "EC" }, revoked_license_ids: [],
    },
    legal: { terms_effective_date: "2027-01-01", privacy_effective_date: "2027-01-01", refund_days: 14, reviewed_by_lawyer: false },
  });

  it("switches on only when everything is filled in", () => {
    expect(checkoutMissing(complete())).toEqual([]);
    expect(checkoutEnabled(complete())).toBe(true);
    const c = complete();
    c.checkout.products.five_pack.url = "";
    c.operator.phone = "";
    expect(checkoutMissing(c)).toEqual(["operator.phone", "checkout.products.five_pack.url"]);
    expect(checkoutEnabled(c)).toBe(false);
  });

  it("is off in the repository's default config", () => {
    expect(checkoutEnabled()).toBe(false);
  });

  it("always shows the currency", () => {
    expect(formatPrice(19, complete())).toBe("USD $19");
    expect(formatPrice(9.8, complete())).toBe("USD $9.80");
  });
});
