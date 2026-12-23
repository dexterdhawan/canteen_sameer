import React, { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  CheckCircle2,
  ClipboardList,
  Inbox,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  PlusCircle,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { OrderStatusLabel } from '../components/OrderStatusStepper';
import { useToast } from '../components/ToastProvider';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, formatInr, resolveDishImage } from '../data/campusData';
import {
  db,
  getFriendlyFirestoreError,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  adminUpdateOrder,
  createMenuItem,
  deleteInquiry,
  deleteMenuItem,
  syncSampleMenu,
  toggleMenuAvailability,
  updateInquiryStatus,
  updateMenuItem,
  type MenuItemInput,
} from '../lib/firestoreService';
import type {
  Inquiry,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  PageRoute,
  PaymentStatus,
} from '../types';

type AdminTab = 'orders' | 'menu' | 'inquiries';

interface AdminDashboardProps {
  menuItems: MenuItem[];
  onReloadMenu: () => Promise<void>;
  onNavigate: (route: PageRoute) => void;
}

const EMPTY_MENU_FORM: MenuItemInput = {
  name: '',
  category: 'Snacks',
  description: '',
  priceInr: 50,
  isVeg: true,
  prepMinutes: 10,
  isAvailable: true,
  isFeatured: false,
  imageUrl: '',
};

const ORDER_STATUS_FILTERS: Array<'All' | OrderStatus> = [
  'All',
  'Placed',
  'Preparing',
  'Ready for Pickup',
  'Completed',
  'Cancelled',
];

const NEXT_STATUS_ACTION: Partial<Record<OrderStatus, { label: string; next: OrderStatus }>> = {
  Placed: { label: 'Start Preparing', next: 'Preparing' },
  Preparing: { label: 'Mark Ready', next: 'Ready for Pickup' },
  'Ready for Pickup': { label: 'Complete', next: 'Completed' },
};

