import { useCallback, useEffect, useState } from 'react';
import { addToCart, Cart, CartResult, fetchCart, setLineQuantity } from './shopify';
import { isShopConfigured, storeDomain } from './config';

const STORAGE_KEY = `chakraos-cart:${storeDomain}`;

// Storage can be blocked (private mode). The cart then lasts for this visit only.
function readCartId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeCartId(id: string | null) {
  try {
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // See above.
  }
}

export function useCart() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isShopConfigured) return;
    const restore = async () => {
      const id = readCartId();
      if (!id) return;
      try {
        const saved = await fetchCart(id);
        if (!saved) writeCartId(null);
        setCart(saved);
      } catch {
        // Keep the id: a later visit or the next add can still use it.
      }
    };
    void restore();
    // Coming back from checkout can restore the page as it was, with a cart that is now paid for.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void restore();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  const run = useCallback(async (change: () => Promise<CartResult>): Promise<boolean> => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await change();
      if (result.cart) {
        setCart(result.cart);
        writeCartId(result.cart.id);
      }
      setNotice(result.notice);
      return result.cart !== null;
    } catch {
      setNotice("That didn't reach the shop. Check your connection and try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const add = useCallback(
    (variantId: string) => run(() => addToCart(cart?.id ?? readCartId(), variantId)),
    [cart, run],
  );

  const setQuantity = useCallback(
    async (lineId: string, quantity: number) => {
      if (cart) await run(() => setLineQuantity(cart.id, lineId, quantity));
    },
    [cart, run],
  );

  return { cart, busy, notice, add, setQuantity };
}
