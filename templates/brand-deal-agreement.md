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

{{> clauses/paid-usage}}

{{> clauses/exclusivity}}

{{> clauses/disclosure}}

{{> clauses/confidentiality}}

{{> clauses/independent-contractor}}

{{> clauses/taxes}}

{{> clauses/warranties}}

{{> clauses/indemnity}}

## Cancellation, Termination and Kill Fee

(a) **Brand cancellation.** The Brand may cancel the Campaign by written notice. If it cancels before the Creator starts production of any Deliverable, the Brand will pay a kill fee of {{kill_fee_pre_pct}}% of the Total Fee. If it cancels after production starts, the Brand will pay a kill fee of {{kill_fee_post_pct}}% of the Total Fee. In either case the Brand will also pay in full for any Deliverable already published or delivered, and reimburse approved expenses already incurred. Amounts already paid count toward the kill fee.

(b) **Breach.** Either party may end this Agreement by written notice if the other materially breaches it and does not fix the breach within {{termination_notice_days}} days of written notice describing it.

(c) **Effect.** If the Brand cancels or the Agreement ends because of the Brand's breach, the Brand's licence covers only Deliverables that have been paid for in full. If the Agreement ends because of the Creator's uncured breach, the Payee will refund any fees paid for Deliverables not delivered.

{{> clauses/morals}}

{{> clauses/governing-law}}

{{> clauses/general}}

---pagebreak---

## Schedule A: Deliverables and Fees

{{> deliverables_table}}

**Drafts:** due {{draft_due_days}} business days before each go-live date. **Revisions included:** {{revision_rounds}} round(s) per Deliverable.

{{> fee_table}}

**Payment:** {{payment_structure}}, due {{payment_terms_days}} days after invoice, by {{payment_method|lower}}.

{{> clauses/schedule-usage}}

{{> signatures}}
