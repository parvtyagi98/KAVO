import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronDown,
  Globe,
  LogOut,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useTvarita } from '../context/TvaritaContext';
import {
  CURRENCIES,
  getCityPreset,
  getCountryProfile,
  getLanguageByCode,
  LANGUAGE_REGION_LABELS,
  LANGUAGES,
} from '../lib/localization';
import type { LanguageRegion } from '../types/tvarita';

const REGION_ORDER: LanguageRegion[] = [
  'indian_south_asian',
  'americas_europe',
  'middle_east_africa',
  'east_southeast_asia',
];

export function TopHeader() {
  const {
    language,
    setLanguage,
    currencyOverride,
    activeCityId,
    session,
    activeSellerStore,
    activeCustomer,
    setSellerTab,
    setCustomerLocationModalOpen,
    switchRole,
    resetDemo,
    signOut,
  } = useTvarita();

  const [langOpen, setLangOpen] = useState(false);
  const [langSearch, setLangSearch] = useState('');
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentLang = getLanguageByCode(language);
  const activeCity = getCityPreset(activeCityId);

  const isSeller = session.authenticated && session.activeRole === 'seller';

  const identity = useMemo(() => {
    if (isSeller && activeSellerStore) {
      const code = currencyOverride || activeSellerStore.currencyCode;
      const cur = CURRENCIES[code] || CURRENCIES.INR;
      return {
        name: activeSellerStore.storeName,
        subtitle: `${activeSellerStore.city} · ${cur.code} ${cur.symbol}`,
      };
    }
    const cityLabel = activeCustomer?.city || activeCity.city;
    const countryCode = activeCustomer?.countryCode || activeCity.countryCode;
    const defaultCur = getCountryProfile(countryCode).currencyCode;
    const code = currencyOverride || activeCustomer?.preferredCurrency || defaultCur;
    const cur = CURRENCIES[code] || CURRENCIES.INR;
    return {
      name: activeCustomer?.fullName || 'KAVO',
      subtitle: `${cityLabel} · ${cur.code} ${cur.symbol}`,
    };
  }, [isSeller, activeSellerStore, activeCustomer, activeCity, currencyOverride]);

  const filteredLanguages = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return LANGUAGES;
    return LANGUAGES.filter(
      (l) =>
        l.englishName.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [langSearch]);

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Element 1: App Logo + Active User/Store Name with subtle City & Currency subtitle */}
        <button
          type="button"
          onClick={() => {
            if (isSeller) {
              setSellerTab('settings_guardrails');
            } else {
              setCustomerLocationModalOpen(true);
            }
          }}
          title={isSeller ? 'Open Store Settings' : 'Edit Location, Currency & Speaking Language'}
          className="flex items-center gap-3 min-w-0 text-left group"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 font-mono text-xs font-bold text-white">
            KV
          </div>
          <div className="min-w-0">
            <div className="truncate max-w-[180px] sm:max-w-[260px] text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
              {identity.name}
            </div>
            <div className="truncate text-xs text-slate-500 num-tabular">
              {identity.subtitle}
            </div>
          </div>
        </button>

        {/* Right Controls: Elements 2, 3, 4 ONLY */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Element 2: Compact Language Dropdown */}
          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              aria-label="Select language"
            >
              <Globe className="h-3.5 w-3.5 text-blue-600 shrink-0" />
              <span className="max-w-[88px] truncate">{currentLang.nativeName}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            </button>

            {langOpen && (
              <div className="absolute end-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
                <div className="p-3 border-b border-slate-100">
                  <div className="relative">
                    <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={langSearch}
                      onChange={(e) => setLangSearch(e.target.value)}
                      placeholder="Search 42 languages…"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 ps-9 pe-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div className="max-h-80 overflow-y-auto p-2.5 space-y-3">
                  {REGION_ORDER.map((region) => {
                    const items = filteredLanguages.filter((l) => l.region === region);
                    if (items.length === 0) return null;
                    return (
                      <div key={region}>
                        <div className="px-2 pb-1 text-[11px] font-semibold text-slate-400">
                          {LANGUAGE_REGION_LABELS[region]}
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {items.map((lang) => {
                            const active = lang.code === language;
                            return (
                              <button
                                key={lang.code}
                                type="button"
                                onClick={() => {
                                  setLanguage(lang.code);
                                  setLangOpen(false);
                                  setLangSearch('');
                                }}
                                className={`flex flex-col items-start rounded-lg px-2.5 py-1.5 text-start transition-colors ${
                                  active
                                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                    : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                                }`}
                              >
                                <span className="text-xs font-semibold leading-tight truncate w-full">
                                  {lang.nativeName}
                                </span>
                                <span className="text-[11px] text-slate-500 truncate w-full">
                                  {lang.englishName}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Element 3: Clean Switch to Seller / Customer Button */}
          <button
            type="button"
            onClick={() => switchRole(isSeller ? 'customer' : 'seller')}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 text-xs font-semibold text-slate-900 transition-colors whitespace-nowrap"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-blue-600 shrink-0" />
            <span className="hidden sm:inline">
              {isSeller ? 'Switch to Customer' : 'Switch to Seller'}
            </span>
            <span className="sm:hidden">{isSeller ? 'Customer' : 'Seller'}</span>
          </button>

          {/* Subtle One-Click Reset Demo Button */}
          <button
            type="button"
            onClick={resetDemo}
            aria-label="Reset Demo"
            title="Clear cached session and reload clean demo data"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Reset Demo</span>
          </button>

          {/* Element 4: Sign Out Icon Button */}
          <button
            type="button"
            onClick={signOut}
            aria-label="Sign Out"
            title="Sign Out"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
