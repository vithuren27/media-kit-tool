# ai-media-kit: Creator Contract Builder

A jurisdiction-aware contract builder and private rate card for creators doing brand deals. You fill in a web form and the app renders a finished PDF **in the browser**. There is no server, account or upload, and creator data never leaves the device.

> **Drafting tool, not legal advice.** The templates are v0.1 and have not been reviewed by a lawyer. See [`docs/document-inventory.md`](docs/document-inventory.md) for what must be verified before the pack is sold.

## What it does

- **Documents:** brand deal agreement (master, 20 clauses with schedules), campaign brief exhibit, paid usage and whitelisting addendum, exclusivity addendum, minor guardian consent, loan-out inducement, gifting/barter release, NDA.
- **Conditional logic:** addenda are added or removed based on your answers (minor, loan-out, whitelisting, exclusivity, brief). Clauses renumber automatically.
- **Jurisdictions:** every Canadian province and territory, every US state and DC. The governing law is selectable. Age of majority is shown per region. Notes are shown for Quebec, Ontario, California, Illinois, Minnesota and New York.
- **Quebec:** detects a Quebec party, asks whether the contract was negotiated, and blocks English-only output for contracts of adhesion. When French is selected, the French version comes first. French clause text is **pending counsel**, so French output is watermarked DRAFT.
- **Checks:** 20 cross-field rules: Quebec French-first, whitelisting without paid rights, perpetual usage with no fee, unpaid exclusivity, tax form mismatch (W-9 / W-8BEN / W-8BEN-E), Regulation 105 warning, GST/HST threshold, deliverables after the campaign end, and more.
- **Private rate card:** base rates by platform and format, brand-by-brand adjustments, usage add-ons (benchmark defaults: paid 30%, whitelisting 75%, perpetual 100%), licence length multipliers. It produces a suggested fee you can apply to the contract.
- **Privacy:** the form never asks for a SIN, SSN, ITIN or bank details. It records only whether a tax form was received. Answers and the rate card are kept in `localStorage` and can be saved or loaded as JSON files. The production build ships a CSP with `connect-src 'none'`.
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

`npm run build` writes a static site to `dist/` that can be hosted anywhere (Netlify, Cloudflare Pages, GitHub Pages) or opened locally with `npm run preview`.

## Layout

```
templates/
  form-schema.json          12 sections, 107 fields (+6 per deliverable), 28 named conditions, 20 rules, pricing_rules, documents
  brand-deal-agreement.md   master agreement (EN)
  addenda/*.md              brief, whitelisting, exclusivity, minor guardian, loan-out, gifting release, NDA
  fr/pending.fr.md          French placeholder until counsel supplies <document-id>.fr.md files
src/
  logic.ts        condition evaluator, defaults, hidden-field stripping, derived values, validation
  render.ts       template engine ({{field}}, {{#if}}, {{> partial}}, clause numbering)
  partials.ts     deliverables table, fee table, signatures, dispute clause
  documents.ts    picks documents, orders French first, collects blanks, draft reasons, notes
  pdf.ts          PDF renderer (pdf-lib, standard fonts, lazy-loaded)
  pricing.ts      rate card and quote
  jurisdictions.ts provinces/states, ages of majority, law phrases, notes (all flagged verify)
  main.ts, ratecard-ui.ts, preview.ts, storage.ts, styles.css   UI
docs/document-inventory.md  status of each document, verification checklist, template syntax
tests/                      unit tests plus a combinatorial render test (259 tests)
```

## Adding a French template

Create `templates/fr/<document-id>.fr.md` (ids are in `form-schema.json` → `documents`, e.g. `brand_deal_agreement`) using the same placeholders as the English version. It replaces the placeholder automatically, and the "French text is pending" draft reason goes away for that document.

## Decisions

| Question | Decision |
|---|---|
| Repo | `vithuren27/ai-media-kit` |
| PDF approach | Web form that renders the PDF in the browser (not an AcroForm template) |
| US state clauses | Built in parallel with Canada, not deferred. Governing law is selectable for every state. State notes exist for CA, IL, MN and NY so far. |
| Pricing benchmarks | One vendor source (billo.app). Configurable starting points only. |
| Kill fee | No default |
| SIN / SSN | Never collected |

## Open items

1. Lawyer review of each template, per jurisdiction.
2. French clause text from Quebec counsel. Verify the Charter s.55 point before relying on it.
3. Verify the tax thresholds and disclosure rules (checklist in the inventory).
4. v0.2: ambassador agreement, creator collaboration agreement, invoice template, more US state notes.
5. Terms of use and privacy policy for the app itself.
6. Checkout and licence delivery for the $19 single / $49 five-pack (not built; the app is free-standing today).
