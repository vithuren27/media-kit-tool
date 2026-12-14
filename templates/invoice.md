<!-- Invoice (bonus), v0.2. Not tax advice: check sales tax and expense treatment with an accountant. -->
# Invoice

**Invoice number:** {{invoice_number}}

**Invoice date:** {{invoice_date}}

**Payment due:** {{_invoice_due_date}} (within {{payment_terms_days}} days)

### From

**{{_payee_name}}**{{#if is_loan_out}}, for the services of {{creator_legal_name}}{{/if}}

{{creator_address}}

{{creator_email}}

{{#if sales_tax_number}}GST/HST registration number: {{sales_tax_number}}{{/if}}

### Bill to

**{{brand_legal_name}}**{{#if has_agency}}, care of {{agency_name}}{{/if}}

{{brand_address}}

Attention: {{brand_contact_name}} ({{brand_contact_email}})

### Reference

{{_doc_title}} dated {{agreement_date}}, campaign "{{campaign_name}}".

{{> invoice_table}}

### Payment

Please pay by {{payment_method|lower}} by {{_invoice_due_date}}.{{#if late_interest_pct}} As agreed, late amounts bear interest at {{late_interest_pct}}% per month.{{/if}}

{{#if invoice_payment_instructions}}{{invoice_payment_instructions}}{{/if}}

{{#if invoice_notes}}### Notes

{{invoice_notes}}{{/if}}
