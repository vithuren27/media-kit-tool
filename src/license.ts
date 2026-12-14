import type { FormData } from "./schema";
import { isEmpty } from "./logic";
import { verifyToken, type LicensePayload } from "../shared/token";

/**
 * Licence wallet. Lives only in this browser (localStorage) and in backup files the
 * user exports. Credits are counted on the device: this is an honour system, the
 * same as any app that keeps no server-side record of what you make. We chose that
 * over a server ledger because a ledger would mean collecting deal data.
 *
 * One credit unlocks one contract package: a document type between one creator and
 * one counterparty (brand or collaborator). Once unlocked, it can be edited and
 * re-downloaded freely.
 */

export interface Unlock {
  key: string;
  label: string;
  at: string;
}

export interface WalletFile {
  v: 1;
  tokens: string[];
  unlocks: Unlock[];
}

export interface VerifiedLicense extends LicensePayload {
  token: string;
}

export interface WalletState {
  licenses: VerifiedLicense[];
  unlocks: Unlock[];
  total: number;
  used: number;
  remaining: number;
  /** Tokens in storage that no longer verify (wrong key, tampered or revoked). */
  rejected: number;
}

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

const WALLET_KEY = "amk.wallet.v1";

const DOC_NAMES: Record<string, string> = {
  brand_deal: "Brand deal",
  ambassador: "Ambassador",
  collab: "Collaboration",
  gifting_release: "Gifting release",
  nda: "NDA",
};

