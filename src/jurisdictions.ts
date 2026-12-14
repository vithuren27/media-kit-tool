/**
 * Jurisdiction data. Every legal fact here is a drafting default, not advice.
 * Items marked `verify: true` must be confirmed against a primary source
 * (statute, regulator) before the pack is sold. See docs/document-inventory.md.
 */

export type Country = "CA" | "US";

export interface Region {
  code: string;
  name: string;
  /** Age of majority for contracting purposes. */
  ageOfMajority: number;
  /** Short governing-law phrase used in the contract. */
  lawPhrase: string;
  notes?: JurisdictionNote[];
}

export interface JurisdictionNote {
  id: string;
  text: string;
  /** Rule applies when the creator is a minor. */
  minorsOnly?: boolean;
  verify: boolean;
  source?: string;
}

const ca = (code: string, name: string, age: number, notes?: JurisdictionNote[]): Region => ({
  code,
  name,
  ageOfMajority: age,
  lawPhrase: `the laws of the Province of ${name} and the federal laws of Canada applicable therein`,
  notes,
});

const caTerritory = (code: string, name: string, age: number): Region => ({
  code,
  name,
  ageOfMajority: age,
  lawPhrase: `the laws of ${name} and the federal laws of Canada applicable therein`,
});

const freelanceActNote = (state: string, law: string, threshold: string): JurisdictionNote => ({
  id: `freelance-act-${state}`,
  text: `${law}: a written contract is required for freelance work at or above ${threshold}, with set contents (parties, itemised services, value, payment method, due date, and the date the freelancer must submit a list of services). If no due date is set, payment is due within 30 days of completion. Check that the generated agreement meets the statute.`,
  verify: true,
});

export const REGIONS: Record<Country, Region[]> = {
  CA: [
    ca("AB", "Alberta", 18),
    ca("BC", "British Columbia", 19),
    ca("MB", "Manitoba", 18),
    ca("NB", "New Brunswick", 19),
    ca("NL", "Newfoundland and Labrador", 19),
    ca("NS", "Nova Scotia", 19),
    ca("ON", "Ontario", 18, [
      {
        id: "on-minor-property",
        text: "Ontario: money payable to a minor may need to be paid to a guardian of property or into court above a set amount (Children's Law Reform Act). Have counsel confirm how a minor creator's fee is paid.",
        minorsOnly: true,
        verify: true,
      },
    ]),
    ca("PE", "Prince Edward Island", 18),
    ca("QC", "Quebec", 18, [
      {
        id: "qc-french-first",
        text: "Quebec (Charter of the French Language, as amended by Bill 96, in force June 1, 2023): a contract of adhesion must be presented in French first. The parties may then choose to be bound by an English version. Negotiated contracts may be drawn up in English only if the parties expressly choose it. French clause text must be written by counsel.",
        verify: true,
        source: "https://gowlingwlg.com/en/insights-resources/articles/2023/bill-96-s-french-first-rule-takes-effect/",
      },
      {
        id: "qc-s55-fee",
        text: "Unverified: whether a party may charge for preparing the French version (Charter s.55). Not relied on in the templates. Check before making any claim about it.",
        verify: true,
      },
    ]),
    ca("SK", "Saskatchewan", 18),
    caTerritory("NT", "the Northwest Territories", 19),
    caTerritory("NU", "Nunavut", 19),
    caTerritory("YT", "Yukon", 19),
  ],
  US: [],
};

const US_STATES: [string, string, number?][] = [
  ["AL", "Alabama", 19], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"],
  ["CA", "California"], ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"],
  ["DC", "the District of Columbia"], ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"],
  ["ID", "Idaho"], ["IL", "Illinois"], ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"],
  ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"], ["MD", "Maryland"],
  ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"], ["MS", "Mississippi", 21],
  ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska", 19], ["NV", "Nevada"],
  ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"],
  ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"],
  ["OR", "Oregon"], ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"],
  ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"],
  ["VT", "Vermont"], ["VA", "Virginia"], ["WA", "Washington"], ["WV", "West Virginia"],
  ["WI", "Wisconsin"], ["WY", "Wyoming"],
];

