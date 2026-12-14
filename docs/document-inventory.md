# Document inventory (v0.2)

Status of every document in the brand deal contract and rate pack, the app's own legal pages, and what must be verified before the pack is sold.

**Every template is a drafting tool, not legal advice. A lawyer in each governing jurisdiction must review each final template before sale.**

## Documents

| # | Document | File | Status | Jurisdiction | Notes |
|---|---|---|---|---|---|
| 1 | Brand deal agreement (master) | `templates/brand-deal-agreement.md` | Drafted v0.1 (EN) | CA (all provinces/territories), US (all states + DC) via governing-law field | 20 numbered clauses after conditionals, plus Schedule A (deliverables and fees) and Schedule B (usage licence). Covers the eight core clauses: deliverables, payment, usage rights, revisions, exclusivity, disclosure, confidentiality, termination and kill fee. Clauses shared with the other agreements are in `templates/clauses/`. |
| 2 | Campaign brief (Exhibit 1) | `templates/addenda/campaign-brief.md` | Drafted v0.1 | Any | Directs the creative only. The agreement wins on conflict. |
| 3 | Usage rights licence | Schedule B + Ownership and Usage Licence clause | Drafted v0.1 | Any | Four variables: channels, paid amplification, duration, name and likeness. Also territory, edits, raw footage, post-term takedown. |
| 4 | Paid usage and whitelisting addendum | `templates/addenda/whitelisting.md` | Drafted v0.1 | Any | Platform partnership tools only. Never shares passwords. Spend cap, copy approval, comment moderation, reporting and end of access. |
| 5 | Exclusivity addendum | `templates/addenda/exclusivity.md` | Drafted v0.1 | Any | Narrow category, pre/post windows, platform scope, carve-outs, fee. |
| 6 | Ambassador agreement (long-term) | `templates/ambassador-agreement.md` | Drafted v0.2 (EN), **needs legal review** | Any, via governing-law field | Term in months with renewal (mutual, automatic or brand option) and termination for convenience. Monthly retainer paid in advance or arrears, with an optional one-month rollover for deliverables the brand delays. Performance targets are not guarantees. Optional bonus, commission on tracked sales and appearance days. Exclusivity covers the whole term. Reuses the shared clauses. Brief, whitelisting and exclusivity addenda attach as for a brand deal. |
| 7 | Gifting / barter release | `templates/addenda/gifting-release.md` | Drafted v0.1 | Any | Organic reposts only. Paid use explicitly excluded unless a separate paid agreement is signed. |
| 8 | Confidentiality agreement (NDA) | `templates/addenda/nda.md` | Drafted v0.1 | Any | Mutual or one-way. Expressly preserves advertising disclosure duties. |
| 9a | Minor guardian addendum | `templates/addenda/minor-guardian.md` | Drafted v0.1, **needs legal review** | Per creator's province/state | Consent, supervision, trust set-aside %, court approval clause. |
| 9b | Loan-out inducement | `templates/addenda/loan-out.md` | Drafted v0.1, **needs legal review** | Any | Personal promises, look to the lender for pay, fallback to direct performance. |
| 10 | Creator collaboration agreement | `templates/collab-agreement.md` | Drafted v0.2 (EN), **needs legal review** | Any, via governing-law field | Lead creator and collaborator. Covers four money models: no money, revenue split (sponsorship only or all project revenue) and flat fee. Also covers cost sharing, ownership (each owns or lead owns), credit, approvals, takedown, an optional sponsor (the collaborator is bound only by sponsor terms received in writing) and a not-a-partnership clause. Minor collaborator with guardian consent. No brand addenda or invoice. |
| 11 | Usage pricing schedule | `templates/form-schema.json` → `pricing_rules`, rate card tab | Built | — | Paid 20-50%, whitelisting 50-100%, perpetual 100-150% (one vendor benchmark, billo.app). Configurable. Duration multipliers are creator-defined placeholders, not benchmarks. |
| 12 | Rate card (private) | Rate card tab (`src/ratecard-ui.ts`) | Built | — | Stored in localStorage only. Export/import JSON. Brand-by-brand adjustments. |
| 13 | Payment terms and invoice | Fees and Payment clause; `templates/invoice.md`, `src/invoice.ts` | Terms drafted v0.1. Invoice drafted v0.2 (free bonus). | CA sales tax by the brand's province; custom tax for elsewhere | Net-30 default, invoice submission window, late interest, pause right. The invoice can bill the full fee, the deposit, the balance, one ambassador month (optionally with the one-time fees) or a custom line. Expenses are listed but not taxed. Tax rates are flagged verify. |
| 14 | Terms of Use (the app's own) | `legal/terms.md` → `/terms.html` | Drafted v0.2, **needs legal review** | Ontario governing law (configurable); consumer-law carve-outs | Covers: not legal advice; what a credit is; payment through Stripe; refund window from config; template licence; acceptable use; disclaimers; liability cap (greater of 12 months' fees or $100) with carve-outs; changes apply to future purchases only. Lawyer notes are in comments. |
| 15 | Privacy Policy (the app's own) | `legal/privacy.md` → `/privacy.html` | Drafted v0.2, **needs legal review** | PIPEDA, Quebec Law 25, CalOPPA | Contract data stays on the device. Purchase data comes through Stripe. The licence key holds no personal data. Host logs, no cookies or analytics, a Do Not Track and Global Privacy Control statement, providers and cross-border processing, retention (tax records about 6 years), rights, privacy officer, OPC and CAI complaints, children. |
| — | French versions (Quebec) | `templates/fr/pending.fr.md` | **Placeholder only. Counsel to draft.** | QC | French-first ordering, watermark and Quebec language clause are built. Clause text is not. |

## Jurisdiction model

`src/jurisdictions.ts` holds every province, territory, state and DC with an age of majority and a governing-law phrase.

| Item | Value used | Verify |
|---|---|---|
| Age of majority, CA | 19 in BC, NB, NL, NS, NT, NU, YT. 18 in AB, MB, ON, PE, QC, SK. | Yes. Note: the earlier note said "19 in BC, 18 elsewhere". That only holds for ON and QC; four other provinces and all three territories are also 19. |
| Age of majority, US | 18, except AL 19, NE 19, MS 21. | Yes |
| Quebec | French first for contracts of adhesion. A "negotiated?" question decides whether English-only is allowed. | Yes. Charter of the French Language as amended by Bill 96. **s.55 claim about drafting fees is unverified and is not used anywhere.** |
| Ontario | Ontario governing law. Minor and loan-out addenda. Note on paying minors' money (Children's Law Reform Act). | Yes |
| US states | Governing law is selectable for all states. State notes only for CA, IL, MN and NY (freelance worker protection acts; minors in content). | Yes. Every note is flagged verify. Other states have no notes yet. |
| Sales tax on invoices | Place of supply is the brand's province. GST 5% (AB, BC, MB, SK, NT, NU, YT). HST 13% ON, 14% NS, 15% NB, NL, PE. QC: GST 5% plus QST 9.975%. Brands outside Canada are zero-rated. Tax applies to fees, not reimbursed expenses. | Yes. The NS rate (14% from April 1, 2025), the place-of-supply rules for services and the zero-rating of exported services. Source: CRA, Revenu Québec. |

