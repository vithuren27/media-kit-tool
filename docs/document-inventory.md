# Document inventory (v0.1)

Status of every document in the brand deal contract and rate pack, and what must be verified before the pack is sold.

**Every template is a drafting tool, not legal advice. A lawyer in each governing jurisdiction must review each final template before sale.**

## Documents

| # | Document | File | Status | Jurisdiction | Notes |
|---|---|---|---|---|---|
| 1 | Brand deal agreement (master) | `templates/brand-deal-agreement.md` | Drafted v0.1 (EN) | CA (all provinces/territories), US (all states + DC) via governing-law field | 20 numbered clauses after conditionals, plus Schedule A (deliverables and fees) and Schedule B (usage licence). Covers the eight core clauses: deliverables, payment, usage rights, revisions, exclusivity, disclosure, confidentiality, termination and kill fee. |
| 2 | Campaign brief (Exhibit 1) | `templates/addenda/campaign-brief.md` | Drafted v0.1 | Any | Directs the creative only. The agreement wins on conflict. |
| 3 | Usage rights licence | Schedule B + Ownership and Usage Licence clause | Drafted v0.1 | Any | Four variables: channels, paid amplification, duration, name and likeness. Also territory, edits, raw footage, post-term takedown. |
| 4 | Paid usage and whitelisting addendum | `templates/addenda/whitelisting.md` | Drafted v0.1 | Any | Platform partnership tools only. Never shares passwords. Spend cap, copy approval, comment moderation, reporting and end of access. |
| 5 | Exclusivity addendum | `templates/addenda/exclusivity.md` | Drafted v0.1 | Any | Narrow category, pre/post windows, platform scope, carve-outs, fee. |
| 6 | Ambassador agreement (long-term) | — | **Planned v0.2** | — | Needs monthly retainer, performance metrics and broader exclusivity. Reuses the master clauses. |
| 7 | Gifting / barter release | `templates/addenda/gifting-release.md` | Drafted v0.1 | Any | Organic reposts only. Paid use explicitly excluded unless a separate paid agreement is signed. |
| 8 | Confidentiality agreement (NDA) | `templates/addenda/nda.md` | Drafted v0.1 | Any | Mutual or one-way. Expressly preserves advertising disclosure duties. |
| 9a | Minor guardian addendum | `templates/addenda/minor-guardian.md` | Drafted v0.1, **needs legal review** | Per creator's province/state | Consent, supervision, trust set-aside %, court approval clause. |
| 9b | Loan-out inducement | `templates/addenda/loan-out.md` | Drafted v0.1, **needs legal review** | Any | Personal promises, look to the lender for pay, fallback to direct performance. |
| 10 | Creator collaboration agreement | — | **Planned v0.2** | — | Creator-to-creator. Different parties: needs revenue/fee split and joint ownership options. |
| 11 | Usage pricing schedule | `templates/form-schema.json` → `pricing_rules`, rate card tab | Built | — | Paid 20-50%, whitelisting 50-100%, perpetual 100-150% (one vendor benchmark, billo.app). Configurable. Duration multipliers are creator-defined placeholders, not benchmarks. |
| 12 | Rate card (private) | Rate card tab (`src/ratecard-ui.ts`) | Built | — | Stored in localStorage only. Export/import JSON. Brand-by-brand adjustments. |
| 13 | Payment terms and invoice | Fees and Payment clause | Terms drafted. **Invoice template not built (bonus, v0.2).** | — | Net-30 default, invoice submission window, late interest, pause right. |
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

- [ ] Lawyer review of each template in each target jurisdiction.
- [ ] French clause text from Quebec counsel, one file per document: `templates/fr/<document-id>.fr.md`.
- [ ] App's own terms of use and privacy policy (not researched).

## Deferred

- Management and talent agency agreements (Option C).
- Ambassador agreement, creator collaboration agreement, invoice template.
- State-specific clauses beyond notes (only notes exist today).
- App terms of use and privacy policy.

## Template syntax

Templates are Markdown with a small directive set, rendered by `src/render.ts`:

| Syntax | Meaning |
|---|---|
| `{{field_id}}` | Formatted value (dates, money, option labels). Blank values render as `[____ Label ____]` and force a DRAFT watermark. |
| `{{field_id\|lower}}` | Same, first letter lower-cased for mid-sentence use. |
| `{{#if name}}…{{else}}…{{/if}}` | `name` is a named condition from `form-schema.json`, a field id (truthy), or `field=value`. Prefix `!` negates. Nesting is allowed. |
| `{{> partial}}` | Generated block: `deliverables_table`, `fee_table`, `signatures`, `usage_term`, `dispute_clause`. |
| `## Heading` | Numbered automatically in output order, so removed clauses leave no gaps. Schedules and Signatures are not numbered. |
| `---pagebreak---` | Page break in the PDF. |
| `<!-- … -->` | Comment, stripped from output. |

Fields starting with `_` are derived in `src/logic.ts` (`_total_fee`, `_deposit_amount`, `_governing_law_phrase`, `_age_of_majority`, …).
