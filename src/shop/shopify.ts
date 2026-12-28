import { storeDomain } from './config';

// Tokenless Storefront API: products, collections and carts need no key.
// https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api
const API_VERSION = '2026-10';

export interface Money {
  amount: string;
  currencyCode: string;
}

export interface ShopImage {
  url: string;
  altText: string | null;
}

export interface Variant {
  id: string;
  title: string;
  availableForSale: boolean;
  price: Money;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  onlineStoreUrl: string | null;
  featuredImage: ShopImage | null;
  variants: { nodes: Variant[]; pageInfo: { hasNextPage: boolean } };
}

export interface CartLine {
  id: string;
  quantity: number;
  cost: { totalAmount: Money };
  merchandise: { title: string; product: { title: string } };
}

export interface Cart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { subtotalAmount: Money };
  lines: { nodes: CartLine[] };
}

/** `notice` is Shopify's own message, e.g. when it lowers a quantity to match stock. */
export interface CartResult {
  cart: Cart | null;
  notice: string | null;
}

interface CartPayload {
  cart: Cart | null;
  userErrors: { message: string }[];
  warnings: { message: string }[];
}

const CART_FIELDS = `
  id
  checkoutUrl
  totalQuantity
  cost { subtotalAmount { amount currencyCode } }
  lines(first: 50) {
    nodes {
      id
      quantity
      cost { totalAmount { amount currencyCode } }
      merchandise { ... on ProductVariant { title product { title } } }
    }
  }`;

const PAYLOAD_FIELDS = `
  cart { ${CART_FIELDS} }
  userErrors { message }
  warnings { message }`;

async function request<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const response = await fetch(`https://${storeDomain}/api/${API_VERSION}/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) throw new Error(`Shopify answered ${response.status}`);
  const body = (await response.json()) as { data?: T; errors?: { message: string }[] };
  if (body.errors?.length || !body.data) {
    throw new Error(body.errors?.[0]?.message ?? 'Shopify sent no data');
  }
  return body.data;
}

/** Products in a collection, or none when the collection isn't published. */
export async function fetchCollectionProducts(handle: string): Promise<Product[]> {
  // 20 x 10 keeps the query under the tokenless cost limit of 1,000.
  const data = await request<{ collection: { products: { nodes: Product[] } } | null }>(
    `query Collection($handle: String!) {
      collection(handle: $handle) {
        products(first: 20) {
          nodes {
            id
            title
            description(truncateAt: 180)
            onlineStoreUrl
            featuredImage { url(transform: { maxWidth: 800 }) altText }
            variants(first: 10) {
              nodes { id title availableForSale price { amount currencyCode } }
              pageInfo { hasNextPage }
            }
          }
        }
      }
    }`,
    { handle },
  );
  return data.collection?.products.nodes ?? [];
}

function toResult(payload: CartPayload): CartResult {
  const notice = payload.userErrors[0]?.message ?? payload.warnings[0]?.message ?? null;
  return { cart: payload.cart, notice };
}

/** Null once the cart has expired or been paid for. */
export async function fetchCart(id: string): Promise<Cart | null> {
  const data = await request<{ cart: Cart | null }>(
    `query Cart($id: ID!) { cart(id: $id) { ${CART_FIELDS} } }`,
    { id },
  );
  return data.cart;
}

export async function addToCart(cartId: string | null, merchandiseId: string): Promise<CartResult> {
  const lines = [{ merchandiseId, quantity: 1 }];
  if (cartId) {
    const data = await request<{ cartLinesAdd: CartPayload }>(
      `mutation Add($cartId: ID!, $lines: [CartLineInput!]!) {
        cartLinesAdd(cartId: $cartId, lines: $lines) { ${PAYLOAD_FIELDS} }
      }`,
      { cartId, lines },
    );
    if (data.cartLinesAdd.cart) return toResult(data.cartLinesAdd);
    // The saved cart is gone, so start a new one.
  }
  const data = await request<{ cartCreate: CartPayload }>(
    `mutation Create($input: CartInput!) { cartCreate(input: $input) { ${PAYLOAD_FIELDS} } }`,
    { input: { lines } },
  );
  return toResult(data.cartCreate);
}

/** A quantity of 0 removes the line. */
export async function setLineQuantity(cartId: string, lineId: string, quantity: number): Promise<CartResult> {
  const data = await request<{ cartLinesUpdate: CartPayload }>(
    `mutation Update($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
      cartLinesUpdate(cartId: $cartId, lines: $lines) { ${PAYLOAD_FIELDS} }
    }`,
    { cartId, lines: [{ id: lineId, quantity }] },
  );
  return toResult(data.cartLinesUpdate);
}

export function formatMoney({ amount, currencyCode }: Money): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: currencyCode }).format(Number(amount));
}

/** A product with no price yet is £0 in Shopify. It must never be sold for nothing. */
export function isPriced(variant: Variant): boolean {
  return Number(variant.price.amount) > 0;
}
