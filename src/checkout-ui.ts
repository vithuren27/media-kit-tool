import { CONFIG, checkoutEnabled, checkoutMissing, formatPrice } from "./config";
import { el, rich } from "./dom";
import { download, readFile } from "./storage";
import { LICENSE_ERRORS, LicenseWallet, decideExport, parseLicenseHash, type ExportDecision } from "./license";
import { PRODUCTS, type ProductId } from "../shared/products";

/**
 * Checkout and licence UI. Buying is a plain link to the seller's Stripe Payment
 * Link (navigation, which the page's CSP allows); nothing is sent from this page.
 * The licence comes back in the URL fragment after payment, see server/license.ts.
 */
export interface Licensing {
  enabled: boolean;
  gate(draft: boolean, deal: { key: string; label: string } | null): Promise<ExportDecision>;
  unlock(deal: { key: string; label: string }): Promise<boolean>;
  remaining(): Promise<number>;
  openBuy(opts?: { reason?: string; onSample?: () => void }): void;
}

const fmtDate = (unix: number) => new Date(unix * 1000).toISOString().slice(0, 10);

const SKU_LABELS: Record<string, string> = {
  single: CONFIG.checkout.products.single.label,
  five_pack: CONFIG.checkout.products.five_pack.label,
  bundle: "Bundle",
  comp: "Complimentary",
};

function linkTo(href: string, text: string): HTMLAnchorElement {
  return el("a", { href, target: "_blank", rel: "noopener" }, text);
}

