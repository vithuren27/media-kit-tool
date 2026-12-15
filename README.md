# AI-Media-Kit: Creator Contract Builder

A jurisdiction-aware contract builder and private rate card for creators doing brand deals. You fill in a web form and the app renders a finished PDF **in the browser**. Creator data never leaves the device: there is no account and no upload. The only server code is a small licence function that runs after a purchase, and it never sees deal data.

> **Drafting tool, not legal advice.** The templates have not been reviewed by a lawyer. See [`docs/document-inventory.md`](docs/document-inventory.md) for what must be verified before the pack is sold.

## What it does

- **Agreements:** three main agreements, chosen by deal type.
  - Brand deal agreement: one campaign.
  - Ambassador agreement: a monthly retainer over a term, with renewal, termination for convenience, performance targets and bonus, commission and appearances.
  - Creator collaboration agreement: creator to creator, with a revenue split or flat fee, cost sharing, ownership, credit and takedown, and an optional sponsor.
- **Other documents:** gifting/barter release and NDA, plus the campaign brief exhibit and four addenda (paid usage and whitelisting, exclusivity, minor guardian consent, loan-out inducement).
- **Invoice (free bonus):** built from the same answers. It can bill the full fee, the deposit, the balance, one ambassador month or a custom line.
  - Canadian GST/HST/QST is set by the brand's province. Brands outside Canada are zero-rated. A custom tax is also possible.
  - Reimbursed expenses are listed but not taxed.
- **Conditional logic:** addenda and clauses are added or removed based on your answers, and clauses renumber automatically. Shared clauses live once in `templates/clauses/`.
- **Jurisdictions:** every Canadian province and territory, every US state and DC. The governing law is selectable, and the age of majority is shown for each region. There are notes for Quebec, Ontario, California, Illinois, Minnesota and New York.
- **Quebec:** the app detects a Quebec party and asks whether the contract was negotiated. It blocks English-only output for contracts of adhesion and puts the French version first. French clause text is **pending counsel**, so French output is watermarked DRAFT.
- **Checks:** 33 cross-field rules: 27 for contracts and 6 for invoices. They include:
  - Quebec French-first, whitelisting without paid rights, perpetual usage with no fee, unpaid exclusivity;
  - tax form mismatch, the Regulation 105 warning and the GST/HST threshold;
  - ambassador targets and commission, and collaboration partnership risk;
  - invoice tax without a registration number.
- **Private rate card:** base rates by platform and format, brand-by-brand adjustments, usage add-ons and licence length multipliers. It suggests a fee, or a monthly retainer for ambassador deals, that you can apply to the contract.
- **Checkout:** Single contract (USD $19, 1 credit) and Five-pack (USD $49, 5 credits) through Stripe Payment Links. The credits come back as a signed licence key that is checked offline. Drafts, previews and invoices never use a credit. See [`docs/checkout-setup.md`](docs/checkout-setup.md).
- **The app's own legal pages:** Terms of Use (`/terms.html`) and Privacy Policy (`/privacy.html`). They are written once in `legal/*.md` and filled in from `site.config.json` at build time.
- **Privacy:** the form never asks for a SIN, SSN, ITIN or bank details. It records only whether a tax form was received. Answers, the rate card and licences are kept in `localStorage`. The production build ships a CSP with `connect-src 'none'`, so the page cannot send data in the background.
- **No kill fee default:** the creator must choose one on purpose.