## Verify before selling

Each item below is shown in the app as a warning or a "Verify" note. Check each one against the primary source.

### Tax

- [ ] **IRS 1099-NEC threshold** for 2026 payments ($2,000) and for 2025 ($600). Source: IRS.
- [ ] **W-9 / W-8BEN / W-8BEN-E** selection logic (`tax-form-us`, `tax-form-nonus` rules). Source: IRS.
- [ ] **Regulation 105** 15% withholding for Canadian payers of non-residents for services rendered in Canada, and the **name of the waiver form**. The earlier note said "Form R105", from a blog. Treat it as unverified. The app warning does not name a form. Source: CRA.
- [ ] **GST/HST small-supplier threshold** ($30,000 over four consecutive quarters) and the **QST** equivalent. Source: CRA, Revenu Québec.
- [ ] CRA reporting of non-monetary income (gifted products). Source: CRA platform economy guidance.
- [ ] Contractor status: CRA "in business on their own account" test; California ABC test (AB 5). Independent contractor clause and questionnaire flag.

### Disclosure

- [ ] **FTC** Endorsement Guides (16 CFR Part 255, revised 2023) and current "Disclosures 101" text. Disclosure clause (a)-(b).
- [ ] **Ad Standards** Influencer Marketing Disclosure Guidelines (updated Fall 2025): clear, prominent, inseparable, per post, not in bio.
- [ ] **Competition Bureau** guidance on influencer marketing (Competition Act).
- [ ] Same-language disclosure requirement.

### State and provincial

