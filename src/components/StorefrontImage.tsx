import { useState } from 'react';
import { Coffee, Pill, Store, UtensilsCrossed } from 'lucide-react';
import type { StoreCategory } from '../types/tvarita';

interface StorefrontImageProps {
  src?: string;
  alt: string;
  category: StoreCategory;
  storeName: string;
  className?: string;
  withScrim?: boolean;
}

const CATEGORY_ICON_MAP = {
  kirana_grocery: Store,
  restaurant_tiffin: UtensilsCrossed,
  cafe_bakery: Coffee,
  pharmacy: Pill,
};

export function StorefrontImage({
  src,
  alt,
  category,
  storeName,
  className = 'h-44 w-full',
  withScrim = false,
}: StorefrontImageProps) {
  const [failed, setFailed] = useState(false);
  const Icon = CATEGORY_ICON_MAP[category] || Store;

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-slate-100 flex flex-col items-center justify-center border-b border-slate-200 ${className}`}
      >
        <div className="flex flex-col items-center gap-2 px-4 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-600 shadow-xs">
            <Icon className="h-5 w-5" />
          </div>
          <span className="text-xs font-medium text-slate-600 truncate max-w-[200px]">
            {storeName}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
      {withScrim && (
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
