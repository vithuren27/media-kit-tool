<!--
  Creator Collaboration Agreement (creator to creator), English, v0.2.
  DRAFTING TEMPLATE, NOT LEGAL ADVICE. Short-term, project-specific.
  Must be reviewed by a lawyer in each governing jurisdiction before sale.
-->
# Creator Collaboration Agreement

This Creator Collaboration Agreement (the "**Agreement**") is dated {{agreement_date}}{{#if effective_date}} and takes effect on {{effective_date}}{{/if}}.

**Between:**

{{#if is_loan_out}}{{loanout_company_name}}, a company incorporated in {{loanout_jurisdiction}}, which furnishes the services of {{creator_legal_name}}, known online as {{creator_handles}}, of {{creator_address}} (together, the "**Lead Creator**");{{else}}{{creator_legal_name}}, known online as {{creator_handles}}, of {{creator_address}} (the "**Lead Creator**");{{/if}}

**and**

{{collaborator_legal_name}}, known online as {{collaborator_handles}}, of {{collaborator_address}} (the "**Collaborator**").

{{#if is_minor}}The Lead Creator is under the age of majority. {{guardian_name}}, the Lead Creator's {{guardian_relationship}}, signs this Agreement to give consent.{{/if}} {{#if collaborator_minor}}The Collaborator is under the age of majority. {{collaborator_guardian_name}}, the Collaborator's parent or guardian, signs this Agreement to give consent and to supervise the Collaborator's work.{{/if}}

The parties want to make content together for the project called "{{campaign_name}}" (the "**Project**"), described as follows: {{collab_project_description}}

{{#if collab_sponsored_on}}The Project is sponsored by {{collab_sponsor_name}} (the "**Sponsor**") under a separate agreement between the Lead Creator and the Sponsor (the "**Sponsor Agreement**").{{/if}} The parties agree as follows.

## Project and Deliverables

(a) The parties will make and publish the content listed in the Schedule (the "**Deliverables**") between {{campaign_start}} and {{campaign_end}}, each posting on the accounts shown.

(b) Each party will turn up prepared for any agreed filming session, and will tell the other promptly if they cannot meet a date. The parties will agree a new date in good faith.

(c) {{#if collab_sponsored_on}}The Lead Creator will give the Collaborator, in writing, the parts of the Sponsor Agreement that apply to the Collaborator's content (such as disclosure, approvals, talking points, exclusivity and posting dates). The Collaborator will follow them. The Collaborator is not bound by any part of the Sponsor Agreement they have not received in writing.{{else}}The Project is not sponsored. Neither party will bring a sponsor into the Project without the other's written consent.{{/if}}

## Creative Control and Approvals

(a) Each party controls their own channel and decides how to caption and present the Deliverables they post, within this Agreement.

(b) Before a Deliverable featuring both parties is published, the party editing it will share the final cut with the other. The other party may approve or request changes to how they appear within {{collab_approval_days}} business day(s). If they do not respond in that time, it is treated as approved.

(c) Neither party will publish an edit that misrepresents the other, presents them in a false or embarrassing light, or uses their image out of context.

## Credit

Each party will credit the other in every Deliverable featuring them: {{collab_credit}}.

## Money

(a) {{#if collab_money_model=none}}No money changes hands under this Agreement. Each party keeps all revenue their own channels earn from the Deliverables (for example, platform ad revenue).{{/if}}{{#if collab_split}}The parties will split the Project revenue: {{collab_split_lead_pct}}% to the Lead Creator and {{_collab_split_collab_pct}}% to the Collaborator. "Project revenue" means {{#if collab_split_scope=sponsorship_only}}fees paid by the Sponsor or any other sponsor for the Project. Each party keeps the platform revenue their own channels earn.{{else}}fees paid by any sponsor for the Project, plus platform revenue earned by either party from the Deliverables that feature both parties. Each party will share platform statements for those Deliverables on request.{{/if}}{{/if}}{{#if collab_flat}}The Lead Creator will pay the Collaborator a flat fee of {{collab_fee}} for their part in the Project. The Collaborator will invoice the fee within {{invoice_submission_days}} days after their Deliverables are delivered or published. Each party keeps the platform revenue their own channels earn.{{/if}}

{{#if collab_split}}(b) The party that receives Project revenue will pay the other party's share within {{payment_terms_days}} days of receiving it, by {{payment_method|lower}}, with a copy of the relevant statement or invoice. Amounts are in {{currency}}.{{/if}}{{#if collab_flat}}(b) The Lead Creator will pay each invoice within {{payment_terms_days}} days of receiving it, by {{payment_method|lower}}. Amounts are in {{currency}}.{{/if}}

## Costs

{{#if collab_expense_split=own}}Each party pays their own costs of taking part in the Project.{{/if}}{{#if collab_expense_split=equal}}Each party pays their own costs, except that costs both parties agree in writing in advance (for example, a location or props) are shared equally. The party who pays a shared cost will send the other a receipt, and the other will pay their half within thirty (30) days.{{/if}}{{#if collab_expense_split=lead}}The Lead Creator pays the production costs of the Project (such as location, props and editing). Each party pays their own travel and personal costs.{{/if}}

## Ownership and Licences

(a) {{#if collab_ownership=each_owns}}Each party owns the footage, photos and other material they create. Each party grants the other a non-exclusive, royalty-free licence to post the final Deliverables that feature both parties on the other's own channels, and to keep them posted indefinitely.{{else}}The Lead Creator owns all material created for the Project, including the final Deliverables. The Lead Creator grants the Collaborator a non-exclusive, royalty-free licence to post the final Deliverables on the Collaborator's own channels and keep them posted indefinitely.{{/if}}

(b) Each party grants the other permission to use their name, likeness, voice and handle only in the Deliverables and to promote the Deliverables on the other's own channels.

(c) Neither party may, without the other's written consent: use the Deliverables or the other's name or likeness in paid advertising or for any sponsor other than the Sponsor (if any); re-edit the other's appearance into new content; or give anyone else the right to use them.{{#if collab_portfolio_use}} Either party may show the Deliverables in their portfolio and media kit without asking.{{/if}}

(d) {{#if collab_takedown}}Either party may ask the other, in writing and for good reason (such as safety, harassment, a reputational risk or a legal claim), to remove a Deliverable featuring them. The other party will remove it within five (5) business days, unless a Sponsor Agreement requires it to stay live, in which case the parties will ask the Sponsor together.{{else}}Once published, a Deliverable may stay live for as long as the posting party chooses.{{/if}}

{{#if shows_disclosure}}## Disclosure

(a) Each party will clearly disclose the sponsored relationship in every post featuring the Sponsor or its products, using "{{disclosure_label}}"{{#if use_platform_tools}} and the platform's paid-partnership label where one is available{{/if}}, in the same language as the post and placed where viewers see it without clicking "more". A disclosure only in a profile bio is not enough.

(b) Each party will follow the advertising laws and guidance that apply to them{{#if us_party}}, including the U.S. Federal Trade Commission's Endorsement Guides{{/if}}{{#if ca_party}}, including Canada's Competition Act and the Ad Standards Influencer Marketing Disclosure Guidelines{{/if}}.

{{else}}## Disclosure

The Project is not sponsored. Neither party will suggest it is. If either party receives anything of value related to the Deliverables (money, free products or a discount), they will tell the other and both will disclose it in each affected post.

{{/if}}## Conduct and Safety

(a) Each party will treat the other with respect, keep any shared location safe, and follow the platforms' community rules.

(b) Neither party will post anything about the other that is defamatory, harassing or private without their consent.

{{#if is_minor}}(c) A parent or guardian will be present whenever a minor party is filming.{{else}}{{#if collaborator_minor}}(c) A parent or guardian will be present whenever a minor party is filming.{{/if}}{{/if}}

## Confidentiality

(a) Each party will keep confidential the other's non-public information learned through the Project, including unreleased content, plans and (if any) Sponsor terms, and use it only for the Project.

(b) This does not cover information that is public through no fault of the receiving party, or that must be disclosed by law or to professional advisers, managers or agents bound by confidentiality.

(c) This duty lasts for {{confidentiality_years}} year(s) after this Agreement ends.

## Independent Parties

The parties are independent creators working together on one Project. This Agreement does not create a partnership, joint venture, agency or employment relationship, even where revenue is shared. Neither party may bind the other or make promises on the other's behalf.

## Taxes

Each party is responsible for their own taxes. {{#if collab_paid}}A party receiving payment will give the paying party any tax form the law requires (for example, a W-9 or W-8BEN in the United States) and may add sales tax to its invoice if registered.{{/if}}

## Warranties and Liability

(a) Each party promises that the material they contribute is their own original work or properly licensed (including music), and does not infringe anyone's rights.

(b) Each party will compensate the other for third-party claims arising from their own contribution or their own breach of this Agreement.

(c) Neither party is liable for the other's lost profits or indirect losses. {{#if collab_paid}}Apart from the payment obligations, the indemnity in (b), breach of confidentiality or wilful misconduct, each party's total liability is limited to the amounts paid or payable under this Agreement.{{/if}}

## Ending this Agreement

(a) Either party may end this Agreement by written notice if the other materially breaches it and does not fix the breach within {{termination_notice_days}} days of written notice describing it.

(b) {{#if morals_clause_on}}Either party may end this Agreement by written notice if the other publicly does or says something that brings them into serious public disrepute, in a way that would reasonably harm the ending party's reputation.{{else}}There is no morals clause.{{/if}}

(c) When this Agreement ends, Deliverables already published may stay up, subject to the removal right above, and amounts already earned remain payable.

{{> clauses/governing-law}}

{{> clauses/general}}

---pagebreak---

## Schedule: Deliverables

{{> deliverables_table}}

{{> signatures}}