/** State-specific notes. Unresearched in depth: every one is flagged verify. */
const US_NOTES: Record<string, JurisdictionNote[]> = {
  CA: [
    freelanceActNote("CA", "California Freelance Worker Protection Act (SB 988, effective 2025)", "$250"),
    {
      id: "ca-abc-test",
      text: "California applies the ABC test to contractor status (Labor Code s.2775, AB 5). Some creative work has exemptions. Have counsel confirm the independent contractor clause.",
      verify: true,
    },
    {
      id: "ca-minor-content-creator",
      text: "California: Coogan Law trust set-asides and court approval of minors' contracts (Family Code ss.6750-6753). Rules for minors in vlogs/content were extended in 2024-2025. Confirm the set-aside percentage and trust requirements.",
      minorsOnly: true,
      verify: true,
    },
  ],
  IL: [
    freelanceActNote("IL", "Illinois Freelance Worker Protection Act (effective July 1, 2024)", "$500"),
    {
      id: "il-minor-vlogger",
      text: "Illinois: amendments effective July 1, 2024 require a share of earnings from content featuring a minor to be set aside in trust. Confirm the thresholds and trust mechanics.",
      minorsOnly: true,
      verify: true,
    },
  ],
  MN: [
    {
      id: "mn-minor-content",
      text: "Minnesota: a 2024 law (in force July 1, 2025) restricts minors under 14 from content creation work and requires trust set-asides for older minors. Confirm before featuring a minor.",
      minorsOnly: true,
      verify: true,
    },
  ],
  NY: [
    freelanceActNote("NY", "New York State Freelance Isn't Free Act (effective August 28, 2024; NYC has its own version)", "$800"),
    {
      id: "ny-child-performer",
      text: "New York: child performer rules (Arts and Cultural Affairs Law) can require court approval and a 15% trust set-aside. Confirm whether they cover the deliverables.",
      minorsOnly: true,
      verify: true,
    },
  ],
};

REGIONS.US = US_STATES.map(([code, name, age]) => ({
  code,
  name,
  ageOfMajority: age ?? 18,
  lawPhrase: code === "DC" ? "the laws of the District of Columbia" : `the laws of the State of ${name}`,
  notes: US_NOTES[code],
}));

export const COUNTRY_NAMES: Record<Country, string> = { CA: "Canada", US: "United States" };

export function findRegion(country: string | undefined, code: string | undefined): Region | undefined {
  if (!country || !code) return undefined;
  return REGIONS[country as Country]?.find((r) => r.code === code);
}

export function regionOptions(country: string | undefined): { value: string; label: string }[] {
  const list = REGIONS[country as Country] ?? [];
  return list.map((r) => ({ value: r.code, label: r.name.replace(/^the /, "") }));
}

/** Notes relevant to a deal, from both the creator's region and the governing-law region. */
export function applicableNotes(
  regions: (Region | undefined)[],
  creatorIsMinor: boolean,
): JurisdictionNote[] {
  const seen = new Set<string>();
  const out: JurisdictionNote[] = [];
  for (const r of regions) {
    for (const n of r?.notes ?? []) {
      if (n.minorsOnly && !creatorIsMinor) continue;
      if (seen.has(n.id)) continue;
      seen.add(n.id);
      out.push(n);
    }
  }
  return out;
}

/**
 * Canadian sales tax by province, used only by the bonus invoice. Verify every rate
 * with CRA / Revenu Québec before relying on it. Nova Scotia's HST fell from 15% to
 * 14% on April 1, 2025. The place of supply for services is generally the
 * recipient's province, so the invoice uses the brand's province, not the creator's.
 */
export interface SalesTaxRate {
  label: "GST" | "HST";
  rate: number;
  /** Quebec sales tax, charged in addition to GST when the place of supply is Quebec. */
  qst?: number;
}

export const CA_SALES_TAX: Record<string, SalesTaxRate> = {
  AB: { label: "GST", rate: 5 },
  BC: { label: "GST", rate: 5 },
  MB: { label: "GST", rate: 5 },
  NB: { label: "HST", rate: 15 },
  NL: { label: "HST", rate: 15 },
  NS: { label: "HST", rate: 14 },
  NT: { label: "GST", rate: 5 },
  NU: { label: "GST", rate: 5 },
  ON: { label: "HST", rate: 13 },
  PE: { label: "HST", rate: 15 },
  QC: { label: "GST", rate: 5, qst: 9.975 },
  SK: { label: "GST", rate: 5 },
  YT: { label: "GST", rate: 5 },
};
