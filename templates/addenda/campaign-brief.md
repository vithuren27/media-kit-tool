<!-- Campaign Brief exhibit, v0.1. The brief directs the creative; the Agreement sets the legal terms. -->
# Exhibit 1: Campaign Brief

**Campaign:** {{campaign_name}}

**Brand:** {{brand_legal_name}}{{#if brand_trade_name}} ({{brand_trade_name}}){{/if}}

**Creator:** {{creator_legal_name}} ({{creator_handles}})

**Dates:** {{#if is_ambassador}}{{campaign_start}} to {{_term_end}} (monthly){{else}}{{campaign_start}} to {{campaign_end}}{{/if}}

**Products:** {{products_featured}}

This brief guides creative direction only. It does not change the legal terms of the Agreement. If the two conflict, the Agreement wins.

### Objective

{{brief_objective}}

### Key Messages

{{#if brief_key_messages}}{{brief_key_messages}}{{else}}None specified.{{/if}}

### Mandatories

{{#if brief_mandatories}}{{brief_mandatories}}{{else}}None specified.{{/if}}

Disclosure is always mandatory: "{{disclosure_label}}"{{#if use_platform_tools}} plus the platform's paid-partnership label{{/if}}, on every post.

### Do's and Don'ts

{{#if brief_dos_donts}}{{brief_dos_donts}}{{else}}None specified.{{/if}}

### Deliverables

{{> deliverables_table}}
