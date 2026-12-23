import { useState } from 'react';
import { Coffee, Flame, Package, Sunrise, Utensils } from 'lucide-react';
import type { MenuCategory } from '../types';

interface DishImageProps {
  src: string;
  alt: string;
  category: MenuCategory;
  className?: string;
}

function getCategoryVisual(category: MenuCategory) {
  switch (category) {
    case 'Beverages':
      return {
        Icon: Coffee,
        bg: 'from-[#EFE3D2] via-[#F7EFE4] to-[#E6D4BC]',
        label: 'Freshly Brewed',
      };
    case 'Breakfast':
      return {
        Icon: Sunrise,
        bg: 'from-[#F3E5D0] via-[#FAF2E5] to-[#E8D0B5]',
        label: 'Morning Kitchen',
      };
    case 'Snacks':
      return {
        Icon: Flame,
        bg: 'from-[#F1DFCE] via-[#F9EFE4] to-[#E4C9B3]',
        label: 'Served Hot',
      };
    case 'Combos':
      return {
        Icon: Package,
        bg: 'from-[#EDE2D4] via-[#F6EFE6] to-[#DFCDBA]',
        label: 'Campus Combo',
      };
    default:
      return {
        Icon: Utensils,
        bg: 'from-[#EFE4D7] via-[#F7F0E7] to-[#E2D0BC]',
        label: 'Kitchen Special',
      };
  }
}

export function DishImage({ src, alt, category, className = '' }: DishImageProps) {
  const [failed, setFailed] = useState(false);
  const { Icon, bg, label } = getCategoryVisual(category);

  if (!src || failed) {
    return (
      <div
        className={`relative aspect-[4/3] w-full bg-gradient-to-br ${bg} flex flex-col items-center justify-center p-6 text-center select-none overflow-hidden ${className}`}
      >
        <div className="w-12 h-12 rounded-full border border-[#B8502F]/25 bg-[#FFFDF9]/70 flex items-center justify-center text-[#B8502F] mb-3">
          <Icon className="w-5 h-5" />
        </div>
        <span className="font-display text-lg font-medium text-[#261C15] leading-snug line-clamp-2 max-w-[18ch]">
          {alt}
        </span>
        <span className="mt-1.5 text-xs text-[#6B5B4E]">{label}</span>
      </div>
    );
  }

  return (
    <div className={`relative aspect-[4/3] w-full bg-[#F2EAE0] overflow-hidden ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
