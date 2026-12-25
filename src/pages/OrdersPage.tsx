import { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { Receipt, ShoppingBag } from 'lucide-react';
import { OrderStatusLabel, OrderStatusStepper } from '../components/OrderStatusStepper';
import { useToast } from '../components/ToastProvider';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, formatInr } from '../data/campusData';
import {
  db,
  getFriendlyFirestoreError,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { cancelStudentOrder } from '../lib/firestoreService';
import type { Order, PageRoute } from '../types';

interface OrdersPageProps {
  recentOrder: Order | null;
  onClearRecentOrder: () => void;
  onNavigate: (route: PageRoute) => void;
}

export function OrdersPage({ recentOrder, onClearRecentOrder, onNavigate }: OrdersPageProps) {
  const { user, authReady, emailVerified } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady) return;
    if (!uid || !emailVerified) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', uid),
      limit(30),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Order, 'id'>),
          }))
          .sort((a, b) => {
            const getMs = (val: unknown) => {
              if (val && typeof val === 'object' && 'toMillis' in val) {
                return (val as { toMillis: () => number }).toMillis();
              }
              return 0;
            };
            return getMs(b.createdAt) - getMs(a.createdAt);
          });
        setOrders(list);
        setLoading(false);
      },
      (error) => {
        setLoadError(getFriendlyFirestoreError(error));
        setLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'orders');
        } catch {
          // Error already logged with structured context
        }
      },
    );

    return unsubscribe;
  }, [authReady, uid, emailVerified]);

  const activeOrders = useMemo(
    () =>
      orders.filter(
        (order) => order.status !== 'Completed' && order.status !== 'Cancelled',
      ),
    [orders],
  );

  const pastOrders = useMemo(
    () =>
      orders.filter(
        (order) => order.status === 'Completed' || order.status === 'Cancelled',
      ),
    [orders],
  );

  const liveHighlightedOrder = useMemo(() => {
    if (!recentOrder) return null;
    return orders.find((o) => o.id === recentOrder.id) ?? recentOrder;
  }, [orders, recentOrder]);

  const handleCancel = async (orderId: string, token: string) => {
    setCancellingId(orderId);
    try {
      await cancelStudentOrder(orderId);
      showToast(`Order ${token} cancelled.`, 'info');
    } catch (error) {
      showToast(getFriendlyFirestoreError(error), 'error');
    } finally {
      setCancellingId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-16">
        <div className="h-40 bg-[#FFFDF9] border border-[#E5DACD] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-20 text-center space-y-5">
        <div className="w-14 h-14 rounded-full bg-[#F2EAE0] flex items-center justify-center mx-auto text-[#B8502F]">
          <Receipt className="w-6 h-6" />
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#261C15]">
          Track your pickup tokens
        </h1>
        <p className="text-sm sm:text-base text-[#6B5B4E] leading-relaxed">
          Sign in with your Sri Sai University student account to view live kitchen preparation
          updates and your past order receipts.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-6 py-2.5 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors cursor-pointer"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-6 py-2.5 text-sm font-medium border border-[#E5DACD] bg-[#FFFDF9] text-[#261C15] rounded-lg hover:bg-[#F2EAE0] transition-colors cursor-pointer"
          >
            Browse Menu
          </button>
        </div>
      </div>
    );
  }

  if (!emailVerified) {
    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-20 text-center space-y-5">
        <div className="w-14 h-14 rounded-full bg-[#F2EAE0] flex items-center justify-center mx-auto text-[#B8502F]">
          <Receipt className="w-6 h-6" />
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#261C15]">
          Verify your email first
        </h1>
        <p className="text-sm sm:text-base text-[#6B5B4E] leading-relaxed">
          Please confirm the verification link sent to{' '}
          <span className="font-medium text-[#261C15]">{user.email}</span> to access your pickup
          tokens and order history.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('signup')}
            className="px-6 py-2.5 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors cursor-pointer"
          >
            Open Verification Step
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-12">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5DACD] pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#261C15]">
            My Orders & Tokens
          </h1>
          <p className="text-sm text-[#6B5B4E]">
            Live preparation updates from the campus kitchen counter
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="px-4 py-2 text-sm font-medium bg-[#FAF6F0] border border-[#E5DACD] text-[#261C15] rounded-lg hover:bg-[#F2EAE0] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          Order More Food
        </button>
      </header>

      {/* Highlighted Token Receipt Card */}
      {liveHighlightedOrder && (
        <section
          aria-label="Latest pickup token receipt"
          className="bg-[#FFFDF9] border border-[#B8502F]/40 rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#B8502F]">Pickup Token Confirmed</p>
              <p className="font-display text-5xl font-semibold text-[#261C15] tracking-tight font-mono tabular-nums">
                {liveHighlightedOrder.tokenNumber}
              </p>
              <p className="text-xs text-[#6B5B4E]">
                Show this token at the canteen counter and pay{' '}
                <span className="font-mono font-medium text-[#261C15]">
                  {formatInr(liveHighlightedOrder.totalAmount)}
                </span>{' '}
                on collection.
              </p>
            </div>
            <div className="flex flex-col items-start sm:items-end gap-2">
              <OrderStatusLabel status={liveHighlightedOrder.status} />
              <button
                type="button"
                onClick={onClearRecentOrder}
                className="text-xs text-[#6B5B4E] hover:text-[#261C15] underline underline-offset-4 cursor-pointer"
              >
                Dismiss receipt highlight
              </button>
            </div>
          </div>

          <OrderStatusStepper status={liveHighlightedOrder.status} />
        </section>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="h-36 bg-[#FFFDF9] border border-[#E5DACD] rounded-xl animate-pulse" />
          <div className="h-36 bg-[#FFFDF9] border border-[#E5DACD] rounded-xl animate-pulse" />
        </div>
      ) : loadError ? (
        <div className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-8 text-center space-y-2">
          <p className="font-medium text-[#B33A3A]">Unable to load orders</p>
          <p className="text-sm text-[#6B5B4E]">{loadError}</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#F2EAE0] flex items-center justify-center mx-auto text-[#6B5B4E]">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <h2 className="font-display text-2xl font-medium text-[#261C15]">No orders placed yet</h2>
          <p className="text-sm text-[#6B5B4E] max-w-sm mx-auto">
            Your pickup tokens and canteen receipts will appear here as soon as you place an order.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-5 py-2.5 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors cursor-pointer"
          >
            Explore Today&apos;s Menu
          </button>
        </div>
      ) : (
        <div className="space-y-12">
          {/* Active Orders */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#261C15]">
              Active Queue ({activeOrders.length})
            </h2>
            {activeOrders.length === 0 ? (
              <p className="text-sm text-[#6B5B4E] bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-6">
                You have no orders waiting at the counter right now.
              </p>
            ) : (
              <div className="space-y-4">
                {activeOrders.map((order) => (
                  <article
                    key={order.id}
                    className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-6 space-y-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xl font-semibold text-[#261C15] tabular-nums">
                            {order.tokenNumber}
                          </span>
                          <span aria-hidden="true" className="text-[#E5DACD]">
                            /
                          </span>
                          <OrderStatusLabel status={order.status} />
                        </div>
                        <p className="text-xs text-[#6B5B4E] mt-1 tabular-nums">
                          {formatDateTime(order.createdAt)} · {order.paymentMethod} (
                          {order.paymentStatus})
                        </p>
                      </div>
                      <span className="font-mono text-lg font-semibold text-[#261C15] tabular-nums">
                        {formatInr(order.totalAmount)}
                      </span>
                    </div>

                    <OrderStatusStepper status={order.status} />

                    <ul className="divide-y divide-[#E5DACD]/70 border-t border-[#E5DACD]/70 pt-3 text-sm">
                      {order.items.map((line, idx) => (
                        <li
                          key={`${order.id}-${line.itemId}-${idx}`}
                          className="py-1.5 flex items-center justify-between gap-3"
                        >
                          <span className="text-[#261C15]">
                            <span className="font-mono text-xs text-[#6B5B4E] mr-2 tabular-nums">
                              {line.qty}×
                            </span>
                            {line.name}
                          </span>
                          <span className="font-mono text-xs text-[#6B5B4E] tabular-nums">
                            {formatInr(line.priceInr * line.qty)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.notes && (
                      <p className="text-xs text-[#6B5B4E] bg-[#FAF6F0] px-3.5 py-2 rounded-lg">
                        Note: {order.notes}
                      </p>
                    )}

                    {order.status === 'Placed' && (
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          disabled={cancellingId === order.id}
                          onClick={() => void handleCancel(order.id, order.tokenNumber)}
                          className="px-4 py-2 text-xs font-medium text-[#B33A3A] border border-[#B33A3A]/30 rounded-lg hover:bg-[#B33A3A]/5 disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Past Orders */}
          {pastOrders.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#261C15]">
                Order History
              </h2>
              <div className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[560px]">
                  <thead className="border-b border-[#E5DACD] bg-[#FAF6F0] text-xs font-medium text-[#6B5B4E]">
                    <tr>
                      <th className="px-5 py-3">Token</th>
                      <th className="px-5 py-3">Items</th>
                      <th className="px-5 py-3">Placed</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DACD]">
                    {pastOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-[#FAF6F0]/60">
                        <td className="px-5 py-3 font-mono font-medium text-[#261C15] tabular-nums">
                          {order.tokenNumber}
                        </td>
                        <td className="px-5 py-3 text-[#6B5B4E] max-w-xs truncate">
                          {order.items.map((l) => `${l.qty}× ${l.name}`).join(', ')}
                        </td>
                        <td className="px-5 py-3 text-xs text-[#6B5B4E] tabular-nums whitespace-nowrap">
                          {formatDateTime(order.createdAt)}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <OrderStatusLabel status={order.status} />
                        </td>
                        <td className="px-5 py-3 text-right font-mono font-medium text-[#261C15] tabular-nums">
                          {formatInr(order.totalAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