## Run it

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run build
```

`npm run build` writes a static site to `dist/`, and `npm run preview` serves it locally. Node 22.18 or later is needed.

Checkout stays off, and contracts download free, until `site.config.json` is complete. The build prints what is missing.

## Selling it

Full steps are in [`docs/checkout-setup.md`](docs/checkout-setup.md). In short:

1. Run `npm run keys`. Put the public key in `site.config.json` and the private key in your host's secret store.
2. Create the two Stripe products and Payment Links. Each link redirects to `/api/license?session_id={CHECKOUT_SESSION_ID}`.
3. Deploy to Cloudflare Pages (the `functions/` folder is the licence endpoint). Set `STRIPE_SECRET_KEY`, `LICENSE_PRIVATE_KEY`, `STRIPE_PRICE_SINGLE` and `STRIPE_PRICE_FIVE_PACK`.
4. Fill in the seller details, links and dates in `site.config.json`.
5. Have a lawyer review the templates and the legal pages. Settle sales tax on your own sales with an accountant.

**Licensing model.** One credit unlocks one contract package: one document type between one creator and one brand or collaborator. The buyer can then edit and re-download it freely. Credits are counted in the buyer's browser on the honour system, and the reasons are in the setup guide.

Support commands:
- `npm run issue-license` creates complimentary or replacement keys.
- `npm run license-id` gives the id to revoke after a refund.

## Layout

```
templates/
  form-schema.json          16 sections, 157 fields (+7 per deliverable), 41 named conditions, 33 rules, pricing_rules, documents, invoice
  brand-deal-agreement.md   master agreement (EN)
  ambassador-agreement.md   long-term ambassador agreement (EN)
  collab-agreement.md       creator collaboration agreement (EN)
  invoice.md                invoice
  clauses/*.md              clauses shared by the agreements ({{> clauses/name}})
  addenda/*.md              brief, whitelisting, exclusivity, minor guardian, loan-out, gifting release, NDA
  fr/pending.fr.md          French placeholder until counsel supplies <document-id>.fr.md files
legal/terms.md, privacy.md  the app's own Terms of Use and Privacy Policy (placeholders filled from site.config.json)
site.config.json            seller details, prices, Payment Links, licence public key, legal dates
src/
  logic.ts        condition evaluator, defaults, hidden-field stripping, derived values, validation
  render.ts       template engine ({{field}}, {{#if}}, {{> partial}}, clause numbering)
  partials.ts     deliverables table, fee table, signatures, dispute clause, invoice table
  documents.ts    picks documents, orders French first, collects blanks, draft reasons, notes; builds the invoice
  invoice.ts      invoice lines and sales tax
  pdf.ts          PDF renderer (pdf-lib, standard fonts, lazy-loaded)
  pricing.ts      rate card and quote
  jurisdictions.ts provinces/states, ages of majority, law phrases, sales tax rates, notes (all flagged verify)
  license.ts      licence wallet, credit rules, download decision
  checkout-ui.ts  buy dialog, licences dialog, post-purchase banner
  config.ts, legal.ts  site settings; legal page rendering
  main.ts, ratecard-ui.ts, preview.ts, blocks.ts, storage.ts, dom.ts, styles.css   UI
shared/           licence token format and signing (browser, function and scripts)
server/license.ts licence endpoint logic (web-standard Request/Response)
functions/api/    Cloudflare Pages Function adapter
scripts/          npm run keys / issue-license / license-id
public/_headers   security headers for Cloudflare Pages
docs/             document inventory and verification checklist, checkout setup
tests/            unit tests plus combinatorial render tests (417 tests)
```

## Adding a French template

Create `templates/fr/<document-id>.fr.md` using the same placeholders as the English version. The document ids are in `form-schema.json` → `documents`, for example `ambassador_agreement`. The new file replaces the placeholder automatically, and the "French text is pending" draft reason goes away for that document.

## Decisions

| Question | Decision |
|---|---|
| Repo | `vithuren27/ai-media-kit` |
| PDF approach | Web form that renders the PDF in the browser (not an AcroForm template) |
| US state clauses | Built in parallel with Canada, not deferred. Governing law is selectable for every state. State notes exist for CA, IL, MN and NY so far. |
| Pricing benchmarks | One vendor source (billo.app). Configurable starting points only. |
| Kill fee | No default |
| SIN / SSN | Never collected |
| Checkout | Stripe Payment Links plus a signed licence key delivered in the URL fragment. No accounts and no server-side deal data. Credits are counted on the honour system. |
| What uses a credit | The final PDF of a contract package. Previews, drafts, samples, invoices and the rate card are free. |

## Open items

1. Lawyer review of each template, per jurisdiction, and of the Terms of Use and Privacy Policy.
2. French clause text from Quebec counsel, and French versions of the app's own terms if needed for Quebec consumers. Verify the Charter point before relying on it.
3. Verify the tax thresholds, sales tax rates and disclosure rules (checklist in the inventory).
4. Seller setup: operator details, Stripe account and products, hosting, signing keys and sales tax registration on your own sales.
5. More US state notes.
