/**
 * What each product grants. Prices, labels and checkout links live in
 * site.config.json; credit counts live here so the server and the app agree.
 */
export const PRODUCTS = {
  single: { credits: 1 },
  five_pack: { credits: 5 },
} as const;

export type ProductId = keyof typeof PRODUCTS;
