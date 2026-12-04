import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { GarmentSize, Product } from '../data/products';
import { Garment } from './Garment';
import { CursorMode } from './Cursor';

export interface BagItem {
  product: Product;
  size: GarmentSize;
  quantity: number;
}

interface BagDrawerProps {
  isOpen: boolean;
  items: BagItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, size: GarmentSize, delta: number) => void;
  onRemoveItem: (productId: string, size: GarmentSize) => void;
  onProceedCheckout: () => void;
  onCursorMode: (mode: CursorMode) => void;
}

export const BagDrawer: React.FC<BagDrawerProps> = ({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedCheckout,
  onCursorMode,
}) => {
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[70] flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-xs"
          />

          {/* Right Slide-in Panel */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Bag"
            data-cursor-surface="light"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="relative z-10 w-full max-w-md h-full bg-[#EFEDE8] text-[#141414] border-l border-[#141414]/15 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#141414]/12 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4" />
                <h2 className="font-expanded text-base font-semibold tracking-tight uppercase">
                  Your Bag
                </h2>
                <span className="font-mono-tech text-[11px] text-[#63615C]">
                  ({totalQty})
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                onMouseEnter={() => onCursorMode('pointer')}
                onMouseLeave={() => onCursorMode('default')}
                aria-label="Close bag"
                className="w-8 h-8 rounded-full border border-[#141414]/15 flex items-center justify-center hover:bg-[#141414] hover:text-[#EFEDE8] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Item List */}
            <div className="flex-1 overflow-y-auto px-6 py-4 subtle-scroll">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-12 h-12 rounded-full border border-[#141414]/15 flex items-center justify-center mb-4">
                    <ShoppingBag className="w-5 h-5 opacity-45" />
                  </div>
                  <p className="font-display text-base font-medium">Your showroom bag is empty</p>
                  <p className="mt-1.5 text-xs text-[#63615C] max-w-[240px]">
                    Explore the interactive clothing rack and select a garment to add it here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[#141414]/10">
                  {items.map((item) => (
                    <li
                      key={`${item.product.id}-${item.size}`}
                      className="py-4 flex items-center gap-4"
                    >
                      {/* Thumbnail */}
                      <div className="w-20 h-24 rounded-xl bg-[#E4E1DA] border border-[#141414]/10 p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                        <Garment
                          product={item.product}
                          side="front"
                          showHanger={false}
                          showShadow={false}
                          className="w-full h-full"
                        />
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-sm font-semibold truncate">
                            {item.product.name}
                          </h3>
                          <span className="font-mono-tech text-xs font-medium shrink-0">
                            ${item.product.price * item.quantity}
                          </span>
                        </div>

                        <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#63615C] mt-1">
                          Size {item.size} · ${item.product.price} ea
                        </p>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-full border border-[#141414]/18 bg-white/60">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.product.id, item.size, -1)}
                              aria-label="Decrease item quantity"
                              className="w-7 h-7 flex items-center justify-center hover:opacity-70"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-6 text-center font-mono-tech text-[11px] font-medium">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.product.id, item.size, 1)}
                              aria-label="Increase item quantity"
                              className="w-7 h-7 flex items-center justify-center hover:opacity-70"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.product.id, item.size)}
                            aria-label={`Remove ${item.product.name}`}
                            className="inline-flex items-center gap-1 font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#63615C] hover:text-red-700 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Sticky Subtotal & Checkout Footer (always visible when drawer is open) */}
            <div className="px-6 py-5 border-t border-[#141414]/15 bg-[#EAE7E0]">
              <div className="flex items-center justify-between text-xs text-[#63615C] font-mono-tech uppercase tracking-[0.15em] mb-1.5">
                <span>Demo Shipping</span>
                <span>Complimentary</span>
              </div>
              <div className="flex items-baseline justify-between mb-4">
                <span className="font-mono-tech text-xs uppercase tracking-[0.18em]">
                  Subtotal
                </span>
                <span className="font-mono-tech text-xl font-semibold">${subtotal}</span>
              </div>

              <button
                type="button"
                disabled={items.length === 0}
                onClick={onProceedCheckout}
                onMouseEnter={() => onCursorMode('pointer')}
                onMouseLeave={() => onCursorMode('default')}
                className="w-full py-3.5 rounded-full bg-[#141414] text-[#EFEDE8] font-mono-tech text-xs font-semibold uppercase tracking-[0.22em] hover:bg-black disabled:opacity-35 transition-all"
              >
                Proceed to Checkout
              </button>
              <p className="mt-2.5 text-center font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-[#63615C]">
                Interactive Demo · Saved locally in your browser
              </p>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
