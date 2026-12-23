import { useMemo, useState } from 'react';
import { ArrowRight, Minus, Plus, Search, PlusCircle, UtensilsCrossed } from 'lucide-react';
import { DishImage } from '../components/DishImage';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../components/ToastProvider';
import { formatInr, HERO_CAFE_IMAGE, MENU_CATEGORIES, resolveDishImage } from '../data/campusData';
import { getFriendlyFirestoreError } from '../lib/firebase';
import { syncSampleMenu } from '../lib/firestoreService';
import type { MenuCategory, MenuItem, PageRoute } from '../types';

interface HomePageProps {
  menuItems: MenuItem[];
  loadingMenu: boolean;
  menuError: string | null;
  onReloadMenu: () => Promise<void>;
  onNavigate: (route: PageRoute) => void;
}

export function HomePage({
  menuItems,
  loadingMenu,
  menuError,
  onReloadMenu,
  onNavigate,
}: HomePageProps) {
  const { isAdmin } = useAuth();
  const { items: cartItems, addItem, updateQty, openDrawer } = useCart();
  const { showToast } = useToast();

  const [activeCategory, setActiveCategory] = useState<'All' | MenuCategory>('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [seeding, setSeeding] = useState(false);

  const qtyByItemId = useMemo(() => {
    const map = new Map<string, number>();
    cartItems.forEach((entry) => map.set(entry.item.id, entry.qty));
    return map;
  }, [cartItems]);

  const filteredItems = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) return false;
      if (vegOnly && !item.isVeg) return false;
      if (
        needle &&
        !item.name.toLowerCase().includes(needle) &&
        !item.description.toLowerCase().includes(needle) &&
        !item.category.toLowerCase().includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [menuItems, activeCategory, vegOnly, searchTerm]);

  const scrollToMenu = () => {
    document.getElementById('daily-menu')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSeedMenu = async () => {
    setSeeding(true);
    try {
      const { added, updated } = await syncSampleMenu();
      if (added > 0 || updated > 0) {
        showToast(
          `Synced menu: added ${added} dish(es) and updated ${updated} photo(s).`,
          'success',
        );
      } else {
        showToast('All 11 sample dishes and photos are already up to date.', 'info');
      }
      await onReloadMenu();
    } catch (error) {
      showToast(getFriendlyFirestoreError(error), 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-20">
      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center py-2 space-y-6">
            <p className="text-xs font-medium text-[#6B5B4E] tracking-wide">
              Sri Sai University · Palampur Campus
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#261C15] leading-[1.08] tracking-tight text-balance">
              Order between lectures. Skip the counter queue.
            </h1>
            <p className="text-base text-[#6B5B4E] leading-relaxed max-w-[46ch]">
              Browse fresh daily meals, snacks, and hot chai prepared in the campus kitchen. Place
              your order online, receive a pickup token, and pay when you collect your tray.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={scrollToMenu}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Menu
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="inline-flex items-center px-3 py-3 text-sm font-medium text-[#261C15] hover:text-[#B8502F] transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore 3D Food Studio
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden bg-[#F2EAE0] border border-[#E5DACD] min-h-[280px] sm:min-h-[380px]">
            <img
              src={HERO_CAFE_IMAGE}
              alt="Sunlit Sri Sai University campus cafe counter overlooking the Kangra Valley hills"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          </div>
        </div>

        {/* Full-width 3-column How It Works strip below hero split */}
        <div className="mt-10 pt-8 border-t border-[#E5DACD] grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-10">
          <div className="space-y-1.5">
            <p className="font-mono text-xs text-[#B8502F] tabular-nums">01.</p>
            <h2 className="font-display text-lg font-semibold text-[#261C15]">
              Pick your dishes online
            </h2>
            <p className="text-sm text-[#6B5B4E] leading-relaxed">
              Filter breakfast, snacks, full meals, and beverages with live availability from the
              kitchen desk.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="font-mono text-xs text-[#B8502F] tabular-nums">02.</p>
            <h2 className="font-display text-lg font-semibold text-[#261C15]">
              Receive your SSU token
            </h2>
            <p className="text-sm text-[#6B5B4E] leading-relaxed">
              Confirm your tray to receive a unique daily token like{' '}
              <span className="font-mono text-[#261C15]">SSU-104</span> with live status updates.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="font-mono text-xs text-[#B8502F] tabular-nums">03.</p>
            <h2 className="font-display text-lg font-semibold text-[#261C15]">
              Pay & pick up hot
            </h2>
            <p className="text-sm text-[#6B5B4E] leading-relaxed">
              No card gateway needed. Walk up when your token reads Ready and settle the bill at the
              pickup counter.
            </p>
          </div>
        </div>
      </section>

      {/* Daily Menu Section */}
      <section id="daily-menu" className="max-w-6xl mx-auto px-5 sm:px-8 space-y-8 scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5DACD] pb-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#261C15] tracking-tight">
              Daily Canteen Menu
            </h2>
            <p className="text-sm text-[#6B5B4E]">
              Freshly prepared on campus · Prices in INR · Pay at pickup counter
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#6B5B4E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search chai, momos, dosa..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-[#FFFDF9] border border-[#E5DACD] rounded-lg text-[#261C15] placeholder:text-[#6B5B4E]/75 focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
              />
            </div>
            <button
              type="button"
              onClick={() => setVegOnly((prev) => !prev)}
              aria-pressed={vegOnly}
              className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                vegOnly
                  ? 'bg-[#2F6F4E] text-[#FFFDF9] border-[#2F6F4E]'
                  : 'bg-[#FFFDF9] text-[#261C15] border-[#E5DACD] hover:bg-[#F2EAE0]'
              }`}
            >
              {vegOnly ? 'Veg Only: On' : 'Veg Only'}
            </button>
          </div>
        </div>

        {/* Category Segmented Controls */}
        <div
          role="tablist"
          aria-label="Menu categories"
          className="flex items-center gap-1.5 p-1 bg-[#F2EAE0] rounded-lg overflow-x-auto max-w-full w-fit"
        >
          {MENU_CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveCategory(category)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#FFFDF9] text-[#261C15] shadow-xs'
                    : 'text-[#6B5B4E] hover:text-[#261C15]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Menu Grid States */}
        {loadingMenu ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#F2EAE0]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-[#F2EAE0] rounded" />
                  <div className="h-5 w-3/4 bg-[#F2EAE0] rounded" />
                  <div className="h-4 w-full bg-[#F2EAE0] rounded" />
                  <div className="h-9 w-full bg-[#F2EAE0] rounded mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : menuError ? (
          <div className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-10 text-center space-y-4">
            <p className="font-display text-xl text-[#261C15]">Could not load the menu</p>
            <p className="text-sm text-[#6B5B4E] max-w-md mx-auto">{menuError}</p>
            <button
              type="button"
              onClick={() => void onReloadMenu()}
              className="px-5 py-2.5 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : menuItems.length === 0 ? (
          <div className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#F2EAE0] flex items-center justify-center mx-auto text-[#B8502F]">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#261C15]">
              Today&apos;s menu is getting ready
            </h3>
            <p className="text-sm text-[#6B5B4E] max-w-md mx-auto leading-relaxed">
              {isAdmin
                ? 'As the canteen administrator, you can load the sample Sri Sai University menu (11 dishes with photos) in one click or add custom items from the Admin Dashboard.'
                : 'No live dishes have been published yet. Please check back shortly or ask the canteen desk.'}
            </p>
            {isAdmin && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedMenu()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  {seeding ? 'Loading Sample Menu...' : 'Load Sample Campus Menu'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="px-5 py-2.5 text-sm font-medium border border-[#E5DACD] bg-[#FAF6F0] text-[#261C15] rounded-lg hover:bg-[#F2EAE0] transition-colors cursor-pointer"
                >
                  Open Admin Dashboard
                </button>
              </div>
            )}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-10 text-center space-y-3">
            <h3 className="font-display text-xl font-medium text-[#261C15]">
              No matching dishes found
            </h3>
            <p className="text-sm text-[#6B5B4E]">
              Try a different keyword or reset the active category filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setVegOnly(false);
                setSearchTerm('');
              }}
              className="mt-2 px-5 py-2 text-sm font-medium border border-[#E5DACD] text-[#261C15] rounded-lg hover:bg-[#F2EAE0] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredItems.map((item) => {
              const qtyInCart = qtyByItemId.get(item.id) ?? 0;
              return (
                <article
                  key={item.id}
                  className="group bg-[#FFFDF9] border border-[#E5DACD] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <DishImage
                    src={resolveDishImage(item.name, item.imageUrl)}
                    alt={item.name}
                    category={item.category}
                  />

                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-center gap-2 text-xs text-[#6B5B4E]">
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={item.isVeg ? 'text-[#2F6F4E]' : 'text-[#B33A3A]'}>
                        {item.isVeg ? 'Veg' : 'Non-Veg'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.prepMinutes} min</span>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-[#261C15] mt-2 leading-snug">
                      {item.name}
                    </h3>

                    <p className="text-sm text-[#6B5B4E] mt-1.5 leading-relaxed line-clamp-2 flex-1">
                      {item.description}
                    </p>

                    <div className="flex items-center justify-between gap-4 pt-5 mt-5 border-t border-[#E5DACD]/80">
                      <span className="font-mono text-base font-semibold text-[#261C15] tabular-nums">
                        {formatInr(item.priceInr)}
                      </span>

                      {!item.isAvailable ? (
                        <span className="text-xs font-medium text-[#B33A3A]">Sold Out</span>
                      ) : qtyInCart > 0 ? (
                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center border border-[#E5DACD] rounded-lg bg-[#FAF6F0]">
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, qtyInCart - 1)}
                              aria-label={`Remove one ${item.name}`}
                              className="w-8 h-8 flex items-center justify-center text-[#261C15] hover:bg-[#F2EAE0] rounded-l-lg transition-colors cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center font-mono text-sm tabular-nums text-[#261C15]">
                              {qtyInCart}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, qtyInCart + 1)}
                              aria-label={`Add one more ${item.name}`}
                              className="w-8 h-8 flex items-center justify-center text-[#261C15] hover:bg-[#F2EAE0] rounded-r-lg transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            addItem(item);
                            showToast(`Added ${item.name} to your tray.`, 'success');
                          }}
                          className="px-4 py-2 text-sm font-medium bg-[#FAF6F0] border border-[#E5DACD] text-[#261C15] rounded-lg hover:bg-[#B8502F] hover:text-[#FFFDF9] hover:border-[#B8502F] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Add to Tray
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Quick Tray Banner when user has items */}
        {cartItems.length > 0 && (
          <div className="bg-[#261C15] text-[#FAF6F0] rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm">
              You have{' '}
              <span className="font-semibold tabular-nums">
                {cartItems.reduce((sum, entry) => sum + entry.qty, 0)}
              </span>{' '}
              item(s) ready in your tray for pickup at the campus counter.
            </p>
            <button
              type="button"
              onClick={openDrawer}
              className="px-5 py-2.5 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Review Tray & Checkout
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
