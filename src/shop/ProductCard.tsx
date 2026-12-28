import React, { useState } from 'react';
import { formatMoney, isPriced, Product } from './shopify';

interface ProductCardProps {
  product: Product;
  color: string;
  busy: boolean;
  onAdd: (variantId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, color, busy, onAdd }) => {
  const variants = product.variants.nodes;
  const [variantId, setVariantId] = useState((variants.find((v) => v.availableForSale) ?? variants[0])?.id);
  const variant = variants.find((v) => v.id === variantId);
  if (!variant) return null;

  const priced = isPriced(variant);
  const canBuy = priced && variant.availableForSale;

  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-[#1d1840] bg-[#0d0a1f]">
      <div className="flex aspect-square items-center justify-center bg-[#09071a]">
        {product.featuredImage ? (
          <img
            src={product.featuredImage.url}
            alt={product.featuredImage.altText ?? product.title}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            aria-hidden
            className="h-1/3 w-1/3 rounded-full opacity-80"
            style={{
              background: `radial-gradient(circle at 35% 30%, #fff 0%, ${color} 45%, #05030e 110%)`,
              boxShadow: `0 0 60px ${color}55`,
            }}
          />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold tracking-[-0.02em]">{product.title}</h3>
        <p className="mt-2 text-sm text-[#9a97b8]">{product.description}</p>
        {variants.length > 1 && (
          <select
            aria-label={`Option for ${product.title}`}
            value={variantId}
            onChange={(event) => setVariantId(event.target.value)}
            className="mt-4 h-11 w-full rounded-xl border border-[#2a2358] bg-[#09071a] px-3 text-base"
          >
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.title}
                {v.availableForSale ? '' : ' (sold out)'}
              </option>
            ))}
          </select>
        )}
        {product.variants.pageInfo.hasNextPage && product.onlineStoreUrl && (
          <a href={product.onlineStoreUrl} className="mt-3 text-sm text-[#9d98fb] underline">
            See every option
          </a>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className={priced ? 'font-mono' : 'text-sm text-[#9a97b8]'}>
            {priced ? formatMoney(variant.price) : 'Price coming soon'}
          </span>
          {priced && (
            <button
              type="button"
              disabled={!canBuy || busy}
              onClick={() => onAdd(variant.id)}
              aria-label={canBuy ? `Add ${product.title} to basket` : `${product.title} is sold out`}
              className="min-h-11 rounded-full bg-[#9d98fb] px-5 text-sm font-semibold text-[#05030e] hover:opacity-90 disabled:bg-[#2a2358] disabled:text-[#9a97b8]"
            >
              {canBuy ? 'Add to basket' : 'Sold out'}
            </button>
          )}
        </div>
      </div>
    </li>
  );
};
