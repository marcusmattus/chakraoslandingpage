export function normalizeStoreDomain(value: string | undefined): string {
  return (value ?? '').trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
}

/** Shopify store domain, e.g. "example.myshopify.com". Empty until the store is ready to sell. */
export const storeDomain = normalizeStoreDomain(import.meta.env.VITE_SHOPIFY_STORE_DOMAIN);

/** The landing page links to the shop only when this is true. */
export const isShopConfigured = storeDomain !== '';