export async function initLicensing(): Promise<Licensing> {
  const enabled = checkoutEnabled();
  if (!enabled) {
    if (import.meta.env.DEV) console.info("Checkout is off until site.config.json is complete. Missing:", checkoutMissing());
    return {
      enabled: false,
      gate: async (draft) => decideExport({ enabled: false, draft, unlocked: false, remaining: 0 }),
      unlock: async () => true,
      remaining: async () => Infinity,
      openBuy: () => undefined,
    };
  }

  const wallet = new LicenseWallet(localStorage, CONFIG.checkout.license_public_key, CONFIG.checkout.revoked_license_ids);
  const slot = document.getElementById("licence-slot")!;
  const banner = document.getElementById("banner")!;

  // ---------- header chip ----------
  async function refreshChip() {
    const st = await wallet.state();
    slot.replaceChildren();
    const chip = el("button", { type: "button", class: "chip" },
      st.total ? `${st.remaining} contract credit${st.remaining === 1 ? "" : "s"} left` : "Buy contracts");
    chip.addEventListener("click", () => (st.total ? openWallet() : openBuy()));
    slot.append(chip);
  }

  // ---------- banner ----------
  function showBanner(kind: "ok" | "error", parts: (string | Node)[], actions: HTMLElement[] = []) {
    banner.replaceChildren();
    banner.className = `banner ${kind}`;
    banner.append(rich("p", {}, parts));
    const close = el("button", { type: "button", class: "small" }, "Dismiss");
    close.addEventListener("click", () => { banner.hidden = true; });
    banner.append(el("div", { class: "actions" }));
    banner.lastElementChild!.append(...actions, close);
    banner.hidden = false;
  }

  function keyActions(token: string, lid: string): HTMLElement[] {
    const copy = el("button", { type: "button", class: "small" }, "Copy licence key");
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(token);
        copy.textContent = "Copied";
      } catch {
        prompt("Copy your licence key:", token);
      }
    });
    const save = el("button", { type: "button", class: "small" }, "Download licence key");
    save.addEventListener("click", () =>
      download(`licence-${lid}.txt`, `${CONFIG.operator.trade_name} licence key\n\n${token}\n\nTo restore it, open ${CONFIG.site_url}, choose your credits in the header, and paste the key.\n`, "text/plain"),
    );
    return [copy, save];
  }

  async function handleHash() {
    const { token, error } = parseLicenseHash(location.hash);
    if (!token && !error) return;
    history.replaceState(null, "", location.pathname + location.search);
    if (error) {
      showBanner("error", [LICENSE_ERRORS[error] ?? "Something went wrong with your licence.", " Contact ", linkTo(`mailto:${CONFIG.operator.email}`, CONFIG.operator.email), "."]);
      return;
    }
    const res = await wallet.add(token!);
    if (!res.ok) {
      showBanner("error", [res.error, " Contact ", linkTo(`mailto:${CONFIG.operator.email}`, CONFIG.operator.email), "."]);
      return;
    }
    const p = res.payload;
    showBanner("ok", [
      res.duplicate ? "This licence was already in this browser. " : `Thank you! ${p.credits} contract credit${p.credits === 1 ? "" : "s"} added. `,
      p.mode === "test" ? "(Test licence.) " : "",
      "Keep a copy of your licence key: you'll need it on another device or if you clear your browser.",
    ], keyActions(token!.trim(), p.lid));
  }

  // ---------- buy dialog ----------
  const buy = el("dialog", { class: "modal", "aria-labelledby": "buy-title" });
  document.body.append(buy);
  let onSample: (() => void) | undefined;

  function openBuy(opts: { reason?: string; onSample?: () => void } = {}) {
    onSample = opts.onSample;
    buy.replaceChildren();
    const c = CONFIG.checkout;
    buy.append(el("h2", { id: "buy-title" }, "Unlock final contracts"));
    if (opts.reason) buy.append(el("p", { class: "lead" }, opts.reason));

    const agree = el("input", { type: "checkbox", id: "buy-agree" });
    const plans = el("div", { class: "plans" });
    const links: HTMLAnchorElement[] = [];
    for (const id of Object.keys(PRODUCTS) as ProductId[]) {
      const p = c.products[id];
      const credits = PRODUCTS[id].credits;
      const card = el("div", { class: "plan" });
      card.append(el("h3", {}, p.label), el("p", { class: "price" }, formatPrice(p.price)));
      card.append(el("p", {}, credits === 1 ? "1 contract credit" : `${credits} contract credits (${formatPrice(Math.round((p.price / credits) * 100) / 100)} each)`));
      const a = el("a", { href: p.url, class: "button primary", rel: "noopener", "aria-disabled": "true" }, `Buy ${p.label.toLowerCase()}`);
      a.addEventListener("click", (e) => {
        if (!agree.checked) {
          e.preventDefault();
          agreeLabel.classList.add("attention");
          agree.focus();
        }
      });
      links.push(a);
      card.append(a);
      plans.append(card);
    }
    buy.append(plans);

    const fine = el("ul", { class: "fineprint" });
    fine.append(
      el("li", {}, "One credit unlocks one contract package (the agreement with its schedules, addenda and French version) between one creator and one brand or collaborator. Edit and re-download it as often as you like."),
      el("li", {}, "Previews, drafts and invoices are free and don't use credits."),
      el("li", {}, "After paying you come back here and your licence key is added to this browser. It works offline. Keep the copy we show you."),
      rich("li", {}, [`Not happy? Email `, linkTo(`mailto:${CONFIG.operator.email}`, CONFIG.operator.email), ` within ${CONFIG.legal.refund_days} days of purchase for a full refund.`]),
      el("li", {}, `Prices are in ${c.currency}. Any sales tax is shown at checkout. Payment is handled by ${c.provider_name}; we never see your card.`),
      el("li", {}, "These are drafting templates, not legal advice."),
    );
    buy.append(fine);
    buy.append(el("p", { class: "seller" }, `Sold by ${CONFIG.operator.legal_name}, ${CONFIG.operator.address}. Email ${CONFIG.operator.email}. Phone ${CONFIG.operator.phone}.`));

    const agreeLabel = rich("label", { class: "agree", for: "buy-agree" }, [
      agree, " I have read and agree to the ", linkTo("./terms.html", "Terms of Use"), " and the ", linkTo("./privacy.html", "Privacy Policy"), ".",
    ]);
    agree.addEventListener("change", () => {
      for (const a of links) a.setAttribute("aria-disabled", String(!agree.checked));
      agreeLabel.classList.remove("attention");
    });
    buy.append(agreeLabel);

    const actions = el("div", { class: "actions" });
    if (onSample) {
      const sample = el("button", { type: "button" }, "Download a watermarked sample instead");
      sample.addEventListener("click", () => {
        buy.close();
        onSample?.();
      });
      actions.append(sample);
    }
    const have = el("button", { type: "button" }, "I already have a licence key");
    have.addEventListener("click", () => {
      buy.close();
      void openWallet();
    });
    const close = el("button", { type: "button" }, "Close");
    close.addEventListener("click", () => buy.close());
    actions.append(have, close);
    buy.append(actions);
    buy.showModal();
  }

  // ---------- wallet dialog ----------
  const walletDlg = el("dialog", { class: "modal", "aria-labelledby": "wallet-title" });
  document.body.append(walletDlg);

  async function openWallet() {
    const st = await wallet.state();
    walletDlg.replaceChildren(el("h2", { id: "wallet-title" }, "Your licences"));
    walletDlg.append(rich("p", {}, [el("strong", {}, String(st.remaining)), ` of ${st.total} contract credits left.`]));
    if (st.licenses.some((l) => l.mode === "test")) walletDlg.append(el("p", { class: "warn" }, "Includes test licences, which aren't from a real purchase."));
    if (st.rejected) walletDlg.append(el("p", { class: "warn" }, `${st.rejected} stored key(s) aren't valid for this site and were ignored.`));

    if (st.licenses.length) {
      const t = el("table", { class: "grid" });
      t.append(rich("tr", {}, [el("th", {}, "Purchased"), el("th", {}, "Credits"), el("th", {}, "Product"), el("th", {}, "Licence ID")]));
      for (const l of st.licenses) {
        t.append(rich("tr", {}, [el("td", {}, fmtDate(l.iat)), el("td", {}, String(l.credits)), el("td", {}, SKU_LABELS[l.sku] ?? l.sku), el("td", { class: "mono" }, l.lid)]));
      }
      walletDlg.append(t);
    }
    if (st.unlocks.length) {
      walletDlg.append(el("h3", {}, "Unlocked contracts"));
      const ul = el("ul", { class: "notes" });
      for (const u of st.unlocks) ul.append(el("li", {}, `${u.label} (${u.at.slice(0, 10)})`));
      walletDlg.append(ul);
    }

    walletDlg.append(el("h3", {}, "Add a licence key"));
    const input = el("textarea", { rows: "3", "aria-label": "Licence key", placeholder: "amk1.…" });
    const msg = el("p", { class: "help", role: "status" });
    const add = el("button", { type: "button", class: "primary" }, "Add key");
    add.addEventListener("click", async () => {
      const res = await wallet.add(input.value);
      if (!res.ok) {
        msg.textContent = res.error;
        return;
      }
      await refreshChip();
      await openWallet();
    });
    walletDlg.append(input, add, msg);

    walletDlg.append(el("h3", {}, "Backup"));
    walletDlg.append(el("p", { class: "help" }, "Your keys and unlocked contracts are stored only in this browser. Download a backup to move them to another device."));
    const io = el("div", { class: "actions" });
    const exp = el("button", { type: "button" }, "Download backup");
    exp.addEventListener("click", () => download("licence-backup.json", JSON.stringify(wallet.exportFile(), null, 2), "application/json"));
    const impLabel = el("label", { class: "filebtn" }, "Restore backup");
    const imp = el("input", { type: "file", accept: "application/json" });
    imp.addEventListener("change", async () => {
      const file = imp.files?.[0];
      imp.value = "";
      if (!file) return;
      try {
        wallet.importFile(await readFile(file));
        await refreshChip();
        await openWallet();
      } catch (e) {
        msg.textContent = (e as Error).message;
      }
    });
    impLabel.append(imp);
    const more = el("button", { type: "button" }, "Buy more");
    more.addEventListener("click", () => {
      walletDlg.close();
      openBuy();
    });
    const close = el("button", { type: "button" }, "Close");
    close.addEventListener("click", () => walletDlg.close());
    io.append(exp, impLabel, more, close);
    walletDlg.append(io);
    if (!walletDlg.open) walletDlg.showModal();
  }

  await handleHash();
  window.addEventListener("hashchange", () => void handleHash().then(refreshChip));
  await refreshChip();

  return {
    enabled: true,
    async gate(draft, deal) {
      const st = await wallet.state();
      const unlocked = deal ? await wallet.isUnlocked(deal.key) : false;
      return decideExport({ enabled: true, draft, unlocked, remaining: st.remaining });
    },
    async unlock(deal) {
      const ok = await wallet.unlock(deal.key, deal.label);
      await refreshChip();
      return ok;
    },
    async remaining() {
      return (await wallet.state()).remaining;
    },
    openBuy,
  };
}
