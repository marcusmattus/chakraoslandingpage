import React, { useEffect, useRef } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { Cart, formatMoney } from './shopify';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: Cart | null;
  busy: boolean;
  notice: string | null;
  onSetQuantity: (lineId: string, quantity: number) => void;
}

const stepButton =
  'flex h-11 w-11 items-center justify-center rounded-full border border-[#2a2358] hover:border-[#9d98fb] disabled:opacity-40';

export const CartDrawer: React.FC<CartDrawerProps> = ({ open, onClose, cart, busy, notice, onSetQuantity }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const lines = cart?.lines.nodes ?? [];

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label="Your basket"
      onClose={onClose}
      onClick={(event) => {
        // The panel fills the dialog, so a click on the dialog itself is on the backdrop.
        if (event.target === ref.current) onClose();
      }}
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-md bg-[#0d0a1f] text-[#ecebff] backdrop:bg-black/60"
    >
      <div className="flex h-full flex-col p-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">Your basket</h2>
          <button type="button" onClick={onClose} aria-label="Close basket" className={stepButton}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <p role="status" className={notice ? 'mb-4 text-sm text-[#E8B23D]' : 'sr-only'}>
          {notice}
        </p>

        {lines.length === 0 ? (
          <p className="text-[#9a97b8]">Nothing here yet.</p>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-[#1d1840] overflow-y-auto">
              {lines.map((line) => {
                const name = line.merchandise.product.title;
                return (
                  <li key={line.id} className="py-4">
                    <div className="flex justify-between gap-4">
                      <div>
                        <div className="font-medium">{name}</div>
                        {line.merchandise.title !== 'Default Title' && (
                          <div className="text-sm text-[#9a97b8]">{line.merchandise.title}</div>
                        )}
                      </div>
                      <div className="font-mono text-sm">{formatMoney(line.cost.totalAmount)}</div>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onSetQuantity(line.id, line.quantity - 1)}
                        aria-label={line.quantity === 1 ? `Remove ${name}` : `One fewer ${name}`}
                        className={stepButton}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-6 text-center font-mono text-sm">{line.quantity}</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onSetQuantity(line.id, line.quantity + 1)}
                        aria-label={`One more ${name}`}
                        className={stepButton}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-[#1d1840] pt-5">
              <div className="mb-1 flex justify-between text-lg font-medium">
                <span>Subtotal</span>
                <span>{cart && formatMoney(cart.cost.subtotalAmount)}</span>
              </div>
              <p className="mb-4 text-sm text-[#9a97b8]">Delivery is worked out at checkout.</p>
              <a
                href={cart?.checkoutUrl}
                className="block rounded-full bg-[#9d98fb] py-4 text-center font-semibold text-[#05030e] hover:opacity-90"
              >
                Go to checkout
              </a>
              <p className="mt-3 text-center text-xs text-[#9a97b8]">You pay on Shopify's secure checkout.</p>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
};
