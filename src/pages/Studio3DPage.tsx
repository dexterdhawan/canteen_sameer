import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Sun,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { useToast } from '../components/ToastProvider';
import { useCart } from '../context/CartContext';
import { formatInr, SAMPLE_MENU_SEED } from '../data/campusData';
import {
  PhotoStageEngine,
  type CameraMode,
  type LightingMood,
} from '../scene3d/photoStageEngine';
import type { MenuItem } from '../types';

interface DishHotspot {
  id: string;
  u: number; // 0..1 left-to-right on real photo
  v: number; // 0..1 bottom-to-top on real photo
  name: string;
  detail: string;
}

interface StudioDishMeta {
  slug: string;
  menuName: string;
  shortLabel: string;
  tagline: string;
  isHot: boolean;
  defaultSteam: number; // 0..100
  steamOrigin: [number, number]; // photo UV [u, v] (bottom-left origin)
  hotspots: DishHotspot[];
}

const STUDIO_DISHES: StudioDishMeta[] = [
  {
    slug: 'chai-samosa',
    menuName: 'Kulhad Masala Chai & Samosa Plate',
    shortLabel: 'Chai & Samosa',
    tagline: 'Clay-cup cardamom chai paired with crisp golden potato samosas',
    isHot: true,
    defaultSteam: 85,
    steamOrigin: [0.68, 0.58],
    hotspots: [
      {
        id: 'kulhad-chai',
        u: 0.68,
        v: 0.58,
        name: 'Kulhad Masala Chai',
        detail: 'Slow-brewed Assam tea simmered with crushed green cardamom, ginger, and clove, poured hot into unglazed terracotta.',
      },
      {
        id: 'samosa',
        u: 0.39,
        v: 0.44,
        name: 'Flaky Potato Samosa',
        detail: 'Crisp ajwain pastry folded by hand around spiced Himalayan potatoes, green peas, and roasted coriander seeds.',
      },
      {
        id: 'tamarind',
        u: 0.56,
        v: 0.3,
        name: 'Sweet Tamarind Dip',
        detail: 'House-reduced imli and jaggery glaze balanced with toasted cumin and black salt.',
      },
    ],
  },
  {
    slug: 'veg-momos',
    menuName: 'Steamed Veg Momos (8 pcs)',
    shortLabel: 'Veg Momos',
    tagline: 'Hand-pleated Himalayan dumplings straight from bamboo baskets',
    isHot: true,
    defaultSteam: 92,
    steamOrigin: [0.47, 0.47],
    hotspots: [
      {
        id: 'momos',
        u: 0.47,
        v: 0.46,
        name: 'Hand-Pleated Dumplings',
        detail: 'Thin translucent wrappers stuffed with finely diced cabbage, carrot, spring onion, and fresh ginger.',
      },
      {
        id: 'chutney',
        u: 0.77,
        v: 0.32,
        name: 'Red Garlic Chutney',
        detail: 'Fiery Kangra-style roasted tomato and red chili dip finished with crushed garlic.',
      },
      {
        id: 'steamer',
        u: 0.28,
        v: 0.7,
        name: 'Bamboo Steamer',
        detail: 'Freshly steamed over boiling water on banana leaf so every bite stays tender and aromatic.',
      },
    ],
  },
  {
    slug: 'masala-dosa',
    menuName: 'Crisp Masala Dosa',
    shortLabel: 'Masala Dosa',
    tagline: 'Fermented golden rice crepe with spiced potato masala and hot sambar',
    isHot: true,
    defaultSteam: 80,
    steamOrigin: [0.68, 0.56],
    hotspots: [
      {
        id: 'crepe',
        u: 0.49,
        v: 0.45,
        name: 'Crisp Fermented Crepe',
        detail: 'Naturally fermented rice and lentil batter spread thin on a seasoned tawa until amber and shattering crisp.',
      },
      {
        id: 'sambar',
        u: 0.69,
        v: 0.56,
        name: 'Hot Drumstick Sambar',
        detail: 'Tangy lentil stew simmered with tamarind, shallots, drumstick, and tempered curry leaves.',
      },
      {
        id: 'coconut-chutney',
        u: 0.31,
        v: 0.49,
        name: 'Tempered Chutneys',
        detail: 'Freshly ground white coconut chutney and spiced tomato chutney finished with mustard seeds.',
      },
    ],
  },
  {
    slug: 'rajma-chawal',
    menuName: 'Himachali Rajma Chawal Bowl',
    shortLabel: 'Rajma Chawal',
    tagline: 'Slow-simmered Kangra red kidney beans over fragrant basmati rice',
    isHot: true,
    defaultSteam: 80,
    steamOrigin: [0.54, 0.46],
    hotspots: [
      {
        id: 'rajma',
        u: 0.58,
        v: 0.39,
        name: 'Slow-Simmered Rajma',
        detail: 'Local hill kidney beans cooked slowly in tomato-onion gravy with ginger juliennes and warming garam masala.',
      },
      {
        id: 'rice',
        u: 0.33,
        v: 0.52,
        name: 'Steamed Basmati Rice',
        detail: 'Long-grain fluffy rice cooked separately to soak up the rich spiced gravy.',
      },
      {
        id: 'onion-lime',
        u: 0.66,
        v: 0.62,
        name: 'Red Onion & Lime',
        detail: 'Crisp raw onion rings and fresh lime wedge to brighten every spoonful.',
      },
    ],
  },
  {
    slug: 'chole-bhature',
    menuName: 'Punjabi Chole Bhature Plate',
    shortLabel: 'Chole Bhature',
    tagline: 'Puffy golden fried bread served with bold slow-cooked chickpea curry',
    isHot: true,
    defaultSteam: 84,
    steamOrigin: [0.41, 0.47],
    hotspots: [
      {
        id: 'chole',
        u: 0.4,
        v: 0.49,
        name: 'Spiced Chickpea Curry',
        detail: 'Hearty chickpeas simmered with roasted cumin, dry mango, crushed black pepper, and fresh ginger threads.',
      },
      {
        id: 'bhature',
        u: 0.72,
        v: 0.58,
        name: 'Puffy Golden Bhature',
        detail: 'Lightly leavened flour dough fried fresh to order for a crisp exterior and airy center.',
      },
      {
        id: 'garnish',
        u: 0.69,
        v: 0.27,
        name: 'Pickled Chili & Onion',
        detail: 'Crisp red onion slices, tangy lime, and a fresh green chili on the side.',
      },
    ],
  },
  {
    slug: 'paneer-roll',
    menuName: 'Grilled Paneer Kathi Roll',
    shortLabel: 'Paneer Roll',
    tagline: 'Char-grilled spiced paneer and crunchy peppers in flaky paratha',
    isHot: true,
    defaultSteam: 50,
    steamOrigin: [0.49, 0.5],
    hotspots: [
      {
        id: 'paneer',
        u: 0.51,
        v: 0.56,
        name: 'Char-Grilled Paneer',
        detail: 'Soft cottage cheese marinated in hung curd, Kashmiri chili, and kasuri methi, then seared until lightly charred.',
      },
      {
        id: 'paratha',
        u: 0.41,
        v: 0.36,
        name: 'Flaky Tawa Paratha',
        detail: 'Layered flatbread toasted golden with a light brush of butter to hold the juicy filling.',
      },
      {
        id: 'mint-dip',
        u: 0.61,
        v: 0.85,
        name: 'Mint-Yogurt Dressing',
        detail: 'Cooling coriander and mint curd sauce served both inside the wrap and for dipping.',
      },
    ],
  },
  {
    slug: 'aloo-paratha',
    menuName: 'Aloo Paratha with Curd & Pickle',
    shortLabel: 'Aloo Paratha',
    tagline: 'Stuffed whole-wheat flatbreads gleaming with melting butter',
    isHot: true,
    defaultSteam: 76,
    steamOrigin: [0.41, 0.55],
    hotspots: [
      {
        id: 'butter',
        u: 0.41,
        v: 0.55,
        name: 'Melting Butter & Filling',
        detail: 'Spiced mashed potato stuffed inside whole-wheat dough, griddled crisp and topped with butter.',
      },
      {
        id: 'curd',
        u: 0.76,
        v: 0.63,
        name: 'Chilled Jeera Dahi',
        detail: 'Creamy set yogurt sprinkled with roasted cumin powder, chili flakes, and fresh coriander.',
      },
      {
        id: 'pickle',
        u: 0.74,
        v: 0.37,
        name: 'Homemade Mango Pickle',
        detail: 'Tangy, mustard-spiced mango achar that cuts through the richness of the warm paratha.',
      },
    ],
  },
  {
    slug: 'study-combo',
    menuName: 'Lecture Break Study Combo',
    shortLabel: 'Study Combo',
    tagline: 'Toasted cheese sandwich, veg momos, and chilled mint lemon tea',
    isHot: true,
    defaultSteam: 45,
    steamOrigin: [0.56, 0.31],
    hotspots: [
      {
        id: 'toast',
        u: 0.37,
        v: 0.42,
        name: 'Grilled Cheese Toast',
        detail: 'Golden buttered bread loaded with melted cheddar and crisp garden salad on the side.',
      },
      {
        id: 'combo-momos',
        u: 0.59,
        v: 0.27,
        name: 'Half-Plate Veg Momos',
        detail: 'Four hot steamed dumplings paired with spicy tomato-garlic chutney.',
      },
      {
        id: 'iced-tea',
        u: 0.77,
        v: 0.5,
        name: 'Iced Lemon Mint Tea',
        detail: 'Freshly brewed tea poured over ice with sliced citrus and crushed mint leaves.',
      },
    ],
  },
  {
    slug: 'veg-sandwich',
    menuName: 'Bombay Grilled Veg Sandwich',
    shortLabel: 'Veg Sandwich',
    tagline: 'Crisp butter-toasted layers of spiced veg, cheese, and mint chutney',
    isHot: true,
    defaultSteam: 35,
    steamOrigin: [0.47, 0.5],
    hotspots: [
      {
        id: 'layers',
        u: 0.52,
        v: 0.5,
        name: 'Layered Masala Filling',
        detail: 'Crisp cucumber, juicy tomato, capsicum, melted cheese, and house chaat masala toasted golden.',
      },
      {
        id: 'green-chutney',
        u: 0.73,
        v: 0.6,
        name: 'Fresh Coriander Chutney',
        detail: 'Zesty green chutney ground daily with fresh mint, green chili, and lemon juice.',
      },
    ],
  },
  {
    slug: 'cold-coffee',
    menuName: 'Kangra Valley Cold Coffee',
    shortLabel: 'Cold Coffee',
    tagline: 'Chilled hand-beaten espresso topped with velvety cocoa foam',
    isHot: false,
    defaultSteam: 0,
    steamOrigin: [0.5, 0.6],
    hotspots: [
      {
        id: 'foam',
        u: 0.5,
        v: 0.76,
        name: 'Velvety Cocoa Foam',
        detail: 'Thick whipped milk froth dusted lightly with bittersweet cocoa powder.',
      },
      {
        id: 'espresso',
        u: 0.5,
        v: 0.46,
        name: 'Chilled Espresso Blend',
        detail: 'Slow-whisked coffee shot blended cold with creamy milk and raw cane sugar.',
      },
    ],
  },
  {
    slug: 'mango-lassi',
    menuName: 'Thick Himachali Mango Lassi',
    shortLabel: 'Mango Lassi',
    tagline: 'Rich chilled mango yogurt crowned with crushed pistachios and saffron',
    isHot: false,
    defaultSteam: 0,
    steamOrigin: [0.64, 0.55],
    hotspots: [
      {
        id: 'garnish',
        u: 0.64,
        v: 0.59,
        name: 'Pistachio & Saffron',
        detail: 'Crunchy roasted green pistachios and fragrant kesar strands resting on thick mango cream.',
      },
      {
        id: 'mango',
        u: 0.3,
        v: 0.32,
        name: 'Ripe Mango Pulp',
        detail: 'Sweet seasonal mango folded straight into thick chilled house curd.',
      },
    ],
  },
];

