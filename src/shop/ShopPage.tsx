import React, { useCallback, useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { SHOP_CATEGORIES, ShopCategory } from './catalog';
import { CartDrawer } from './CartDrawer';
import { isShopConfigured } from './config';
import { ProductCard } from './ProductCard';
import { fetchCollectionProducts, Product } from './shopify';
import { useCart } from './useCart';

interface CategorySectionProps {
  category: ShopCategory;
  busy: boolean;
  onAdd: (variantId: string) => void;
}

const CategorySection: React.FC<CategorySectionProps> = ({ category, busy, onAdd }) => {
  const [products, setProducts] = useState<Product[] | null>(isShopConfigured ? null : []);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    if (!isShopConfigured) return;
    setFailed(false);
    try {
      setProducts(await fetchCollectionProducts(category.handle));
    } catch {
      setFailed(true);
    }
  }, [category.handle]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section id={category.handle} className="scroll-mt-24 border-t border-[#1d1840] py-14">
      <h2 className="text-3xl font-semibold tracking-[-0.04em]">{category.title}</h2>
      <p className="mt-2 max-w-xl text-[#9a97b8]">{category.description}</p>
      {failed ? (
        <div className="mt-8" role="alert">
          <p>We couldn't load these just now.</p>
          <button type="button" onClick={load} className="mt-3 min-h-11 rounded-full border border-[#2a2358] px-5 text-sm">
            Try again
          </button>
        </div>
      ) : products === null ? (
        <p className="mt-8 text-[#9a97b8]">Loading…</p>
      ) : products.length === 0 ? (
        <p className="mt-8 text-[#9a97b8]">Coming soon.</p>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} color={category.color} busy={busy} onAdd={onAdd} />
          ))}
        </ul>
      )}
    </section>
  );
};

export const ShopPage: React.FC = () => {
  const { cart, busy, notice, add, setQuantity } = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const count = cart?.totalQuantity ?? 0;

  const handleAdd = async (variantId: string) => {
    await add(variantId);
    // Open on failure too, because the basket shows what went wrong.
    setCartOpen(true);
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-[#ecebff]/5 bg-[#05030e]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <a href="/" className="flex min-h-11 items-center gap-2.5 text-lg font-bold tracking-tight">
            <span className="h-5 w-5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#9d98fb_40%,#3a2a8c_100%)] shadow-[0_0_14px_#9d98fb]" />
            <span>
              chakra<b className="font-normal text-[#9a97b8]">OS</b>
            </span>
          </a>
          {isShopConfigured && (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open basket, ${count} ${count === 1 ? 'item' : 'items'}`}
              className="flex min-h-11 items-center gap-2 rounded-full border border-[#ecebff]/15 px-4 text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="font-mono">{count}</span>
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6">
        <div className="py-16 sm:py-20">
          <h1 className="text-5xl font-semibold tracking-[-0.045em] sm:text-6xl">
            The chakraOS <span className="accent-serif">shop.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[#9a97b8]">
            {isShopConfigured
              ? 'Tuning forks, headphones and candles to go with your chakraOS practice.'
              : 'Tuning forks, headphones and candles to go with your chakraOS practice. The shop opens soon.'}
          </p>
        </div>
        {SHOP_CATEGORIES.map((category) => (
          <CategorySection key={category.handle} category={category} busy={busy} onAdd={handleAdd} />
        ))}
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 border-t border-[#1d1840] px-6 py-8 text-sm text-[#9a97b8]">
        <a href="/" className="hover:text-[#ecebff]">Home</a>
        <a href="/terms/" className="hover:text-[#ecebff]">Terms of use</a>
        <a href="/privacy/" className="hover:text-[#ecebff]">Privacy policy</a>
      </footer>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        busy={busy}
        notice={notice}
        onSetQuantity={setQuantity}
      />
    </div>
  );
};