export function AdminDashboard({
  menuItems,
  onReloadMenu,
  onNavigate,
}: AdminDashboardProps) {
  const { user, isAdmin, authReady } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(true);

  const [orderFilter, setOrderFilter] = useState<'All' | OrderStatus>('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Menu modal state
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [menuForm, setMenuForm] = useState<MenuItemInput>(EMPTY_MENU_FORM);
  const [savingMenu, setSavingMenu] = useState(false);
  const [menuFormError, setMenuFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !isAdmin) return;
    setLoadingOrders(true);
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(40));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setOrders(
          snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) })),
        );
        setLoadingOrders(false);
      },
      (error) => {
        showToast(getFriendlyFirestoreError(error), 'error');
        setLoadingOrders(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'orders');
        } catch {
          // logged
        }
      },
    );
    return unsubscribe;
  }, [authReady, isAdmin, showToast]);

  useEffect(() => {
    if (!authReady || !isAdmin) return;
    setLoadingInquiries(true);
    const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(40));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setInquiries(
          snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Inquiry, 'id'>) })),
        );
        setLoadingInquiries(false);
      },
      (error) => {
        showToast(getFriendlyFirestoreError(error), 'error');
        setLoadingInquiries(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'inquiries');
        } catch {
          // logged
        }
      },
    );
    return unsubscribe;
  }, [authReady, isAdmin, showToast]);

  const kpis = useMemo(() => {
    const activeCount = orders.filter(
      (o) => o.status === 'Placed' || o.status === 'Preparing' || o.status === 'Ready for Pickup',
    ).length;
    const revenuePaid = orders
      .filter((o) => o.paymentStatus === 'Paid' && o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const openInquiries = inquiries.filter((i) => i.status === 'New').length;
    return {
      totalOrders: orders.length,
      activeCount,
      revenuePaid,
      menuCount: menuItems.length,
      openInquiries,
    };
  }, [orders, inquiries, menuItems.length]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      if (orderFilter !== 'All' && order.status !== orderFilter) return false;
      if (
        q &&
        !order.tokenNumber.toLowerCase().includes(q) &&
        !order.customerName.toLowerCase().includes(q) &&
        !order.rollNumber.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, orderFilter, orderSearch]);

  if (!authReady) {
    return (
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16">
        <div className="h-64 bg-[#FFFDF9] border border-[#E5DACD] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-5 sm:px-8 py-20 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#B33A3A]/10 text-[#B33A3A] flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#261C15]">
          Admin access required
        </h1>
        <p className="text-sm text-[#6B5B4E] leading-relaxed">
          Only verified Sri Sai University canteen administrators can open the order queue,
          menu manager, and inquiries inbox.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-5 py-2.5 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors cursor-pointer"
          >
            Sign In as Admin
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-5 py-2.5 text-sm font-medium border border-[#E5DACD] bg-[#FFFDF9] text-[#261C15] rounded-lg hover:bg-[#F2EAE0] transition-colors cursor-pointer"
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  const handleAdvanceOrder = async (
    order: Order,
    nextStatus: OrderStatus,
    nextPayment: PaymentStatus = order.paymentStatus,
  ) => {
    setBusyId(order.id);
    try {
      await adminUpdateOrder(order.id, nextStatus, nextPayment);
      showToast(`Token ${order.tokenNumber} updated to ${nextStatus}.`, 'success');
    } catch (error) {
      showToast(getFriendlyFirestoreError(error), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePayment = async (order: Order) => {
    const nextPayment: PaymentStatus = order.paymentStatus === 'Paid' ? 'Unpaid' : 'Paid';
    setBusyId(order.id);
    try {
      await adminUpdateOrder(order.id, order.status, nextPayment);
      showToast(`Token ${order.tokenNumber} marked ${nextPayment}.`, 'success');
    } catch (error) {
      showToast(getFriendlyFirestoreError(error), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedMenu = async () => {
    setSeeding(true);
    try {
      const { added, updated } = await syncSampleMenu();
      if (added > 0 || updated > 0) {
        showToast(
          `Menu synced: added ${added} new dish(es), updated ${updated} photo(s).`,
          'success',
        );
      } else {
        showToast('All 11 campus dishes and photos are already synced.', 'info');
      }
      await onReloadMenu();
    } catch (error) {
      showToast(getFriendlyFirestoreError(error), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const openAddMenuModal = () => {
    setEditingItemId(null);
    setMenuForm(EMPTY_MENU_FORM);
    setMenuFormError(null);
    setMenuModalOpen(true);
  };

  const openEditMenuModal = (item: MenuItem) => {
    setEditingItemId(item.id);
    setMenuForm({
      name: item.name,
      category: item.category,
      description: item.description,
      priceInr: item.priceInr,
      isVeg: item.isVeg,
      prepMinutes: item.prepMinutes,
      isAvailable: item.isAvailable,
      isFeatured: item.isFeatured,
      imageUrl: item.imageUrl,
    });
    setMenuFormError(null);
    setMenuModalOpen(true);
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    setMenuFormError(null);
    setSavingMenu(true);
    try {
      if (editingItemId) {
        await updateMenuItem(editingItemId, menuForm);
        showToast('Menu dish updated.', 'success');
      } else {
        await createMenuItem(menuForm);
        showToast('New dish added to the menu.', 'success');
      }
      setMenuModalOpen(false);
      await onReloadMenu();
    } catch (error) {
      setMenuFormError(
        error instanceof Error ? error.message : getFriendlyFirestoreError(error),
      );
    } finally {
      setSavingMenu(false);
    }
  };

  const handleToggleStock = async (item: MenuItem) => {
    setBusyId(item.id);
    try {
      await toggleMenuAvailability(item, !item.isAvailable);
      showToast(
        `${item.name} marked ${!item.isAvailable ? 'Available' : 'Sold Out'}.`,
        'info',
      );
      await onReloadMenu();
    } catch (error) {
      showToast(getFriendlyFirestoreError(error), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteDish = async (item: MenuItem) => {
    setBusyId(item.id);
    try {
      await deleteMenuItem(item.id);
      showToast(`Deleted ${item.name}.`, 'info');
      await onReloadMenu();
    } catch (error) {
      showToast(getFriendlyFirestoreError(error), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleResolveInquiry = async (inq: Inquiry) => {
    const next = inq.status === 'New' ? 'Resolved' : 'New';
    setBusyId(inq.id);
    try {
      await updateInquiryStatus(inq.id, next);
      showToast(`Inquiry marked ${next}.`, 'success');
    } catch (error) {
      showToast(getFriendlyFirestoreError(error), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteInquiry = async (inq: Inquiry) => {
    setBusyId(inq.id);
    try {
      await deleteInquiry(inq.id);
      showToast('Inquiry deleted.', 'info');
    } catch (error) {
      showToast(getFriendlyFirestoreError(error), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Navigation (240px aesthetic) */}
        <aside className="lg:col-span-3 bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-4 space-y-4 lg:sticky lg:top-24">
          <div className="px-2 pt-1 pb-3 border-b border-[#E5DACD]">
            <p className="text-xs text-[#6B5B4E]">SSU Canteen</p>
            <h1 className="font-display text-xl font-semibold text-[#261C15]">
              Admin Console
            </h1>
          </div>

          <nav aria-label="Admin sections" className="flex lg:flex-col gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'orders'
                  ? 'bg-[#261C15] text-[#FAF6F0]'
                  : 'text-[#6B5B4E] hover:bg-[#F2EAE0] hover:text-[#261C15]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <ClipboardList className="w-4 h-4 shrink-0" />
                Orders Queue
              </span>
              <span className="font-mono text-xs tabular-nums">{kpis.activeCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('menu')}
              className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'menu'
                  ? 'bg-[#261C15] text-[#FAF6F0]'
                  : 'text-[#6B5B4E] hover:bg-[#F2EAE0] hover:text-[#261C15]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <UtensilsCrossed className="w-4 h-4 shrink-0" />
                Menu Manager
              </span>
              <span className="font-mono text-xs tabular-nums">{kpis.menuCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('inquiries')}
              className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'inquiries'
                  ? 'bg-[#261C15] text-[#FAF6F0]'
                  : 'text-[#6B5B4E] hover:bg-[#F2EAE0] hover:text-[#261C15]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Inbox className="w-4 h-4 shrink-0" />
                Inquiries
              </span>
              <span className="font-mono text-xs tabular-nums">{kpis.openInquiries}</span>
            </button>
          </nav>
        </aside>

        {/* Main Viewport */}
        <div className="lg:col-span-9 space-y-8 min-w-0">
          {/* Flat KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#E5DACD] bg-[#FFFDF9] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E5DACD]">
            <div className="p-5 space-y-1">
              <p className="text-xs text-[#6B5B4E]">Recent Orders</p>
              <p className="font-mono text-2xl font-semibold text-[#261C15] tabular-nums">
                {kpis.totalOrders}
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="text-xs text-[#6B5B4E]">Active Queue</p>
              <p className="font-mono text-2xl font-semibold text-[#B8502F] tabular-nums">
                {kpis.activeCount}
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="text-xs text-[#6B5B4E]">Collected Revenue</p>
              <p className="font-mono text-2xl font-semibold text-[#2F6F4E] tabular-nums">
                {formatInr(kpis.revenuePaid)}
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="text-xs text-[#6B5B4E]">Open Inquiries</p>
              <p className="font-mono text-2xl font-semibold text-[#261C15] tabular-nums">
                {kpis.openInquiries}
              </p>
            </div>
          </div>

          {/* Orders Tab */}
          {tab === 'orders' && (
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold text-[#261C15]">
                  Live Order Queue
                </h2>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-[#6B5B4E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Token, name, or roll no."
                    className="w-full pl-10 pr-4 py-2 text-sm bg-[#FFFDF9] border border-[#E5DACD] rounded-lg text-[#261C15] focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5 p-1 bg-[#F2EAE0] rounded-lg overflow-x-auto max-w-full w-fit">
                {ORDER_STATUS_FILTERS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      orderFilter === st
                        ? 'bg-[#FFFDF9] text-[#261C15] shadow-xs'
                        : 'text-[#6B5B4E] hover:text-[#261C15]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {loadingOrders ? (
                <div className="h-56 bg-[#FFFDF9] border border-[#E5DACD] rounded-xl animate-pulse" />
              ) : filteredOrders.length === 0 ? (
                <div className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-10 text-center text-sm text-[#6B5B4E]">
                  No orders match the current filter.
                </div>
              ) : (
                <div className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-sm min-w-[780px]">
                    <thead className="bg-[#FAF6F0] border-b border-[#E5DACD] text-xs font-medium text-[#6B5B4E]">
                      <tr>
                        <th className="px-4 py-3">Token</th>
                        <th className="px-4 py-3">Student</th>
                        <th className="px-4 py-3">Order Items</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3 text-right">Counter Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DACD]">
                      {filteredOrders.map((order) => {
                        const nextStep = NEXT_STATUS_ACTION[order.status];
                        const isBusy = busyId === order.id;
                        return (
                          <tr key={order.id} className="hover:bg-[#FAF6F0]/60 align-top">
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <span className="font-mono font-semibold text-[#261C15] tabular-nums block">
                                {order.tokenNumber}
                              </span>
                              <span className="text-[11px] text-[#6B5B4E] tabular-nums">
                                {formatDateTime(order.createdAt)}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <span className="font-medium text-[#261C15] block">
                                {order.customerName}
                              </span>
                              <span className="font-mono text-[11px] text-[#6B5B4E]">
                                {order.rollNumber}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 max-w-[220px]">
                              <p className="text-xs text-[#261C15] leading-relaxed">
                                {order.items.map((l) => `${l.qty}× ${l.name}`).join(', ')}
                              </p>
                              {order.notes && (
                                <p className="text-[11px] text-[#6B5B4E] mt-1">
                                  Note: {order.notes}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap space-y-1">
                              <OrderStatusLabel status={order.status} />
                              <span
                                className={`block text-[11px] ${
                                  order.paymentStatus === 'Paid'
                                    ? 'text-[#2F6F4E]'
                                    : 'text-[#6B5B4E]'
                                }`}
                              >
                                {order.paymentStatus}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#261C15] tabular-nums whitespace-nowrap">
                              {formatInr(order.totalAmount)}
                            </td>
                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                {order.status !== 'Cancelled' && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleTogglePayment(order)}
                                    className="px-2.5 py-1.5 text-xs font-medium border border-[#E5DACD] rounded-md text-[#261C15] hover:bg-[#F2EAE0] disabled:opacity-50 transition-colors cursor-pointer"
                                  >
                                    {order.paymentStatus === 'Paid' ? 'Set Unpaid' : 'Mark Paid'}
                                  </button>
                                )}
                                {nextStep && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void handleAdvanceOrder(
                                        order,
                                        nextStep.next,
                                        nextStep.next === 'Completed'
                                          ? 'Paid'
                                          : order.paymentStatus,
                                      )
                                    }
                                    className="px-3 py-1.5 text-xs font-medium bg-[#B8502F] text-[#FFFDF9] rounded-md hover:bg-[#9C4124] disabled:opacity-50 transition-colors cursor-pointer"
                                  >
                                    {nextStep.label}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Menu Tab */}
          {tab === 'menu' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold text-[#261C15]">
                  Menu Manager
                </h2>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeedMenu()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-[#E5DACD] bg-[#FFFDF9] text-[#261C15] rounded-lg hover:bg-[#F2EAE0] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4 text-[#B8502F]" />
                    {seeding ? 'Syncing...' : 'Sync 11 Dishes & Photos'}
                  </button>
                  <button
                    type="button"
                    onClick={openAddMenuModal}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Add Dish
                  </button>
                </div>
              </div>

              {menuItems.length === 0 ? (
                <div className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-10 text-center space-y-3">
                  <p className="font-display text-xl text-[#261C15]">No dishes published yet</p>
                  <p className="text-sm text-[#6B5B4E]">
                    Click &ldquo;Sync 11 Dishes &amp; Photos&rdquo; to insert all authentic Sri Sai
                    University canteen items with photos, or create your own dish above.
                  </p>
                </div>
              ) : (
                <div className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-sm min-w-[680px]">
                    <thead className="bg-[#FAF6F0] border-b border-[#E5DACD] text-xs font-medium text-[#6B5B4E]">
                      <tr>
                        <th className="px-4 py-3">Dish</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Diet / Prep</th>
                        <th className="px-4 py-3 text-right">Price</th>
                        <th className="px-4 py-3">Availability</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DACD]">
                      {menuItems.map((item) => {
                        const resolvedImg = resolveDishImage(item.name, item.imageUrl);
                        return (
                        <tr key={item.id} className="hover:bg-[#FAF6F0]/60">
                          <td className="px-4 py-3 font-medium text-[#261C15]">
                            <div className="flex items-center gap-3">
                              {resolvedImg ? (
                                <img
                                  src={resolvedImg}
                                  alt={item.name}
                                  referrerPolicy="no-referrer"
                                  className="w-12 h-9 rounded-md object-cover border border-[#E5DACD] shrink-0"
                                />
                              ) : (
                                <div className="w-12 h-9 rounded-md bg-[#F2EAE0] border border-[#E5DACD] shrink-0" />
                              )}
                              <span>{item.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[#6B5B4E]">{item.category}</td>
                          <td className="px-4 py-3 text-xs text-[#6B5B4E] whitespace-nowrap">
                            {item.isVeg ? 'Veg' : 'Non-Veg'} · {item.prepMinutes} min
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-medium text-[#261C15] tabular-nums">
                            {formatInr(item.priceInr)}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleToggleStock(item)}
                              className={`text-xs font-medium underline underline-offset-4 cursor-pointer ${
                                item.isAvailable ? 'text-[#2F6F4E]' : 'text-[#B33A3A]'
                              }`}
                            >
                              {item.isAvailable ? 'Available' : 'Sold Out'}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditMenuModal(item)}
                                aria-label={`Edit ${item.name}`}
                                className="p-2 text-[#6B5B4E] hover:text-[#261C15] rounded-md hover:bg-[#F2EAE0] transition-colors cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => void handleDeleteDish(item)}
                                aria-label={`Delete ${item.name}`}
                                className="p-2 text-[#6B5B4E] hover:text-[#B33A3A] rounded-md hover:bg-[#B33A3A]/10 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Inquiries Tab */}
          {tab === 'inquiries' && (
            <section className="space-y-5">
              <h2 className="font-display text-2xl font-semibold text-[#261C15]">
                Contact Us Inquiries
              </h2>

              {loadingInquiries ? (
                <div className="h-44 bg-[#FFFDF9] border border-[#E5DACD] rounded-xl animate-pulse" />
              ) : inquiries.length === 0 ? (
                <div className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-10 text-center text-sm text-[#6B5B4E]">
                  No messages have been submitted through Contact Us yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {inquiries.map((inq) => (
                    <article
                      key={inq.id}
                      className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-base text-[#261C15]">{inq.subject}</h3>
                          <p className="text-xs text-[#6B5B4E] mt-0.5">
                            {inq.name} · {inq.email} · {formatDateTime(inq.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-medium ${
                            inq.status === 'Resolved' ? 'text-[#2F6F4E]' : 'text-[#B8502F]'
                          }`}
                        >
                          {inq.status}
                        </span>
                      </div>
                      <p className="text-sm text-[#261C15]/85 leading-relaxed">{inq.message}</p>
                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5DACD]/70">
                        <button
                          type="button"
                          disabled={busyId === inq.id}
                          onClick={() => void handleResolveInquiry(inq)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5DACD] rounded-lg text-[#261C15] hover:bg-[#F2EAE0] transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {inq.status === 'Resolved' ? 'Reopen' : 'Mark Resolved'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === inq.id}
                          onClick={() => void handleDeleteInquiry(inq)}
                          className="p-1.5 text-[#6B5B4E] hover:text-[#B33A3A] rounded-lg hover:bg-[#B33A3A]/10 transition-colors cursor-pointer"
                          aria-label="Delete inquiry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Add / Edit Dish Modal */}
      {menuModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => setMenuModalOpen(false)}
            className="absolute inset-0 bg-[#261C15]/45 cursor-pointer"
          />
          <form
            onSubmit={(e) => void handleSaveMenu(e)}
            className="relative z-10 w-full max-w-lg bg-[#FFFDF9] border border-[#E5DACD] rounded-2xl p-6 sm:p-7 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#E5DACD] pb-4">
              <h3 className="font-display text-2xl font-semibold text-[#261C15]">
                {editingItemId ? 'Edit Dish' : 'Add New Dish'}
              </h3>
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className="p-1.5 rounded-lg text-[#6B5B4E] hover:bg-[#F2EAE0] cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {menuFormError && (
              <div className="px-3.5 py-2.5 text-sm text-[#B33A3A] bg-[#B33A3A]/5 border border-[#B33A3A]/25 rounded-lg">
                {menuFormError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label htmlFor="dish-name" className="text-xs font-medium text-[#261C15]">
                  Dish Name
                </label>
                <input
                  id="dish-name"
                  type="text"
                  required
                  value={menuForm.name}
                  onChange={(e) => setMenuForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="dish-cat" className="text-xs font-medium text-[#261C15]">
                  Category
                </label>
                <select
                  id="dish-cat"
                  value={menuForm.category}
                  onChange={(e) =>
                    setMenuForm((f) => ({ ...f, category: e.target.value as MenuCategory }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                >
                  {(['Breakfast', 'Snacks', 'Meals', 'Beverages', 'Combos'] as MenuCategory[]).map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="dish-price" className="text-xs font-medium text-[#261C15]">
                  Price (INR)
                </label>
                <input
                  id="dish-price"
                  type="number"
                  min={1}
                  max={5000}
                  required
                  value={menuForm.priceInr}
                  onChange={(e) =>
                    setMenuForm((f) => ({ ...f, priceInr: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="dish-prep" className="text-xs font-medium text-[#261C15]">
                  Prep Time (Minutes)
                </label>
                <input
                  id="dish-prep"
                  type="number"
                  min={1}
                  max={120}
                  required
                  value={menuForm.prepMinutes}
                  onChange={(e) =>
                    setMenuForm((f) => ({ ...f, prepMinutes: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="dish-diet" className="text-xs font-medium text-[#261C15]">
                  Dietary Type
                </label>
                <select
                  id="dish-diet"
                  value={menuForm.isVeg ? 'veg' : 'nonveg'}
                  onChange={(e) =>
                    setMenuForm((f) => ({ ...f, isVeg: e.target.value === 'veg' }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                >
                  <option value="veg">Vegetarian</option>
                  <option value="nonveg">Non-Vegetarian</option>
                </select>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label htmlFor="dish-desc" className="text-xs font-medium text-[#261C15]">
                  Description
                </label>
                <textarea
                  id="dish-desc"
                  rows={2}
                  required
                  value={menuForm.description}
                  onChange={(e) =>
                    setMenuForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label htmlFor="dish-img" className="text-xs font-medium text-[#261C15]">
                  Photo URL (optional https:// link)
                </label>
                <input
                  id="dish-img"
                  type="text"
                  value={menuForm.imageUrl}
                  onChange={(e) => setMenuForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  placeholder="Leave blank for clean café card design"
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                />
              </div>

              <div className="sm:col-span-2 flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-[#261C15] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={menuForm.isAvailable}
                    onChange={(e) =>
                      setMenuForm((f) => ({ ...f, isAvailable: e.target.checked }))
                    }
                    className="accent-[#B8502F] w-4 h-4"
                  />
                  Available today
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#261C15] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={menuForm.isFeatured}
                    onChange={(e) =>
                      setMenuForm((f) => ({ ...f, isFeatured: e.target.checked }))
                    }
                    className="accent-[#B8502F] w-4 h-4"
                  />
                  Featured dish
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5DACD]">
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className="px-4 py-2 text-sm font-medium border border-[#E5DACD] text-[#261C15] rounded-lg hover:bg-[#F2EAE0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMenu}
                className="px-5 py-2 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] disabled:opacity-60 cursor-pointer"
              >
                {savingMenu ? 'Saving...' : editingItemId ? 'Save Changes' : 'Add Dish'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
