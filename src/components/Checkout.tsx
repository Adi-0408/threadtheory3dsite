import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { BagItem } from './BagDrawer';
import { CursorMode } from './Cursor';

interface CheckoutProps {
  isOpen: boolean;
  items: BagItem[];
  onClose: () => void;
  onOrderComplete: () => void;
  onCursorMode: (mode: CursorMode) => void;
}

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

const INITIAL_FORM: FormState = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  postalCode: '',
  country: 'France',
};

export const Checkout: React.FC<CheckoutProps> = ({
  isOpen,
  items,
  onClose,
  onOrderComplete,
  onCursorMode,
}) => {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [orderRef, setOrderRef] = useState<string | null>(null);
  const [confirmedItems, setConfirmedItems] = useState<BagItem[]>([]);

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Full name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = 'Enter a valid email address.';
    if (form.address.trim().length < 4) next.address = 'Street address is required.';
    if (form.city.trim().length < 2) next.city = 'City is required.';
    if (form.postalCode.trim().length < 3) next.postalCode = 'Postal code is required.';
    if (form.country.trim().length < 2) next.country = 'Country is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const refCode = `TT-DEMO-${Math.floor(100000 + Math.random() * 900000)}`;
    setConfirmedItems(items);
    setOrderRef(refCode);
    onOrderComplete();
  };

  const handleClose = () => {
    setOrderRef(null);
    setErrors({});
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Demo Checkout"
            data-cursor-surface="light"
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl max-h-[90svh] overflow-y-auto rounded-2xl bg-[#EFEDE8] text-[#141414] border border-[#141414]/15 shadow-2xl subtle-scroll"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#141414]/12 flex items-center justify-between sticky top-0 bg-[#EFEDE8] z-10">
              <div>
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#63615C]">
                  THREAD THEORY® SHOWROOM
                </p>
                <h2 className="font-expanded text-xl font-semibold mt-0.5">
                  {orderRef ? 'Demo Order Simulated' : 'Showroom Checkout'}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                onMouseEnter={() => onCursorMode('pointer')}
                onMouseLeave={() => onCursorMode('default')}
                aria-label="Close checkout"
                className="w-8 h-8 rounded-full border border-[#141414]/15 flex items-center justify-center hover:bg-[#141414] hover:text-[#EFEDE8] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6">
              {/* Explicit Demo Notice Banner */}
              <div className="mb-6 p-3.5 rounded-xl bg-[#141414]/[0.06] border border-[#141414]/15 flex items-start gap-3">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#141414]" />
                <p className="text-xs leading-relaxed text-[#141414]/85">
                  <strong className="font-mono-tech uppercase tracking-[0.12em] text-[10.5px]">
                    Interactive Demo Only:
                  </strong>{' '}
                  No real payment is processed, no inventory or stock is reserved, and nothing will ship.
                </p>
              </div>

              {orderRef ? (
                <div className="py-6 text-center">
                  <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-700 mb-3" />
                  <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#63615C]">
                    Reference #{orderRef}
                  </p>
                  <h3 className="font-expanded text-2xl font-semibold mt-1">
                    Thank you, {form.fullName}
                  </h3>
                  <p className="mt-2 text-xs text-[#63615C] max-w-md mx-auto">
                    Your simulated showroom reservation ({confirmedItems.reduce((s, i) => s + i.quantity, 0)}{' '}
                    garment{confirmedItems.reduce((s, i) => s + i.quantity, 0) === 1 ? '' : 's'}) has been recorded locally for preview.
                  </p>

                  <div className="mt-6 max-w-md mx-auto rounded-xl border border-[#141414]/12 bg-white/50 p-4 text-left space-y-2">
                    {confirmedItems.map((it) => (
                      <div
                        key={`${it.product.id}-${it.size}`}
                        className="flex justify-between text-xs"
                      >
                        <span>
                          {it.product.name} ({it.size}) × {it.quantity}
                        </span>
                        <span className="font-mono-tech font-medium">
                          ${it.product.price * it.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-6 px-7 py-3 rounded-full bg-[#141414] text-[#EFEDE8] font-mono-tech text-xs uppercase tracking-[0.2em]"
                  >
                    Return to Showroom
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#63615C] mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        placeholder="Clara Vance"
                        className={`w-full px-3.5 py-2.5 rounded-lg bg-white/75 border text-sm focus:outline-none focus:border-[#141414] ${
                          errors.fullName ? 'border-red-600' : 'border-[#141414]/18'
                        }`}
                      />
                      {errors.fullName && (
                        <p className="mt-1 text-[11px] text-red-700">{errors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#63615C] mb-1.5">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="clara@atelier.studio"
                        className={`w-full px-3.5 py-2.5 rounded-lg bg-white/75 border text-sm focus:outline-none focus:border-[#141414] ${
                          errors.email ? 'border-red-600' : 'border-[#141414]/18'
                        }`}
                      />
                      {errors.email && (
                        <p className="mt-1 text-[11px] text-red-700">{errors.email}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#63615C] mb-1.5">
                        Street Address *
                      </label>
                      <input
                        type="text"
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        placeholder="14 Rue de Turenne"
                        className={`w-full px-3.5 py-2.5 rounded-lg bg-white/75 border text-sm focus:outline-none focus:border-[#141414] ${
                          errors.address ? 'border-red-600' : 'border-[#141414]/18'
                        }`}
                      />
                      {errors.address && (
                        <p className="mt-1 text-[11px] text-red-700">{errors.address}</p>
                      )}
                    </div>

                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#63615C] mb-1.5">
                        Phone (Optional)
                      </label>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+33 1 42 78 00 00"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-white/75 border border-[#141414]/18 text-sm focus:outline-none focus:border-[#141414]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#63615C] mb-1.5">
                        City *
                      </label>
                      <input
                        type="text"
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        placeholder="Paris"
                        className={`w-full px-3.5 py-2.5 rounded-lg bg-white/75 border text-sm focus:outline-none focus:border-[#141414] ${
                          errors.city ? 'border-red-600' : 'border-[#141414]/18'
                        }`}
                      />
                      {errors.city && (
                        <p className="mt-1 text-[11px] text-red-700">{errors.city}</p>
                      )}
                    </div>

                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#63615C] mb-1.5">
                        Postal Code *
                      </label>
                      <input
                        type="text"
                        value={form.postalCode}
                        onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                        placeholder="75004"
                        className={`w-full px-3.5 py-2.5 rounded-lg bg-white/75 border text-sm focus:outline-none focus:border-[#141414] ${
                          errors.postalCode ? 'border-red-600' : 'border-[#141414]/18'
                        }`}
                      />
                      {errors.postalCode && (
                        <p className="mt-1 text-[11px] text-red-700">{errors.postalCode}</p>
                      )}
                    </div>

                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#63615C] mb-1.5">
                        Country *
                      </label>
                      <input
                        type="text"
                        value={form.country}
                        onChange={(e) => setForm({ ...form, country: e.target.value })}
                        className={`w-full px-3.5 py-2.5 rounded-lg bg-white/75 border text-sm focus:outline-none focus:border-[#141414] ${
                          errors.country ? 'border-red-600' : 'border-[#141414]/18'
                        }`}
                      />
                      {errors.country && (
                        <p className="mt-1 text-[11px] text-red-700">{errors.country}</p>
                      )}
                    </div>
                  </div>

                  {/* Summary Strip */}
                  <div className="mt-5 pt-4 border-t border-[#141414]/12 flex items-center justify-between">
                    <div>
                      <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#63615C]">
                        Demo Order Total ({items.reduce((s, i) => s + i.quantity, 0)} items)
                      </p>
                      <p className="font-mono-tech text-xl font-semibold mt-0.5">${subtotal}</p>
                    </div>

                    <button
                      type="submit"
                      onMouseEnter={() => onCursorMode('pointer')}
                      onMouseLeave={() => onCursorMode('default')}
                      className="px-7 py-3.5 rounded-full bg-[#141414] text-[#EFEDE8] font-mono-tech text-xs font-semibold uppercase tracking-[0.2em] hover:bg-black transition-colors"
                    >
                      Complete Demo Order
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
