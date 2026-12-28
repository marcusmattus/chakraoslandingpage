export interface ShopCategory {
  /** Shopify collection handle: must match the collection in the store (the app uses the same ones). */
  handle: string;
  title: string;
  /** What the thing is. No health claims about EMF, frequencies or healing. */
  description: string;
  color: string;
}

// Products, prices, stock and photos come from Shopify.
export const SHOP_CATEGORIES: ShopCategory[] = [
  {
    handle: 'tuning-forks',
    title: 'Tuning forks',
    description: 'Metal forks that ring at one steady note. Strike, listen, let it fade.',
    color: '#E8B23D',
  },
  {
    handle: 'emf-headphones',
    title: 'EMF headphones',
    description: 'Wired headphones that carry sound through an air tube for the last stretch to your ear.',
    color: '#9d98fb',
  },
  {
    handle: 'candles',
    title: 'Node candles',
    description: 'One scent and one reflective prompt for each of the nine nodes.',
    color: '#FF5CA8',
  },
];
