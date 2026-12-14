<!--
  Ambassador Agreement (long-term), English, v0.2.
  DRAFTING TEMPLATE, NOT LEGAL ADVICE. Must be reviewed by a lawyer in each
  governing jurisdiction before sale. Shares its common clauses with the brand
  deal agreement (templates/clauses/*.md).
-->
# Ambassador Agreement

This Ambassador Agreement (the "**Agreement**") is dated {{agreement_date}}{{#if effective_date}} and takes effect on {{effective_date}}{{/if}}.

**Between:**

{{brand_legal_name}}{{#if brand_trade_name}}, operating as {{brand_trade_name}}{{/if}}, of {{brand_address}} (the "**Brand**"){{#if has_agency}}, represented by {{agency_name}} (the "**Agency**"), which signs as the Brand's agent{{/if}};

**and**

{{#if is_loan_out}}{{loanout_company_name}}, a company incorporated in {{loanout_jurisdiction}} (the "**Lender**"), which furnishes the services of {{creator_legal_name}} (the "**Creator**"), known online as {{creator_handles}}, of {{creator_address}}.{{else}}{{creator_legal_name}}, known online as {{creator_handles}}, of {{creator_address}} (the "**Creator**").{{/if}}

{{#if is_minor}}The Creator is under the age of majority. {{guardian_name}}, the Creator's {{guardian_relationship}}, signs this Agreement to give consent and to make the promises in the Parent or Guardian Consent Addendum.{{/if}}

The Brand wants the Creator to act as an ambassador for {{products_featured}} over a longer period, under the programme called "{{campaign_name}}" (the "**Programme**"). The parties agree as follows.

## Definitions

"**Content**" means the photos, videos, audio, captions and other material the Creator makes under this Agreement, including drafts{{#if raw_footage}} and raw footage{{/if}}.

"**Deliverables**" means the Content listed in Schedule A for each month of the Term.

"**Term**" means the period in the Term and Renewal section.

"**Monthly Retainer**" means {{ambassador_retainer_monthly}} per month.

"**Total Fee**" means {{_total_fee}}: the Monthly Retainer for the full initial Term plus the one-time fees in Schedule A.

"**Payee**" means {{#if is_loan_out}}the Lender{{else}}the Creator{{/if}}.

"**Business day**" means a day other than a Saturday, Sunday or public holiday where the party giving notice is located.

## Appointment

(a) The Brand appoints the Creator as an ambassador for the products in the Programme, and the Creator accepts.

(b) The appointment is not exclusive to the Creator: the Brand may work with other ambassadors. Any exclusivity the Creator gives is set out only in the Exclusivity section.

(c) The Creator is an ambassador, not an employee or spokesperson with authority to speak for the Brand. The Creator will refer press, customer and legal questions to the Brand.

## Term and Renewal

(a) The Term starts on {{campaign_start}} and lasts {{ambassador_term_months}} month(s), ending on {{_term_end}}, unless it ends earlier under this Agreement.

(b) {{#if ambassador_renewal=mutual}}The Term renews only if both parties agree in writing. Either party may propose renewal terms before the Term ends; neither is obliged to accept.{{/if}}{{#if ambassador_renewal=auto}}The Term renews automatically for further periods of the same length on the same terms, unless either party gives written notice at least {{ambassador_renewal_notice_days}} days before the Term ends that it does not want to renew. The Monthly Retainer for any renewal may be changed only by written agreement.{{/if}}{{#if ambassador_renewal=option}}The Brand may extend the Term once, for a further period of the same length on the same terms, by giving written notice at least {{ambassador_renewal_notice_days}} days before the Term ends. Any other renewal needs both parties' written agreement.{{/if}}

## Monthly Deliverables

(a) Each month of the Term, the Creator will make and publish the Deliverables in Schedule A, on dates agreed in a content calendar.

(b) The parties will agree each month's content calendar at least ten (10) business days before the month starts. If they cannot agree, the Creator will spread the month's Deliverables evenly across it.

(c) Each published Deliverable will stay live on the Creator's account for at least the period in Schedule A.

(d) {{#if ambassador_rollover}}If the Brand's late approval, late product delivery or other delay stops the Creator from publishing a Deliverable in a month, that Deliverable rolls into the next month once, and the month is still paid in full. Deliverables the Creator misses for other reasons do not roll over unless the Brand agrees.{{else}}Deliverables not published in a month do not roll over unless the parties agree in writing.{{/if}}

(e) The Creator decides how to make the Content, including style, voice, location and equipment, within the brief and this Agreement.

## Creative Direction and Approvals

(a) {{#if has_brief}}The brief attached as Exhibit 1 guides the creative direction. The Brand may update it once per month by written notice. If the brief conflicts with this Agreement, this Agreement wins.{{else}}The Brand will give the Creator creative guidance in writing before each month's calendar is agreed. If guidance conflicts with this Agreement, this Agreement wins.{{/if}}

(b) The Creator will send a draft of each Deliverable to {{brand_contact_name}} ({{brand_contact_email}}) at least {{draft_due_days}} business days before its go-live date.

(c) The Brand will approve the draft or give specific written feedback within {{revision_feedback_days}} business days. {{#if deemed_approval}}If the Brand does not respond in that time, the draft is treated as approved.{{else}}The Creator will not publish a Deliverable until the Brand approves it in writing. If the Brand's delay pushes a go-live date, the Creator is not in breach.{{/if}}

(d) The Monthly Retainer includes {{revision_rounds}} round(s) of revisions per Deliverable. {{#if extra_revision_fee}}Each extra round costs {{extra_revision_fee}}.{{else}}Extra rounds and new work need written agreement first.{{/if}}

(e) The Brand will not unreasonably withhold approval, and will not ask the Creator to say anything the Creator believes is untrue or to remove a required disclosure.

## Retainer and Payment

(a) The Brand will pay the Payee the Monthly Retainer for each month of the Term. {{#if ambassador_payment_timing=in_advance}}The Payee will invoice each month's retainer on the first day of that month.{{else}}The Payee will invoice each month's retainer at the end of that month.{{/if}} A partial month is paid pro rata by days.

(b) One-time fees in Schedule A (usage and exclusivity) are invoiced with the first Monthly Retainer.

(c) The Brand will pay each invoice within {{payment_terms_days}} days of receiving it, by {{payment_method|lower}}. The Payee will send each invoice within {{invoice_submission_days}} days after the period it covers, listing the Deliverables published.

(d) Late amounts bear interest at {{late_interest_pct}}% per month (or the highest rate the law allows, if lower) from the due date until paid. The Creator may pause unpublished work while an invoice is more than fifteen (15) days overdue, after giving written notice.

(e) Fees are stated in {{currency}} and exclude sales taxes, which are covered in the Taxes section.

## Performance Targets and Bonus

(a) {{#if ambassador_kpis}}The parties share these performance targets: {{ambassador_kpis}}{{else}}The parties have not set performance targets.{{/if}}

(b) Targets are goals, not guarantees. The Creator does not control how audiences or platforms respond, so missing a target is not a breach of this Agreement. The Brand's only remedy for missed targets is not to renew.

(c) {{#if ambassador_bonus}}The Brand will pay this performance bonus when it is earned: {{ambassador_bonus}} The Brand will tell the Creator within fifteen (15) days after each period whether a bonus was earned, with the supporting data.{{else}}No performance bonus applies.{{/if}}

(d) {{#if has_commission}}The Brand will pay the Payee a commission of {{ambassador_commission_pct}}% of the net sales (after refunds and returns, before tax and shipping) tracked through {{ambassador_tracking}}. Each month, the Brand will give the Creator a statement of tracked sales and pay the commission with the next Monthly Retainer. The Creator may ask for reasonable supporting data, and the Brand will keep tracking working for the whole Term.{{else}}No sales commission applies.{{/if}}

(e) {{#if ambassador_reporting=monthly}}Within ten (10) business days after each month, the Creator will share screenshots or exports of the platform insights for that month's Deliverables (reach, impressions, views and engagement).{{/if}}{{#if ambassador_reporting=end}}Within fifteen (15) business days after the Term ends, the Creator will share screenshots or exports of the platform insights for the Deliverables.{{/if}}{{#if ambassador_reporting=none}}The Creator has no reporting obligation.{{/if}}

{{#if has_appearances}}## Appearances

(a) The Monthly Retainer includes {{ambassador_appearance_days}} appearance or event day(s) over the Term. Each extra day costs {{ambassador_appearance_day_rate}}.

(b) The Brand will request an appearance at least {{ambassador_appearance_notice_days}} days in advance. The Creator will accept reasonable requests that fit their schedule. An appearance day is up to eight (8) hours, including hair, makeup and breaks.

(c) The Brand will pay or reimburse reasonable travel, accommodation and meals for appearances away from the Creator's home city, booked in advance.

(d) Content captured at an appearance is covered by the usage licence in this Agreement only if it is a Deliverable.

{{/if}}## Product and Expenses

{{#if product_provided}}(a) The Brand will send the Creator {{product_description}} (approximate retail value {{product_retail_value}}) at its own cost, in time for production. {{#if product_return_required}}The Creator will return the product at the Brand's cost after the Term.{{else}}The Creator may keep the product. It is not a substitute for the Monthly Retainer.{{/if}}{{else}}(a) The Brand will supply any product the Content needs, at its own cost, in time for production.{{/if}}

(b) {{#if expenses_reimbursed}}The Brand will reimburse reasonable expenses it approves in writing in advance{{#if expense_cap}}, up to {{expense_cap}} in total{{/if}}. The Payee will include receipts with the invoice.{{else}}Each party pays its own costs unless the Brand agrees in writing to reimburse an expense.{{/if}}

## Ownership and Usage Licence

{{#if ownership=brand_assignment}}(a) On receipt of full payment for each month, the Creator assigns to the Brand all copyright in that month's final Deliverables. {{#if !raw_footage}}The Creator keeps all rights in drafts, outtakes and raw footage.{{/if}} Where the law allows, the Creator waives moral rights in the final Deliverables only to the extent needed for the edits allowed in Schedule B. The Creator keeps the right to show the Deliverables in their portfolio and on their own channels.{{else}}(a) The Creator owns all Content, including copyright. On receipt of payment for each month, the Creator grants the Brand a non-exclusive, non-transferable licence to use that month's final Deliverables on the terms in Schedule B. The Brand may let its agencies and platforms use the Content only to exercise this licence.{{/if}}

(b) The licence for each Deliverable starts when it goes live and lasts {{> usage_term}} from that date, even if that runs past the end of the Term.

(c) {{#if name_likeness_in_ads}}During the Term and any licence period, the Brand may use the Creator's name, handle, image and likeness in advertising for the products in the Programme, only alongside the licensed Content. It may not imply the Creator endorses any other product.{{else}}The Brand may identify the Creator by name and handle as its ambassador and when reposting the Content during the Term. It may not otherwise use the Creator's name, image or likeness in advertising without the Creator's separate written consent.{{/if}}

(d) After the Term, the Brand will stop describing the Creator as a current ambassador.

(e) {{#if post_term_takedown=remove_all}}When a Deliverable's licence ends, the Brand will stop all use of it and remove it from every channel it controls within thirty (30) days.{{else}}When a Deliverable's licence ends, the Brand will stop all new uses. Organic posts published during the licence may stay up, but the Brand will not promote, boost or repost them.{{/if}}

{{> clauses/paid-usage}}

{{> clauses/exclusivity}}

{{> clauses/disclosure}}

{{> clauses/confidentiality}}

{{> clauses/independent-contractor}}

{{> clauses/taxes}}

{{> clauses/warranties}}

{{> clauses/indemnity}}

## Termination

(a) {{#if ambassador_convenience_termination=mutual}}Either party may end this Agreement without cause by giving at least {{ambassador_convenience_notice_days}} days' written notice.{{/if}}{{#if ambassador_convenience_termination=brand_only}}The Brand may end this Agreement without cause by giving at least {{ambassador_convenience_notice_days}} days' written notice.{{/if}}{{#if ambassador_convenience_termination=none}}Neither party may end this Agreement early without cause.{{/if}}{{#if ambassador_convenience}} The Monthly Retainer is payable through the end of the notice period, and the Creator will keep publishing the Deliverables for that period unless the Brand asks them to stop.{{/if}}

(b) Either party may end this Agreement by written notice if the other materially breaches it and does not fix the breach within {{termination_notice_days}} days of written notice describing it.

(c) When this Agreement ends: the Brand will pay everything earned up to the end date, including any bonus or commission already earned and approved expenses; the licence continues for Deliverables that have been paid for, for their full licence period; and the Brand has no rights in Content that was not delivered or not paid for.

(d) If this Agreement ends because of the Creator's uncured breach, the Payee will refund any retainer paid in advance for the period after the end date.

{{> clauses/morals}}

{{> clauses/governing-law}}

{{> clauses/general}}

---pagebreak---

## Schedule A: Monthly Deliverables and Fees

{{> deliverables_table}}

**Drafts:** due {{draft_due_days}} business days before each go-live date. **Revisions included:** {{revision_rounds}} round(s) per Deliverable.

{{> fee_table}}

**Payment:** the Monthly Retainer is invoiced {{#if ambassador_payment_timing=in_advance}}on the first day of each month{{else}}at the end of each month{{/if}} and due {{payment_terms_days}} days after invoice, by {{payment_method|lower}}.

{{> clauses/schedule-usage}}

{{> signatures}}