function getSeedForDish(menuName: string) {
  return SAMPLE_MENU_SEED.find((d) => d.name.toLowerCase() === menuName.toLowerCase());
}

interface Studio3DPageProps {
  menuItems: MenuItem[];
}

export function Studio3DPage({ menuItems }: Studio3DPageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PhotoStageEngine | null>(null);
  const hotspotElsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const zoomReadoutRef = useRef<HTMLSpanElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioGainRef = useRef<GainNode | null>(null);

  const { addItem, openDrawer } = useCart();
  const { showToast } = useToast();

  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [cameraMode, setCameraMode] = useState<CameraMode>('drift');
  const [mood, setMood] = useState<LightingMood>('morning');
  const [steamPct, setSteamPct] = useState(STUDIO_DISHES[0].defaultSteam);
  const [showHotspots, setShowHotspots] = useState(true);
  const [soundOn, setSoundOn] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<DishHotspot | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const activeDish = STUDIO_DISHES[activeIndex] ?? STUDIO_DISHES[0];
  const activeSeed = getSeedForDish(activeDish.menuName);
  const liveMenuItem = menuItems.find(
    (item) => item.name.trim().toLowerCase() === activeDish.menuName.toLowerCase(),
  );
  const displayPrice = liveMenuItem?.priceInr ?? activeSeed?.priceInr ?? 0;
  const activeImageUrl = liveMenuItem?.imageUrl || activeSeed?.imageUrl || '';

  const activeDishRef = useRef(activeDish);
  activeDishRef.current = activeDish;
  const showHotspotsRef = useRef(showHotspots);
  showHotspotsRef.current = showHotspots;

  const isEvening = mood === 'evening';

  const playChime = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !soundOn) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch {
      // Ignore audio failures
    }
  }, [soundOn]);

  const selectIndex = useCallback(
    (nextIdx: number) => {
      const normalized = (nextIdx + STUDIO_DISHES.length) % STUDIO_DISHES.length;
      const meta = STUDIO_DISHES[normalized];
      const seed = getSeedForDish(meta.menuName);
      const live = menuItems.find(
        (item) => item.name.trim().toLowerCase() === meta.menuName.toLowerCase(),
      );
      const imgUrl = live?.imageUrl || seed?.imageUrl || '';

      setActiveIndex(normalized);
      setSelectedHotspot(null);
      setSteamPct(meta.defaultSteam);
      if (engineRef.current && imgUrl) {
        void engineRef.current.setImage(imgUrl, meta.steamOrigin);
        engineRef.current.setSteamAmount(meta.defaultSteam / 100);
      }
      playChime();
    },
    [menuItems, playChime],
  );

  // Mount WebGL real-photo stage once inside isolated div
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const firstMeta = STUDIO_DISHES[0];
    const firstSeed = getSeedForDish(firstMeta.menuName);
    const initialUrl = firstSeed?.imageUrl ?? '';

    const engine = new PhotoStageEngine(
      el,
      initialUrl,
      firstMeta.steamOrigin,
      (lost) => setContextLost(lost),
    );
    engine.setSteamAmount(firstMeta.defaultSteam / 100);
    engine.setPlaying(true);

    // 60fps direct DOM updates (hotspots, motion hairline bar, live zoom readout)
    engine.setTransformCallback(({ elapsed, zoom, project }) => {
      const dish = activeDishRef.current;
      const visibleLayer = showHotspotsRef.current;

      for (const spot of dish.hotspots) {
        const node = hotspotElsRef.current[spot.id];
        if (!node) continue;
        if (!visibleLayer) {
          node.style.opacity = '0';
          node.style.pointerEvents = 'none';
          continue;
        }
        const pos = project(spot.u, spot.v);
        node.style.left = `${pos.xPct.toFixed(2)}%`;
        node.style.top = `${pos.yPct.toFixed(2)}%`;
        node.style.opacity = pos.visible ? '1' : '0';
        node.style.pointerEvents = pos.visible ? 'auto' : 'none';
      }

      if (progressBarRef.current) {
        const pct = ((elapsed % 12) / 12) * 100;
        progressBarRef.current.style.width = `${pct.toFixed(2)}%`;
      }

      if (zoomReadoutRef.current) {
        zoomReadoutRef.current.textContent = `${zoom.toFixed(2)}×`;
      }
    });

    engineRef.current = engine;

    return () => {
      engine.setTransformCallback(undefined);
      engine.dispose();
      engineRef.current = null;
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
        audioCtxRef.current = null;
        audioGainRef.current = null;
      }
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        selectIndex(activeIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        selectIndex(activeIndex - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((prev) => {
          const next = !prev;
          engineRef.current?.setPlaying(next);
          return next;
        });
      } else if (e.key === 'Escape') {
        setSelectedHotspot(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, selectIndex]);

  const handleTogglePlay = () => {
    setPlaying((prev) => {
      const next = !prev;
      engineRef.current?.setPlaying(next);
      return next;
    });
  };

  const handleResetView = () => {
    setCameraMode('drift');
    setMood('morning');
    setSteamPct(activeDish.defaultSteam);
    setPlaying(true);
    engineRef.current?.setCameraMode('drift');
    engineRef.current?.setMood('morning');
    engineRef.current?.setSteamAmount(activeDish.defaultSteam / 100);
    engineRef.current?.setPlaying(true);
    engineRef.current?.resetView();
  };

  const handleCameraMode = (mode: CameraMode) => {
    setCameraMode(mode);
    engineRef.current?.setCameraMode(mode);
  };

  const handleMood = (nextMood: LightingMood) => {
    setMood(nextMood);
    engineRef.current?.setMood(nextMood);
  };

  const handleSteamChange = (value: number) => {
    setSteamPct(value);
    engineRef.current?.setSteamAmount(value / 100);
  };

  const handleToggleSound = () => {
    setSoundOn((prev) => {
      const next = !prev;
      if (next) {
        try {
          if (!audioCtxRef.current) {
            const AudioCtor =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            const ctx = new AudioCtor();
            const bufferSize = ctx.sampleRate * 2;
            const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            let lastOut = 0;
            for (let i = 0; i < bufferSize; i++) {
              const white = Math.random() * 2 - 1;
              lastOut = (lastOut + 0.025 * white) / 1.025;
              data[i] = lastOut * 2.2;
            }
            const noise = ctx.createBufferSource();
            noise.buffer = buffer;
            noise.loop = true;

            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 950;
            filter.Q.value = 0.7;

            const gain = ctx.createGain();
            gain.gain.value = 0.001;

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);
            noise.start();

            audioCtxRef.current = ctx;
            audioGainRef.current = gain;
          }
          if (audioCtxRef.current.state === 'suspended') {
            void audioCtxRef.current.resume();
          }
          if (audioGainRef.current) {
            audioGainRef.current.gain.setTargetAtTime(0.055, audioCtxRef.current.currentTime, 0.25);
          }
        } catch {
          showToast('Browser audio is unavailable right now.', 'info');
          return false;
        }
      } else if (audioGainRef.current && audioCtxRef.current) {
        audioGainRef.current.gain.setTargetAtTime(0.0001, audioCtxRef.current.currentTime, 0.2);
      }
      return next;
    });
  };

  const handleAddToTray = () => {
    if (liveMenuItem) {
      if (!liveMenuItem.isAvailable) {
        showToast(`${liveMenuItem.name} is currently marked Sold Out.`, 'info');
        return;
      }
      addItem(liveMenuItem);
      showToast(`Added ${liveMenuItem.name} to your tray.`, 'success');
      openDrawer();
      return;
    }
    if (activeSeed) {
      addItem({ ...activeSeed, id: `preview-${activeDish.slug}` });
      showToast(`Added ${activeSeed.name} to your tray.`, 'success');
      openDrawer();
    }
  };

  const deckTheme = isEvening
    ? 'bg-[#1D1510] text-[#FAF6F0] border-[#FAF6F0]/15'
    : 'bg-[#FFFDF9] text-[#261C15] border-[#E5DACD]';

  const plaqueTheme = isEvening
    ? 'bg-[#241A14]/92 text-[#FAF6F0] border-[#FAF6F0]/15'
    : 'bg-[#FFFDF9]/94 text-[#261C15] border-[#E5DACD]';

  const mutedText = isEvening ? 'text-[#FAF6F0]/70' : 'text-[#6B5B4E]';

  return (
    <div
      className={`flex flex-col min-h-[calc(100vh-4rem)] w-full transition-colors duration-300 ${
        isEvening ? 'bg-[#17110D]' : 'bg-[#FAF6F0]'
      }`}
    >
      {/* Interactive Dish Viewport (Unobstructed — no floating bottom dock covering the dish) */}
      <section
        aria-label="Interactive real dish stage"
        className="relative w-full h-[clamp(360px,calc(100vh-15.5rem),640px)] overflow-hidden select-none bg-[#261C15]"
      >
        {/* Isolated WebGL canvas container */}
        <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Live Photo-Anchored Ingredient Hotspots */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {activeDish.hotspots.map((spot) => {
            const isSelected = selectedHotspot?.id === spot.id;
            return (
              <button
                key={`${activeDish.slug}-${spot.id}`}
                ref={(node) => {
                  hotspotElsRef.current[spot.id] = node;
                }}
                type="button"
                onClick={() => setSelectedHotspot(isSelected ? null : spot)}
                aria-label={`Inspect ${spot.name}`}
                className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium shadow-md transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#B8502F] border-[#FFFDF9] text-[#FFFDF9]'
                    : 'bg-[#261C15]/88 border-[#FFFDF9]/80 text-[#FFFDF9] hover:bg-[#B8502F] hover:border-[#FFFDF9]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#FFFDF9] shrink-0" />
                <span>{spot.name}</span>
              </button>
            );
          })}
        </div>

        {/* Left / Right Dish Arrows */}
        <button
          type="button"
          onClick={() => selectIndex(activeIndex - 1)}
          aria-label="Previous dish"
          className={`flex absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-10 w-10 h-10 items-center justify-center rounded-full border shadow-sm transition-colors cursor-pointer ${plaqueTheme} hover:bg-[#B8502F] hover:text-[#FFFDF9] hover:border-[#B8502F]`}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => selectIndex(activeIndex + 1)}
          aria-label="Next dish"
          className={`flex absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 w-10 h-10 items-center justify-center rounded-full border shadow-sm transition-colors cursor-pointer ${plaqueTheme} hover:bg-[#B8502F] hover:text-[#FFFDF9] hover:border-[#B8502F]`}
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Top-Left Title Plaque */}
        <div
          className={`pointer-events-none absolute top-4 left-4 sm:top-5 sm:left-6 z-10 max-w-[290px] sm:max-w-sm rounded-xl border px-4 py-2.5 shadow-sm ${plaqueTheme}`}
        >
          <p className="text-[11px] font-medium tracking-wide text-[#B8502F]">
            SSU Canteen · Real Dish Studio ({activeIndex + 1}/{STUDIO_DISHES.length})
          </p>
          <h1 className="font-display text-lg sm:text-xl font-semibold leading-tight mt-0.5">
            {activeDish.menuName}
          </h1>
          <p className={`text-[11px] leading-snug mt-0.5 ${mutedText}`}>
            Move cursor or drag to tilt · Click tags to inspect
          </p>
        </div>

        {/* Top-Right Selected Ingredient Card */}
        {selectedHotspot && (
          <div
            className={`absolute top-4 right-4 sm:top-5 sm:right-6 z-20 max-w-[270px] rounded-xl border p-4 shadow-md ${plaqueTheme}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium text-[#B8502F]">Ingredient Note</p>
                <h2 className="font-display text-lg font-semibold leading-snug mt-0.5">
                  {selectedHotspot.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHotspot(null)}
                aria-label="Close ingredient note"
                className={`p-1 rounded-md hover:bg-[#B8502F]/15 transition-colors cursor-pointer ${mutedText}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-xs leading-relaxed mt-2 ${mutedText}`}>{selectedHotspot.detail}</p>
          </div>
        )}

        {/* WebGL Context Lost Fallback */}
        {contextLost && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#FAF6F0]/96 p-6 text-center">
            <div className="max-w-sm space-y-3">
              {activeImageUrl && (
                <img
                  src={activeImageUrl}
                  alt={activeDish.menuName}
                  className="w-full aspect-[4/3] object-cover rounded-xl border border-[#E5DACD]"
                />
              )}
              <h2 className="font-display text-2xl font-semibold text-[#261C15]">
                Interactive view paused
              </h2>
              <p className="text-sm text-[#6B5B4E]">
                Graphics context was interrupted. Showing the studio photograph while the live
                motion view recovers.
              </p>
            </div>
          </div>
        )}

        {/* Subtle bottom motion progress hairline */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-1 bg-[#261C15]/30 z-10">
          <div
            ref={progressBarRef}
            className="h-full bg-[#B8502F]"
            style={{ width: '0%' }}
          />
        </div>
      </section>

      {/* Dedicated Controls Deck Directly UNDER the 3D Studio */}
      <section
        aria-label="Dish studio controls"
        className={`w-full border-t shadow-sm transition-colors duration-300 ${deckTheme}`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 space-y-3">
          {/* Row 1: Scrollable 11-dish Real Photo Filmstrip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {STUDIO_DISHES.map((dish, idx) => {
              const seed = getSeedForDish(dish.menuName);
              const thumbUrl = seed?.imageUrl ?? '';
              const active = idx === activeIndex;
              return (
                <button
                  key={dish.slug}
                  type="button"
                  onClick={() => selectIndex(idx)}
                  className={`flex items-center gap-2 pr-2.5 pl-1 py-1 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#B8502F] border-[#B8502F] text-[#FFFDF9]'
                      : isEvening
                        ? 'bg-[#261C15] border-[#FAF6F0]/12 text-[#FAF6F0]/80 hover:border-[#B8502F]/70'
                        : 'bg-[#FAF6F0] border-[#E5DACD] text-[#261C15] hover:border-[#B8502F]/60'
                  }`}
                >
                  {thumbUrl && (
                    <img
                      src={thumbUrl}
                      alt={dish.shortLabel}
                      className="w-11 h-8 rounded object-cover shrink-0"
                    />
                  )}
                  <span className="text-xs font-medium whitespace-nowrap">{dish.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Row 2: Motion, Steam, Camera, Mood, Toggles, Reset & Add to Tray */}
          <div
            className={`pt-2.5 border-t flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 ${
              isEvening ? 'border-[#FAF6F0]/12' : 'border-[#E5DACD]'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              {/* Play / Pause Motion */}
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-pressed={playing}
                title={playing ? 'Pause cinema motion (Space)' : 'Play cinema motion (Space)'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  playing
                    ? 'bg-[#B8502F] border-[#B8502F] text-[#FFFDF9]'
                    : isEvening
                      ? 'border-[#FAF6F0]/20 text-[#FAF6F0]/85 hover:bg-[#FAF6F0]/10'
                      : 'border-[#E5DACD] bg-[#FAF6F0] text-[#261C15] hover:bg-[#F2EAE0]'
                }`}
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{playing ? 'Motion On' : 'Paused'}</span>
                <span
                  ref={zoomReadoutRef}
                  className="font-mono text-[10px] opacity-85 tabular-nums ml-0.5"
                >
                  1.16×
                </span>
              </button>

              {/* Steam Slider */}
              <label className="flex items-center gap-2 text-xs min-w-[148px]">
                <Wind className={`w-3.5 h-3.5 shrink-0 ${mutedText}`} />
                <span className={`font-medium ${mutedText}`}>Steam</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={steamPct}
                  onChange={(e) => handleSteamChange(Number(e.target.value))}
                  className="w-20 sm:w-24 accent-[#B8502F] cursor-pointer"
                  aria-label="Steam intensity"
                />
                <span className="font-mono text-[11px] w-8 text-right tabular-nums">
                  {steamPct}%
                </span>
              </label>

              {/* Camera Modes */}
              <div className="flex items-center gap-1" role="group" aria-label="Camera framing">
                {(
                  [
                    ['drift', 'Drift'],
                    ['wide', 'Wide'],
                    ['closeup', 'Close'],
                    ['pan', 'Pan'],
                  ] as [CameraMode, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleCameraMode(key)}
                    aria-pressed={cameraMode === key}
                    className={`px-2.5 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      cameraMode === key
                        ? isEvening
                          ? 'bg-[#FAF6F0] text-[#261C15] border-[#FAF6F0] font-medium'
                          : 'bg-[#261C15] text-[#FAF6F0] border-[#261C15] font-medium'
                        : isEvening
                          ? 'border-[#FAF6F0]/15 text-[#FAF6F0]/75 hover:bg-[#FAF6F0]/10'
                          : 'border-[#E5DACD] text-[#6B5B4E] hover:bg-[#F2EAE0] hover:text-[#261C15]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Lighting Moods */}
              <div className="flex items-center gap-1" role="group" aria-label="Lighting mood">
                <Sun className={`w-3.5 h-3.5 mr-0.5 shrink-0 ${mutedText}`} />
                {(
                  [
                    ['morning', 'Morning'],
                    ['golden', 'Golden'],
                    ['evening', 'Evening'],
                  ] as [LightingMood, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleMood(key)}
                    aria-pressed={mood === key}
                    className={`px-2.5 py-1.5 text-xs rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      mood === key
                        ? isEvening
                          ? 'bg-[#FAF6F0] text-[#261C15] font-medium'
                          : 'bg-[#261C15] text-[#FAF6F0] font-medium'
                        : isEvening
                          ? 'text-[#FAF6F0]/70 hover:text-[#FAF6F0]'
                          : 'text-[#6B5B4E] hover:text-[#261C15]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Hotspots / Sound / Reset */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowHotspots((prev) => !prev)}
                  aria-pressed={showHotspots}
                  title="Toggle ingredient hotspots"
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                    showHotspots
                      ? 'bg-[#B8502F]/15 border-[#B8502F]/45 text-[#B8502F]'
                      : isEvening
                        ? 'border-[#FAF6F0]/15 text-[#FAF6F0]/65'
                        : 'border-[#E5DACD] text-[#6B5B4E]'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tags</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleSound}
                  aria-pressed={soundOn}
                  title="Toggle gentle steam sound"
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    soundOn
                      ? 'bg-[#B8502F]/15 border-[#B8502F]/45 text-[#B8502F]'
                      : isEvening
                        ? 'border-[#FAF6F0]/15 text-[#FAF6F0]/65'
                        : 'border-[#E5DACD] text-[#6B5B4E]'
                  }`}
                >
                  {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  title="Reset view, motion, and lighting"
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    isEvening
                      ? 'border-[#FAF6F0]/15 text-[#FAF6F0]/75 hover:bg-[#FAF6F0]/10'
                      : 'border-[#E5DACD] text-[#6B5B4E] hover:bg-[#F2EAE0] hover:text-[#261C15]'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Direct Add to Tray */}
            <button
              type="button"
              onClick={handleAddToTray}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums">Add to Tray · {formatInr(displayPrice)}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
