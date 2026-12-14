import type { FormData } from "./schema";
import { money } from "./logic";
import { CA_SALES_TAX } from "./jurisdictions";

/**
 * Bonus invoice maths. Works on prepared data (defaults applied, hidden fields
 * removed, derived values added). Tax is charged on fees, not on reimbursed
 * expenses; whether a given expense is taxable is a question for an accountant.
 */
export interface InvoiceLine {
  description: string;
  amount: number;
  /** Fee lines are taxable; reimbursed expenses are listed but not taxed. */
  taxable: boolean;
}

export interface InvoiceTax {
  label: string;
  amount: number;
}

export interface InvoiceCalc {
  lines: InvoiceLine[];
  subtotal: number;
  taxes: InvoiceTax[];
  total: number;
  notes: string[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function feeLines(d: FormData): InvoiceLine[] {
  const lines: InvoiceLine[] = [];
  const add = (description: string, amount: number) => {
    if (amount > 0) lines.push({ description, amount: round2(amount), taxable: true });
  };
  const oneTime = () => {
    add("Usage and licensing fee", money(d.usage_fee));
    if (d.exclusivity === true) add("Exclusivity fee", money(d.exclusivity_fee));
  };
  const deposit = money(d.deposit_pct);
  switch (d.invoice_for) {
    case "deposit":
      add(`Deposit (${deposit}% of the total fee)`, money(d._deposit_amount));
      break;
    case "balance":
      add(`Balance (${round2(100 - deposit)}% of the total fee)`, money(d._balance_amount));
      break;
    case "retainer_month":
      add(`Monthly retainer${d.invoice_period ? `: ${d.invoice_period}` : ""}`, money(d.ambassador_retainer_monthly));
      if (d.invoice_include_one_time === true) oneTime();
      break;
    case "custom":
      add(String(d.invoice_custom_description ?? "Services"), money(d.invoice_custom_amount));
      break;
    default:
      if (d.document_type === "ambassador") {
        add(`Retainer: ${money(d.ambassador_term_months)} months × ${money(d.ambassador_retainer_monthly).toFixed(2)}`, money(d._retainer_total));
      } else {
        add("Content creation (base fee)", money(d.base_fee));
      }
      oneTime();
  }
  return lines;
}

export function computeInvoice(d: FormData): InvoiceCalc {
  const lines = feeLines(d);
  const expenses = money(d.invoice_expenses);
  if (expenses > 0) lines.push({ description: "Reimbursable expenses (receipts attached)", amount: round2(expenses), taxable: false });
  const subtotal = round2(lines.reduce((n, l) => n + l.amount, 0));
  const taxableBase = round2(lines.filter((l) => l.taxable).reduce((n, l) => n + l.amount, 0));
  const taxes: InvoiceTax[] = [];
  const notes: string[] = [];

  if (d.invoice_tax_mode === "custom") {
    const rate = money(d.invoice_tax_rate);
    taxes.push({ label: `${d.invoice_tax_label ?? "Tax"} (${rate}%)`, amount: round2((taxableBase * rate) / 100) });
  } else if (d.invoice_tax_mode === "canada") {
    if (d.brand_country === "CA") {
      const t = CA_SALES_TAX[String(d.brand_region ?? "")];
      if (t) {
        taxes.push({ label: `${t.label} (${t.rate}%)`, amount: round2((taxableBase * t.rate) / 100) });
        if (t.qst) taxes.push({ label: `QST (${t.qst}%)`, amount: round2((taxableBase * t.qst) / 100) });
      }
    } else if (d.brand_country) {
      taxes.push({ label: "GST/HST (0%, zero-rated)", amount: 0 });
      notes.push("Services supplied to a business outside Canada are generally zero-rated for GST/HST. Verify with CRA.");
    }
  }
  if (expenses > 0 && taxes.some((t) => t.amount > 0)) notes.push("Sales tax is calculated on fees only, not on reimbursed expenses.");

  const total = round2(subtotal + taxes.reduce((n, t) => n + t.amount, 0));
  return { lines, subtotal, taxes, total, notes };
}
