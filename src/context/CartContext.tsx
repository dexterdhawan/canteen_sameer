import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { BLUEPRINT_LIMITS, type CartItem, type MenuItem } from '../types';

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotalInr: number;
  notes: string;
  isDrawerOpen: boolean;
  setNotes: (notes: string) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: MenuItem) => void;
  updateQty: (itemId: string, qty: number) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [notes, setNotesState] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const setNotes = useCallback((value: string) => {
    setNotesState(value.slice(0, BLUEPRINT_LIMITS.orderNotesMax));
  }, []);

  const addItem = useCallback((item: MenuItem) => {
    if (!item.isAvailable) return;
    setItems((prev) => {
      const existingIndex = prev.findIndex((entry) => entry.item.id === item.id);
      if (existingIndex >= 0) {
        const next = [...prev];
        const currentQty = next[existingIndex].qty;
        next[existingIndex] = {
          ...next[existingIndex],
          qty: Math.min(25, currentQty + 1),
        };
        return next;
      }
      if (prev.length >= BLUEPRINT_LIMITS.orderMaxItems) {
        return prev;
      }
      return [...prev, { item, qty: 1 }];
    });
  }, []);

  const updateQty = useCallback((itemId: string, qty: number) => {
    setItems((prev) => {
      if (qty <= 0) {
        return prev.filter((entry) => entry.item.id !== itemId);
      }
      return prev.map((entry) =>
        entry.item.id === itemId ? { ...entry, qty: Math.min(25, Math.round(qty)) } : entry,
      );
    });
  }, []);

  const removeItem = useCallback((itemId: string) => {
    setItems((prev) => prev.filter((entry) => entry.item.id !== itemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setNotesState('');
  }, []);

  const totalCount = useMemo(
    () => items.reduce((sum, entry) => sum + entry.qty, 0),
    [items],
  );

  const subtotalInr = useMemo(
    () => items.reduce((sum, entry) => sum + entry.item.priceInr * entry.qty, 0),
    [items],
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotalInr,
        notes,
        isDrawerOpen,
        setNotes,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        addItem,
        updateQty,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
