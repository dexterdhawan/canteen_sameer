import { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from './ToastProvider';
import { formatInr } from '../data/campusData';
import { getFriendlyFirestoreError } from '../lib/firebase';
import { placeOrderWithToken } from '../lib/firestoreService';
import { BLUEPRINT_LIMITS, type Order, type PageRoute } from '../types';

interface CartDrawerProps {
  onNavigate: (route: PageRoute) => void;
  onOrderPlaced: (order: Order) => void;
}

export function CartDrawer({ onNavigate, onOrderPlaced }: CartDrawerProps) {
  const { user, profile } = useAuth();
  const {
    items,
    totalCount,
    subtotalInr,
    notes,
    isDrawerOpen,
    setNotes,
    closeDrawer,
    updateQty,
    removeItem,
    clearCart,
  } = useCart();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  if (!isDrawerOpen) return null;

  const handleCheckout = async () => {
    if (items.length === 0) return;

    if (!user) {
      closeDrawer();
      showToast('Please sign in to place your order and receive a pickup token.', 'info');
      onNavigate('login');
      return;
    }

    if (!user.emailVerified) {
      closeDrawer();
      showToast('Please verify your email address first before placing an order.', 'info');
      onNavigate('signup');
      return;
    }

    if (!profile) {
      closeDrawer();
      showToast('Complete your student profile once before placing an order.', 'info');
      onNavigate('signup');
      return;
    }

    setSubmitting(true);
    try {
      const order = await placeOrderWithToken(profile, items, notes);
      clearCart();
      closeDrawer();
      onOrderPlaced(order);
      showToast(`Order placed! Your pickup token is ${order.tokenNumber}.`, 'success');
      onNavigate('orders');
    } catch (error) {
      showToast(getFriendlyFirestoreError(error), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close cart drawer"
        onClick={closeDrawer}
        className="absolute inset-0 bg-[#261C15]/40 backdrop-blur-[1px] cursor-pointer"
      />

      <aside
        aria-label="Order cart"
        className="relative z-10 w-full max-w-md h-full bg-[#FFFDF9] border-l border-[#E5DACD] flex flex-col"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E5DACD]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#261C15]">Your Tray</h2>
            <p className="text-xs text-[#6B5B4E] mt-0.5 tabular-nums">
              {totalCount} {totalCount === 1 ? 'item' : 'items'} · Pay at pickup counter
            </p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close tray"
            className="w-10 h-10 rounded-lg border border-[#E5DACD] flex items-center justify-center text-[#261C15] hover:bg-[#F2EAE0] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#F2EAE0] flex items-center justify-center mx-auto text-[#6B5B4E]">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-lg font-medium text-[#261C15]">
                  Your tray is empty
                </p>
                <p className="text-sm text-[#6B5B4E]">
                  Pick a hot meal, snack, or chai from the canteen menu to start your order.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  onNavigate('home');
                }}
                className="px-5 py-2.5 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors cursor-pointer"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-[#E5DACD]">
                {items.map(({ item, qty }) => (
                  <li key={item.id} className="py-4 first:pt-0 flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm text-[#261C15] leading-snug">{item.name}</p>
                      <p className="text-xs text-[#6B5B4E] mt-1 tabular-nums">
                        {formatInr(item.priceInr)} each · {item.isVeg ? 'Veg' : 'Non-Veg'}
                      </p>
                      <div className="flex items-center gap-3 mt-3">
                        <div className="inline-flex items-center border border-[#E5DACD] rounded-lg bg-[#FAF6F0]">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, qty - 1)}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="w-8 h-8 flex items-center justify-center text-[#261C15] hover:bg-[#F2EAE0] rounded-l-lg transition-colors cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm font-mono tabular-nums text-[#261C15]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, qty + 1)}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="w-8 h-8 flex items-center justify-center text-[#261C15] hover:bg-[#F2EAE0] rounded-r-lg transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="text-[#6B5B4E] hover:text-[#B33A3A] transition-colors p-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-medium text-[#261C15] tabular-nums shrink-0">
                      {formatInr(item.priceInr * qty)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-[#E5DACD] space-y-2">
                <label
                  htmlFor="order-notes"
                  className="block text-xs font-medium text-[#261C15]"
                >
                  Kitchen instructions (optional)
                </label>
                <textarea
                  id="order-notes"
                  rows={2}
                  maxLength={BLUEPRINT_LIMITS.orderNotesMax}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Example: Less spicy chutney, extra ginger in chai"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg text-[#261C15] placeholder:text-[#6B5B4E]/70 focus:outline-none focus:ring-2 focus:ring-[#B8502F]/30 focus:border-[#B8502F]"
                />
                <p className="text-[11px] text-[#6B5B4E] text-right tabular-nums">
                  {notes.length}/{BLUEPRINT_LIMITS.orderNotesMax}
                </p>
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E5DACD] bg-[#FAF6F0] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#6B5B4E]">
                <span>Payment Method</span>
                <span className="text-[#261C15] font-medium">Pay at Pickup Counter</span>
              </div>
              <div className="flex items-center justify-between text-base font-semibold text-[#261C15]">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums">{formatInr(subtotalInr)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleCheckout()}
              className="w-full py-3 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <span>
                {submitting
                  ? 'Generating Pickup Token...'
                  : !user
                    ? 'Sign In to Place Order'
                    : !profile
                      ? 'Complete Profile to Order'
                      : 'Place Order & Get Token'}
              </span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
