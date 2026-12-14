<!--
  Brand Deal Agreement (master), English, v0.1.
  DRAFTING TEMPLATE, NOT LEGAL ADVICE. Must be reviewed by a lawyer in each
  governing jurisdiction before sale. Placeholders are field ids from
  templates/form-schema.json; fields starting with "_" are derived in src/logic.ts.
-->
# Brand Deal Agreement

This Brand Deal Agreement (the "**Agreement**") is dated {{agreement_date}}{{#if effective_date}} and takes effect on {{effective_date}}{{/if}}.

**Between:**

{{brand_legal_name}}{{#if brand_trade_name}}, operating as {{brand_trade_name}}{{/if}}, of {{brand_address}} (the "**Brand**"){{#if has_agency}}, represented by {{agency_name}} (the "**Agency**"), which signs as the Brand's agent{{/if}};

**and**

{{#if is_loan_out}}{{loanout_company_name}}, a company incorporated in {{loanout_jurisdiction}} (the "**Lender**"), which furnishes the services of {{creator_legal_name}} (the "**Creator**"), known online as {{creator_handles}}, of {{creator_address}}.{{else}}{{creator_legal_name}}, known online as {{creator_handles}}, of {{creator_address}} (the "**Creator**").{{/if}}

{{#if is_minor}}The Creator is under the age of majority. {{guardian_name}}, the Creator's {{guardian_relationship}}, signs this Agreement to give consent and to make the promises in the Parent or Guardian Consent Addendum.{{/if}}

The Brand wants the Creator to make and publish content for the campaign called "{{campaign_name}}" featuring {{products_featured}} (the "**Campaign**"). The parties agree as follows.

## Definitions

"**Content**" means the photos, videos, audio, captions and other material the Creator makes under this Agreement, including drafts{{#if raw_footage}} and raw footage{{/if}}.

"**Deliverables**" means the Content listed in Schedule A.

"**Total Fee**" means {{_total_fee}}, as broken down in Schedule A.

"**Payee**" means {{#if is_loan_out}}the Lender{{else}}the Creator{{/if}}.

"**Business day**" means a day other than a Saturday, Sunday or public holiday where the party giving notice is located.

## Term

This Agreement runs from {{#if effective_date}}{{effective_date}}{{else}}{{agreement_date}}{{/if}} until the later of {{campaign_end}} and the end of the usage licence in the Ownership and Usage Licence section, unless ended earlier under the Cancellation, Termination and Kill Fee section. Sections that by their nature should survive (payment, licence terms already granted, confidentiality, indemnity, and governing law) survive the end of this Agreement.

## Deliverables

(a) The Creator will make and, where Schedule A says so, publish the Deliverables on the dates in Schedule A, between {{campaign_start}} and {{campaign_end}}.

(b) Each published Deliverable will stay live on the Creator's account for at least the period in Schedule A. After that period the Creator may archive or delete it.

(c) The Creator decides how to make the Content, including style, voice, location and equipment, within the brief and this Agreement.

(d) If the Creator cannot meet a date because of illness, a platform outage or another cause outside the Creator's control, the Creator will tell the Brand promptly and the parties will agree a new date in good faith.

## Creative Brief and Approvals

(a) {{#if has_brief}}The campaign brief attached as Exhibit 1 guides the creative direction. If the brief conflicts with this Agreement, this Agreement wins.{{else}}The Brand will give the Creator any creative guidance in writing before production starts. If guidance conflicts with this Agreement, this Agreement wins.{{/if}}

(b) The Creator will send a draft of each Deliverable to {{brand_contact_name}} ({{brand_contact_email}}) at least {{draft_due_days}} business days before its go-live date.

(c) The Brand will approve the draft or give specific written feedback within {{revision_feedback_days}} business days. {{#if deemed_approval}}If the Brand does not respond in that time, the draft is treated as approved.{{else}}The Creator will not publish a Deliverable until the Brand approves it in writing. If the Brand's delay pushes a go-live date, the Creator is not in breach.{{/if}}

(d) The Brand will not unreasonably withhold approval, and will not ask the Creator to say anything the Creator believes is untrue or to remove a required disclosure.

## Revisions

(a) The Total Fee includes {{revision_rounds}} round(s) of revisions per Deliverable. A round is one consolidated set of written feedback from the Brand.

(b) Revisions must stay within the brief. Requests that change the concept, script, location or talent after approval count as new work.

(c) {{#if extra_revision_fee}}Each extra round costs {{extra_revision_fee}}, payable with the next invoice.{{else}}Extra rounds and new work will be quoted separately and need written agreement before the Creator starts them.{{/if}}

## Fees and Payment

(a) The Brand will pay the Total Fee of {{_total_fee}} to the Payee as set out in Schedule A.

(b) {{#if payment_structure=deposit_balance}}The Payee will invoice a deposit of {{deposit_pct}}% ({{_deposit_amount}}) on signing, and the balance ({{_balance_amount}}) after the last Deliverable is delivered or published.{{/if}}{{#if payment_structure=on_completion}}The Payee will invoice the Total Fee after the last Deliverable is delivered or published.{{/if}}{{#if payment_structure=upfront}}The Payee will invoice the Total Fee on signing.{{/if}} The Payee will send each invoice within {{invoice_submission_days}} days after the work it covers, listing the Deliverables completed.

(c) The Brand will pay each invoice within {{payment_terms_days}} days of receiving it, by {{payment_method|lower}}. Payment is not conditional on the Brand's own client or campaign results.

(d) Late amounts bear interest at {{late_interest_pct}}% per month (or the highest rate the law allows, if lower) from the due date until paid. The Brand will also pay reasonable costs of collecting late amounts.

(e) The Creator may pause any unpublished work while an invoice is more than fifteen (15) days overdue, after giving written notice.

(f) Fees are stated in {{currency}} and exclude sales taxes, which are covered in the Taxes section.

## Product and Expenses

{{#if product_provided}}(a) The Brand will send the Creator {{product_description}} (approximate retail value {{product_retail_value}}) at its own cost, in time for production. {{#if product_return_required}}The Creator will return the product at the Brand's cost after the Campaign.{{else}}The Creator may keep the product. It is not a substitute for the Total Fee.{{/if}}{{else}}(a) No product is provided under this Agreement.{{/if}}

(b) {{#if expenses_reimbursed}}The Brand will reimburse reasonable expenses it approves in writing in advance{{#if expense_cap}}, up to {{expense_cap}} in total{{/if}}. The Payee will include receipts with the invoice.{{else}}Each party pays its own costs unless the Brand agrees in writing to reimburse an expense.{{/if}}

## Ownership and Usage Licence

{{#if ownership=brand_assignment}}(a) On receipt of full payment, the Creator assigns to the Brand all copyright in the final Deliverables. {{#if !raw_footage}}The Creator keeps all rights in drafts, outtakes and raw footage.{{/if}} Where the law allows, the Creator waives moral rights in the final Deliverables only to the extent needed for the edits allowed in Schedule B. The Creator keeps the right to show the Deliverables in their portfolio and on their own channels.{{else}}(a) The Creator owns all Content, including copyright. On receipt of full payment, the Creator grants the Brand a non-exclusive, non-transferable licence to use the final Deliverables on the terms in Schedule B. The Brand may let its agencies and platforms use the Content only to exercise this licence.{{/if}}

(b) The licence starts {{#if usage_start=first_post}}when the first Deliverable goes live{{/if}}{{#if usage_start=delivery}}when the final Content is delivered{{/if}}{{#if usage_start=effective_date}}on the effective date{{/if}} and lasts {{> usage_term}}.

(c) {{#if name_likeness_in_ads}}The Brand may use the Creator's name, handle, image and likeness in advertising for the products in the Campaign, only alongside the licensed Content and only during the licence term. It may not imply the Creator endorses any other product.{{else}}The Brand may identify the Creator by name and handle when reposting the Content. It may not otherwise use the Creator's name, image or likeness in advertising without the Creator's separate written consent.{{/if}}

(d) Any use outside Schedule B, including a longer term, new channels or paid use not listed, needs a written amendment and an extra fee.

(e) {{#if post_term_takedown=remove_all}}When the licence ends, the Brand will stop all use and remove the Content from every channel it controls within thirty (30) days.{{else}}When the licence ends, the Brand will stop all new uses. Organic posts the Brand published during the term may stay up, but the Brand will not promote, boost or repost them.{{/if}}

## Paid Usage and Whitelisting

{{#if has_paid_usage}}Paid amplification{{#if has_whitelisting}} and whitelisting{{/if}} are governed by the Paid Usage and Whitelisting Addendum, which forms part of this Agreement.{{else}}The Brand may not put paid media behind the Content, run it as an advertisement, or run advertisements through the Creator's accounts.{{/if}}

## Exclusivity

{{#if has_exclusivity}}Exclusivity is governed by the Exclusivity Addendum, which forms part of this Agreement.{{else}}There is no exclusivity. The Creator may work with any other brand, including competitors, but will not feature a direct competitor in the same piece of Content as a Deliverable.{{/if}}

## Disclosure and Advertising Compliance

(a) The Creator will clearly disclose the relationship with the Brand in every post, story frame, video and livestream that features the Brand or its products, using "{{disclosure_label}}"{{#if use_platform_tools}} and the platform's paid-partnership label where one is available{{/if}}. Each post needs its own disclosure. A disclosure only in a profile bio, or hidden among other hashtags, is not enough.

(b) The disclosure will be in the same language as the Content and placed so viewers see it without clicking "more". In video, the disclosure will also appear in the video itself (on screen, and spoken if the Content is spoken).

(c) {{#if claims_approver=brand}}The Brand will supply in writing every factual or performance claim about its products and is responsible for having proof of those claims. The Creator will not make other factual claims about the products.{{else}}The Creator may share honest opinions and personal experience. The Brand must approve any factual, health, environmental, price or performance claim in advance, and is responsible for having proof of claims it approves.{{/if}}

(d) The Creator's statements will reflect honest opinions and actual use of the product. The Brand will not ask the Creator to say otherwise.

(e) The Brand will keep the disclosure on any repost or ad version of the Content, and will not ask the Creator to remove or hide it.

(f) Each party will follow the advertising laws and guidance that apply to it{{#if us_party}}, including the U.S. Federal Trade Commission's Guides Concerning the Use of Endorsements and Testimonials in Advertising{{/if}}{{#if ca_party}}, including Canada's Competition Act and the Ad Standards Influencer Marketing Disclosure Guidelines{{/if}}, as updated from time to time.

(g) If a regulator, platform or either party finds a disclosure or claim problem, the parties will cooperate to fix it within two (2) business days.

## Confidentiality

(a) Each party will keep confidential the other's non-public business information it learns under this Agreement, including unreleased products, campaign plans and the fees in this Agreement, and use it only to perform this Agreement.

(b) This does not cover information that is public through no fault of the receiving party, that the receiving party already knew or developed independently, or that must be disclosed by law, to a regulator, or to professional advisers, managers or agents bound by confidentiality.

(c) This duty lasts for {{confidentiality_years}} year(s) after this Agreement ends.

(d) Nothing here stops the Creator from making the disclosures required by the Disclosure and Advertising Compliance section.

## Independent Contractor

(a) {{#if is_loan_out}}The Lender and the Creator are{{else}}The Creator is{{/if}} an independent contractor, in business on their own account. Nothing in this Agreement makes the Creator an employee, partner or agent of the Brand.

(b) The Creator controls how, when and where the work is done, within the dates in Schedule A, supplies their own equipment, and may work for others (subject to any Exclusivity Addendum).

(c) The Creator is not entitled to employee benefits from the Brand, and has no authority to bind the Brand.

## Taxes

(a) The Payee is responsible for its own income taxes and statutory contributions.

(b) {{#if sales_tax_on}}The Payee is registered for sales tax{{#if sales_tax_number}} (registration number {{sales_tax_number}}){{/if}} and will add GST/HST{{#if creator_region=QC}} and QST{{/if}} to its invoices at the applicable rate. The Brand will pay those taxes on top of the Total Fee.{{else}}If the Payee is or becomes registered for sales tax, it will add the applicable sales tax to its invoices and the Brand will pay it on top of the Total Fee.{{/if}}

(c) {{#if tax_form_type=ca_none}}No U.S. tax form is required.{{else}}Before the first payment, the Payee will give the Brand a completed {{tax_form_type}} form. The Brand will keep it secure and use it only for tax reporting.{{/if}}

(d) The Brand may withhold tax only where the law requires it, will tell the Payee before withholding, and will give the Payee the receipts or slips needed to claim a credit.

## Representations and Warranties

(a) Each party has the right to enter into this Agreement.

(b) The Creator promises that the Content will be original to the Creator (apart from materials the Brand supplies) and that the Creator has the permissions needed for any music, people, locations or third-party material shown in it. Platform-licensed music used in organic posts may not be licensed for paid use, and the Brand is responsible for clearing music for its own paid uses.

(c) The Brand promises that its products, trademarks and materials, and the claims it supplies or approves, do not infringe anyone's rights or break any law, and that its products are safe when used as directed.

## Indemnity and Limitation of Liability

(a) Each party will defend and compensate the other for third-party claims arising from its own breach of this Agreement, its own materials, or (for the Brand) its products and the claims it supplied or approved.

(b) Neither party is liable for the other's lost profits or indirect losses.

(c) Each party's total liability under this Agreement is limited to the Total Fee, except for payment of fees owed, the indemnities in (a), breach of confidentiality, and wilful misconduct.

## Cancellation, Termination and Kill Fee

(a) **Brand cancellation.** The Brand may cancel the Campaign by written notice. If it cancels before the Creator starts production of any Deliverable, the Brand will pay a kill fee of {{kill_fee_pre_pct}}% of the Total Fee. If it cancels after production starts, the Brand will pay a kill fee of {{kill_fee_post_pct}}% of the Total Fee. In either case the Brand will also pay in full for any Deliverable already published or delivered, and reimburse approved expenses already incurred. Amounts already paid count toward the kill fee.

(b) **Breach.** Either party may end this Agreement by written notice if the other materially breaches it and does not fix the breach within {{termination_notice_days}} days of written notice describing it.

(c) **Effect.** If the Brand cancels or the Agreement ends because of the Brand's breach, the Brand's licence covers only Deliverables that have been paid for in full. If the Agreement ends because of the Creator's uncured breach, the Payee will refund any fees paid for Deliverables not delivered.

## Morals Clause

{{#if morals_clause=mutual}}Either party may end this Agreement by written notice if the other publicly does or says something that brings it into serious public disrepute, or is charged with a serious offence, in a way that would reasonably harm the ending party's reputation. Fees for work already done remain payable, except where the Creator's conduct is the reason for ending.{{/if}}{{#if morals_clause=brand_only}}The Brand may end this Agreement by written notice if the Creator publicly does or says something that brings the Creator into serious public disrepute, or is charged with a serious offence, in a way that would reasonably harm the Brand's reputation. The Brand will pay for Deliverables already published.{{/if}}{{#if morals_clause=none}}There is no morals clause.{{/if}}

## Governing Law and Disputes

(a) This Agreement is governed by {{_governing_law_phrase}}.

(b) {{> dispute_clause}}

## General

(a) **Notices.** Notices must be in writing and sent by email to the addresses in this Agreement (for the Brand, {{brand_contact_email}}; for the Creator, {{creator_email}}), or to a new address a party gives by notice.

(b) **Entire agreement.** This Agreement, its Schedules, Exhibits and Addenda are the whole agreement about the Campaign and replace earlier discussions. Changes must be in writing and signed (electronic signatures are fine) by both parties.

(c) **Order of precedence.** If documents conflict: Addenda first, then this Agreement, then the Schedules, then the brief.

(d) **Assignment.** Neither party may transfer this Agreement without the other's written consent, except that the Payee may direct payment to a company it controls.

(e) **Force majeure.** Neither party is responsible for delays caused by events beyond its reasonable control. Payment obligations for work already done are not excused.

(f) **Severability.** If any part of this Agreement is unenforceable, the rest stays in effect.

(g) **Counterparts.** This Agreement may be signed in counterparts and electronically.

{{#if quebec_party}}(h) **Language.** {{#if french_first}}The French version of this Agreement was presented first. The parties have expressly chosen to be bound by the English version. Les parties ont expressément choisi d'être liées par la version anglaise.{{else}}The parties confirm that they negotiated the terms of this Agreement and have expressly chosen that it be drawn up in English. Les parties confirment avoir négocié les modalités de la présente entente et ont expressément choisi qu'elle soit rédigée en anglais.{{/if}}{{/if}}

---pagebreak---

## Schedule A: Deliverables and Fees

{{> deliverables_table}}

**Drafts:** due {{draft_due_days}} business days before each go-live date. **Revisions included:** {{revision_rounds}} round(s) per Deliverable.

{{> fee_table}}

**Payment:** {{payment_structure}}, due {{payment_terms_days}} days after invoice, by {{payment_method|lower}}.

## Schedule B: Usage Licence

| Term | Setting |
|---|---|
| Ownership | {{ownership}} |
| Channels | {{usage_channels}} |
| Paid amplification | {{paid_amplification}} |
| Whitelisting | {{#if has_whitelisting}}Yes (see Addendum){{else}}No{{/if}} |
| Duration | {{usage_duration}}, starting {{usage_start|lower}} |
| Territory | {{usage_territory}} |
| Name and likeness in ads | {{name_likeness_in_ads}} |
| Edits allowed | {{edits_permitted}} |
| Raw footage | {{raw_footage}} |
| After the term | {{post_term_takedown}} |

{{> signatures}}