- [ ] NY Freelance Isn't Free Act (statewide, $800 threshold, effective Aug 28, 2024) and NYC FIFA.
- [ ] Illinois Freelance Worker Protection Act ($500, effective July 1, 2024).
- [ ] California Freelance Worker Protection Act (SB 988, $250, effective 2025).
- [ ] Minors: CA Coogan / content-creator amendments, IL vlogger trust (2024), MN under-14 restriction (2025), NY child performer rules, ON minor property rules.
- [ ] Late-interest rate (default 1.5%/month) against interest-disclosure and usury rules (e.g. Canada Interest Act annual-rate disclosure).

### Templates

- [ ] Lawyer review of each template in each target jurisdiction, including the new ambassador and collaboration agreements.
- [ ] Ambassador: commission on tracked sales (reporting, returns, audit), automatic renewal, and termination for convenience against consumer and contract law where the creator lives.
- [ ] Collaboration: a revenue split can look like a partnership. Check the not-a-partnership clause and the tax reporting for splits.
- [ ] French clause text from Quebec counsel, one file per document: `templates/fr/<document-id>.fr.md`.

### Checkout and the app's own terms

- [ ] Lawyer review of `legal/terms.md` and `legal/privacy.md`, then set `legal.reviewed_by_lawyer`.
- [ ] **Ontario internet agreements:** disclosure before purchase, an express chance to accept or decline and correct errors, and a copy of the agreement within 15 days. Check that the buy dialog, Stripe checkout, Stripe receipt and Terms together meet this. Confirm whether the Consumer Protection Act, 2002 or its 2023 replacement is in force on the go-live date.
- [ ] **Quebec Consumer Protection Act:** distance-contract disclosures and the copy of the contract; limits on liability exclusions, on unilateral changes and on arbitration clauses (the Terms avoid all three).
- [ ] **Charter of the French language** (as amended in 2022): whether the Terms, the checkout and the buy dialog must be offered in French first to Quebec consumers.
- [ ] **Quebec Law 25:** privacy officer named and published, governance policies, and the privacy assessment before personal information leaves Quebec (Stripe, Cloudflare, email provider).
- [ ] **CalOPPA:** the policy is posted conspicuously, with an effective date, categories collected, third parties, the Do Not Track statement and how changes are notified.
- [ ] **EU and UK buyers:** GDPR and VAT on digital services apply if you sell to them. Decide whether to block, support or ignore.
- [ ] **Merchant of record:** sell as yourself through Stripe (you handle sales tax), or use a merchant-of-record service.
- [ ] **Sales tax on your own sales:**
  - GST/HST registration and the small-supplier threshold;
  - QST registration for sales to Quebec consumers;
  - US state rules on digital products and economic nexus.
- [ ] **Refund policy:** the length (default 14 days) and the honour-system credit model stated in the Terms.

## Deferred

- Management and talent agency agreements (Option C).
- State-specific clauses beyond notes (only notes exist today).
- French versions of the ambassador and collaboration agreements, the invoice and the app's own legal pages.
- A server-side credit ledger. It is not planned, because it would need deal data or device identifiers (see `docs/checkout-setup.md`).

## Template syntax

Templates are Markdown with a small directive set, rendered by `src/render.ts`:

| Syntax | Meaning |
|---|---|
| `{{field_id}}` | Formatted value (dates, money, option labels). Blank values render as `[____ Label ____]` and force a DRAFT watermark. |
| `{{field_id\|lower}}` | Same, first letter lower-cased for mid-sentence use. |
| `{{#if name}}…{{else}}…{{/if}}` | `name` is a named condition from `form-schema.json`, a field id (truthy), or `field=value`. Prefix `!` negates. Nesting is allowed. |
| `{{> partial}}` | Generated block: `deliverables_table`, `fee_table`, `signatures`, `usage_term`, `dispute_clause`, `invoice_table`. |
| `{{> clauses/name}}` | Includes `templates/clauses/name.md`, a clause shared by several agreements. Includes can nest. |
| `## Heading` | Numbered automatically in output order, so removed clauses leave no gaps. Schedules and Signatures are not numbered. |
| `---pagebreak---` | Page break in the PDF. |
| `<!-- … -->` | Comment, stripped from output. |

Fields starting with `_` are derived in `src/logic.ts`. Examples:

- fees: `_total_fee`, `_deposit_amount`, `_retainer_total`;
- dates: `_term_end`, `_invoice_due_date`;
- parties: `_counterparty`, `_counterparty_name`, `_payee_name`, `_agreement_name`;
- jurisdiction: `_governing_law_phrase`, `_age_of_majority`.

Repeater item fields can have their own `show_if`, for example "Posted by" only for collaborations. Sections and rules with `"scope": "invoice"` apply only to the invoice.