function norm(v: unknown): string {
  return String(v ?? "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
}

/** Identifies "one contract" for credit purposes. Null until both parties are named. */
export function dealKey(data: FormData): { key: string; label: string } | null {
  const type = String(data.document_type ?? "");
  const other = type === "collab" ? data.collaborator_legal_name : data.brand_legal_name;
  const creator = data.creator_legal_name;
  if (!type || isEmpty(other) || isEmpty(creator) || !norm(other) || !norm(creator)) return null;
  return {
    key: `${type}|${norm(other)}|${norm(creator)}`,
    label: `${DOC_NAMES[type] ?? type}: ${String(other).trim()} and ${String(creator).trim()}`,
  };
}

export type ExportDecision = "final" | "draft" | "use_credit" | "needs_purchase";

/**
 * What the Download button should do.
 * Drafts (blanks or errors) never use a credit: they are watermarked anyway.
 */
export function decideExport(o: { enabled: boolean; draft: boolean; unlocked: boolean; remaining: number }): ExportDecision {
  if (o.draft) return "draft";
  if (!o.enabled || o.unlocked) return "final";
  return o.remaining > 0 ? "use_credit" : "needs_purchase";
}

export function parseLicenseHash(hash: string): { token?: string; error?: string } {
  const h = hash.replace(/^#/, "");
  if (h.startsWith("license=")) return { token: decodeURIComponent(h.slice("license=".length)) };
  if (h.startsWith("license-error=")) return { error: decodeURIComponent(h.slice("license-error=".length)) };
  return {};
}

export const LICENSE_ERRORS: Record<string, string> = {
  bad_session: "We couldn't find that checkout. If you were charged, email us your receipt and we'll send your licence key.",
  not_paid: "That checkout hasn't been paid yet. If you were charged, email us your receipt.",
  unknown_price: "That checkout wasn't for a product this app recognises. Email us your receipt and we'll sort it out.",
  server_config: "The licence service isn't set up correctly. Your payment is safe: email us your receipt and we'll send your licence key.",
  stripe_error: "We couldn't reach the payment service. Reload the page from your receipt link, or email us your receipt.",
};

export class LicenseWallet {
  private file: WalletFile;
  /** Signature checks are pure, so each token is verified once per page load. */
  private verified = new Map<string, Promise<LicensePayload | null>>();

  constructor(
    private storage: StorageLike,
    private publicJwk: JsonWebKey | null,
    private revoked: string[] = [],
  ) {
    this.file = this.read();
  }

  private read(): WalletFile {
    try {
      const raw = this.storage.getItem(WALLET_KEY);
      const f = raw ? (JSON.parse(raw) as Partial<WalletFile>) : null;
      if (f && f.v === 1 && Array.isArray(f.tokens) && Array.isArray(f.unlocks)) {
        return {
          v: 1,
          tokens: f.tokens.filter((t): t is string => typeof t === "string"),
          unlocks: f.unlocks.filter((u): u is Unlock => !!u && typeof u.key === "string" && typeof u.label === "string"),
        };
      }
    } catch {
      /* corrupt or unavailable storage: start empty */
    }
    return { v: 1, tokens: [], unlocks: [] };
  }

  private write() {
    try {
      this.storage.setItem(WALLET_KEY, JSON.stringify(this.file));
    } catch {
      /* storage disabled: the wallet lasts until the page closes */
    }
  }

  async state(): Promise<WalletState> {
    const licenses: VerifiedLicense[] = [];
    const seen = new Set<string>();
    let rejected = 0;
    for (const token of this.file.tokens) {
      const p = await this.verify(token);
      if (!p || this.revoked.includes(p.lid)) {
        rejected++;
        continue;
      }
      if (seen.has(p.lid)) continue;
      seen.add(p.lid);
      licenses.push({ ...p, token });
    }
    const total = licenses.reduce((n, l) => n + l.credits, 0);
    const used = this.file.unlocks.length;
    return { licenses, unlocks: [...this.file.unlocks], total, used, remaining: Math.max(0, total - used), rejected };
  }

  /** Adds a licence key. Re-adding the same purchase is harmless. */
  async add(token: string): Promise<{ ok: true; payload: LicensePayload; duplicate: boolean } | { ok: false; error: string }> {
    const clean = token.trim();
    if (!this.publicJwk) return { ok: false, error: "Licences aren't enabled on this site." };
    const payload = await this.verify(clean);
    if (!payload) return { ok: false, error: "That licence key isn't valid. Check you copied all of it." };
    if (this.revoked.includes(payload.lid)) return { ok: false, error: "That licence key has been cancelled (for example after a refund)." };
    const current = await this.state();
    const duplicate = current.licenses.some((l) => l.lid === payload.lid);
    if (!duplicate) {
      this.file.tokens.push(clean);
      this.write();
    }
    return { ok: true, payload, duplicate };
  }

  private verify(token: string): Promise<LicensePayload | null> {
    if (!this.publicJwk) return Promise.resolve(null);
    let p = this.verified.get(token);
    if (!p) {
      p = verifyToken(token, this.publicJwk).catch(() => null);
      this.verified.set(token, p);
    }
    return p;
  }

  private hasUnlockRecord(key: string): boolean {
    return this.file.unlocks.some((u) => u.key === key);
  }

  /**
   * Only the first `total` unlocks count, so an edited backup file listing extra
   * unlocks cannot unlock contracts without valid licence keys behind them.
   */
  async isUnlocked(key: string): Promise<boolean> {
    const st = await this.state();
    return st.unlocks.slice(0, st.total).some((u) => u.key === key);
  }

  /** Uses one credit for this contract. Returns false if no credit is left. */
  async unlock(key: string, label: string, now: Date = new Date()): Promise<boolean> {
    if (await this.isUnlocked(key)) return true;
    if ((await this.state()).remaining <= 0) return false;
    this.file.unlocks.push({ key, label, at: now.toISOString() });
    this.write();
    return true;
  }

  exportFile(): WalletFile {
    return { v: 1, tokens: [...this.file.tokens], unlocks: [...this.file.unlocks] };
  }

  /** Merges a backup into this wallet (union of keys and unlocks). */
  importFile(json: string): { added: number; unlocks: number } {
    const f = JSON.parse(json) as Partial<WalletFile>;
    if (f.v !== 1 || !Array.isArray(f.tokens) || !Array.isArray(f.unlocks)) throw new Error("Not a licence backup file from this app.");
    let added = 0;
    for (const t of f.tokens) {
      if (typeof t === "string" && !this.file.tokens.includes(t)) {
        this.file.tokens.push(t);
        added++;
      }
    }
    let unlocks = 0;
    for (const u of f.unlocks) {
      if (u && typeof u.key === "string" && typeof u.label === "string" && !this.hasUnlockRecord(u.key)) {
        this.file.unlocks.push({ key: u.key, label: u.label, at: typeof u.at === "string" ? u.at : new Date().toISOString() });
        unlocks++;
      }
    }
    this.write();
    return { added, unlocks };
  }
}
