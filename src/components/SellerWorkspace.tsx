import React, { useEffect, useMemo, useState } from 'react';
import {
  Boxes,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileSpreadsheet,
  KeyRound,
  Languages,
  Package,
  Plus,
  Settings,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useTvarita } from '../context/TvaritaContext';
import type { FulfillmentMode, MenuItem, SellerTab } from '../types/tvarita';
import {
  CITY_PRESETS,
  COUNTRY_PROFILES,
  CURRENCIES,
  formatCurrency,
  getCountryProfile,
  getLanguageByCode,
  LANGUAGES,
  translateItemNameToLang,
  translateOrderForSellerLanguage,
} from '../lib/localization';
import { compressImageFile } from '../lib/imageUtils';
import { KhataLedgerView } from './KhataLedgerView';
import { StorefrontImage } from './StorefrontImage';
import { StoreGuardrailsHub } from './StoreGuardrailsHub';
import { AutoFileStockModal } from './AutoFileStockModal';
import { SellerStockView } from './SellerStockView';

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function SellerWorkspace() {
  const {
    sellerTab,
    setSellerTab,
    activeSellerStore,
    orders,
    khataAccounts,
    paymentNotifications,
    dismissPaymentBanner,
    markStorePaymentsSeen,
    language,
    updateMerchantStore,
    acceptOrderManual,
    fastForwardOrderPrep,
    confirmOrderPickup,
    setActiveCityId,
    setLanguage,
  } = useTvarita();

  // Orders tab state
  const [selectedPrepMins, setSelectedPrepMins] = useState<Record<string, number>>({});
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [pinFeedback, setPinFeedback] = useState<Record<string, { ok: boolean; msg: string }>>({});
  const [expandedOriginal, setExpandedOriginal] = useState<Record<string, boolean>>({});

  // Store settings state
  const [storeName, setStoreName] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [countryCode, setCountryCode] = useState('IN');
  const [currencyCode, setCurrencyCode] = useState('INR');
  const [defaultLanguage, setDefaultLanguage] = useState('en');
  const [fulfillmentMode, setFulfillmentMode] = useState<FulfillmentMode>('inventory_autopilot');
  const [defaultPrepMinutes, setDefaultPrepMinutes] = useState(5);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  // Auto-File Stock Modal
  const [autoFileOpen, setAutoFileOpen] = useState(false);

  // Add new menu item
  const [newItemName, setNewItemName] = useState('');
  const [newItemHsn, setNewItemHsn] = useState('');
  const [newItemUnit, setNewItemUnit] = useState('500g');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemStock, setNewItemStock] = useState('25');

  useEffect(() => {
    if (!activeSellerStore) return;
    setStoreName(activeSellerStore.storeName);
    setNeighborhood(activeSellerStore.neighborhood);
    setCity(activeSellerStore.city);
    setCountryCode(activeSellerStore.countryCode);
    setCurrencyCode(activeSellerStore.currencyCode);
    setDefaultLanguage(activeSellerStore.defaultLanguage);
    setFulfillmentMode(activeSellerStore.fulfillmentMode);
    setDefaultPrepMinutes(activeSellerStore.defaultPrepMinutes);
  }, [activeSellerStore]);

  const storeOrders = useMemo(() => {
    if (!activeSellerStore) return [];
    return orders.filter((o) => o.merchantId === activeSellerStore.id);
  }, [orders, activeSellerStore]);

  const storeKhatas = useMemo(() => {
    if (!activeSellerStore) return [];
    return khataAccounts.filter((k) => k.merchantId === activeSellerStore.id);
  }, [khataAccounts, activeSellerStore]);

  const storePayments = useMemo(() => {
    if (!activeSellerStore) return [];
    return paymentNotifications.filter((p) => p.merchantId === activeSellerStore.id);
  }, [paymentNotifications, activeSellerStore]);

  useEffect(() => {
    if (sellerTab === 'khata' && activeSellerStore) {
      markStorePaymentsSeen(activeSellerStore.id);
    }
  }, [sellerTab, activeSellerStore?.id, storePayments.length]);

  if (!activeSellerStore) return null;

  const activeOrderCount = storeOrders.filter((o) => o.status !== 'picked_up').length;
  const lowStockCount = activeSellerStore.menu.filter((item) => item.stockQty < 10).length;
  const pendingCashCount = storeKhatas.filter((k) => Boolean(k.pendingCashRequest)).length;
  const unreadPaymentsCount = storePayments.filter((p) => !p.seenInKhata).length;
  const activePaymentBanner = storePayments.find((p) => !p.dismissedBanner) || null;
  const khataBadgeCount = pendingCashCount + unreadPaymentsCount;

  // Honor the Seller's selected header language or store default language for order display
  const sellerDisplayLang =
    language && language !== 'en' ? language : activeSellerStore.defaultLanguage || 'en';
  const sellerLangMeta = getLanguageByCode(sellerDisplayLang);

  const navTabs: {
    id: SellerTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    badgeDanger?: boolean;
    badgeSuccess?: boolean;
  }[] = [
    {
      id: 'orders',
      label: 'Orders',
      icon: <Package className="h-4 w-4" />,
      badge: activeOrderCount > 0 ? activeOrderCount : undefined,
    },
    {
      id: 'stock',
      label: 'Stock',
      icon: <Boxes className="h-4 w-4" />,
      badge: lowStockCount > 0 ? lowStockCount : undefined,
      badgeDanger: lowStockCount > 0,
    },
    {
      id: 'khata',
      label: 'Ledger',
      icon: <Users className="h-4 w-4" />,
      badge: khataBadgeCount > 0 ? khataBadgeCount : undefined,
      badgeSuccess: unreadPaymentsCount > 0,
    },
    {
      id: 'settings_guardrails',
      label: 'Settings & AI',
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  const handleCountryChange = (newCountry: string) => {
    setCountryCode(newCountry);
    const profile = getCountryProfile(newCountry);
    setCurrencyCode(profile.currencyCode);
    const preset = CITY_PRESETS.find((c) => c.countryCode === newCountry);
    if (preset) {
      setCity(preset.city);
      setNeighborhood(preset.neighborhood);
    }
  };

  const handleSaveStoreSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedCity = CITY_PRESETS.find(
      (c) => c.city.toLowerCase() === city.trim().toLowerCase() || c.countryCode === countryCode
    );
    const nextCityId = matchedCity?.id || activeSellerStore.cityId;
    const countryProfile = getCountryProfile(countryCode);

    updateMerchantStore(activeSellerStore.id, (prev) => ({
      ...prev,
      storeName: storeName.trim() || prev.storeName,
      neighborhood: neighborhood.trim() || prev.neighborhood,
      city: city.trim() || prev.city,
      cityId: nextCityId,
      countryCode,
      currencyCode,
      defaultLanguage,
      fulfillmentMode,
      defaultPrepMinutes: Math.max(1, Number(defaultPrepMinutes) || 5),
      enabledRails: countryProfile.autopayRails,
    }));
    setActiveCityId(nextCityId);
    setLanguage(defaultLanguage);
    setSettingsSavedMsg('Store settings saved.');
    window.setTimeout(() => setSettingsSavedMsg(null), 3000);
  };

  const handleStorePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 900, 0.78);
      updateMerchantStore(activeSellerStore.id, (prev) => ({
        ...prev,
        storefrontPhotoUrl: dataUrl,
      }));
      setSettingsSavedMsg('Store photo updated.');
      window.setTimeout(() => setSettingsSavedMsg(null), 2500);
    } catch {
      // ignore invalid image
    }
  };

  const handleMenuItemPhotoUpload = async (
    itemId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 480, 0.78);
      updateMerchantStore(activeSellerStore.id, (prev) => ({
        ...prev,
        menu: prev.menu.map((mi) => (mi.id === itemId ? { ...mi, photoUrl: dataUrl } : mi)),
      }));
    } catch {
      // ignore invalid file
    }
  };

  const handleAddMenuItem = (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = parseFloat(newItemPrice);
    if (!newItemName.trim() || isNaN(priceNum) || priceNum <= 0) return;

    const cleanHsn = newItemHsn.replace(/\D/g, '').slice(0, 8) || '21069099';
    const created: MenuItem = {
      id: `item-${Date.now().toString(36)}`,
      name: newItemName.trim(),
      hsnCode: cleanHsn,
      taxPercent: 5,
      localAliases: [newItemName.trim().toLowerCase(), cleanHsn],
      unit: newItemUnit.trim() || '1 unit',
      price: priceNum,
      prepMinutes: fulfillmentMode === 'inventory_autopilot' ? 3 : defaultPrepMinutes,
      stockQty: Math.max(0, parseInt(newItemStock, 10) || 20),
      perishable: false,
    };

    updateMerchantStore(activeSellerStore.id, (prev) => ({
      ...prev,
      menu: [created, ...prev.menu],
    }));

    setNewItemName('');
    setNewItemHsn('');
    setNewItemPrice('');
  };

  const handleUpdateMenuItem = (itemId: string, patch: Partial<MenuItem>) => {
    updateMerchantStore(activeSellerStore.id, (prev) => ({
      ...prev,
      menu: prev.menu.map((mi) => (mi.id === itemId ? { ...mi, ...patch } : mi)),
    }));
  };

  const handleDeleteMenuItem = (itemId: string) => {
    updateMerchantStore(activeSellerStore.id, (prev) => ({
      ...prev,
      menu: prev.menu.filter((mi) => mi.id !== itemId),
    }));
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC]">
      {/* 4 Clean Seller Top Tabs */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-2 overflow-x-auto px-4 sm:px-6">
          {navTabs.map((tab) => {
            const active = sellerTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSellerTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 num-tabular text-[11px] font-bold ${
                      tab.badgeDanger
                        ? 'bg-rose-600 text-white'
                        : tab.badgeSuccess
                          ? 'bg-emerald-600 text-white'
                          : active
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Canvas (max-w-5xl, generous gap-6) */}
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {/* PROMINENT SELLER "PAYMENT RECEIVED" EMERALD ALERT BANNER */}
        {activePaymentBanner && (
          <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between shadow-sm">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-emerald-950">Payment Received</span>
                  <span className="inline-flex items-center rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                    {activePaymentBanner.method}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm text-emerald-900">
                  <span className="font-semibold">{activePaymentBanner.customerName}</span>
                  <span className="text-emerald-700">·</span>
                  <span className="num-tabular font-semibold text-emerald-800">
                    {activePaymentBanner.ledgerId}
                  </span>
                </div>
                <div className="mt-1 text-xs font-medium text-emerald-800">
                  Remaining Ledger Balance:{' '}
                  <strong className="num-tabular text-emerald-950">
                    {formatCurrency(
                      activePaymentBanner.remainingBalance,
                      activePaymentBanner.currencyCode
                    )}
                  </strong>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <div className="text-left sm:text-right">
                <div className="text-[11px] font-semibold text-emerald-700">Amount Paid</div>
                <div className="num-tabular text-2xl font-extrabold text-emerald-700">
                  {formatCurrency(
                    activePaymentBanner.amountPaid,
                    activePaymentBanner.currencyCode
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {sellerTab !== 'khata' && (
                  <button
                    type="button"
                    onClick={() => setSellerTab('khata')}
                    className="rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100/60 transition-colors"
                  >
                    View Ledger
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismissPaymentBanner(activePaymentBanner.id)}
                  aria-label="Dismiss payment alert"
                  className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-950"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
        {/* ================================================================ */}
        {/* TAB 1: ORDERS (NATIVE LANGUAGE + ENGLISH ITEM NAMES, 1-TAP POS)  */}
        {/* ================================================================ */}
        {sellerTab === 'orders' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Orders</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Showing items in {sellerLangMeta.englishName} ({sellerLangMeta.nativeName}) with English item names.
                </p>
              </div>
              <div className="text-sm font-medium text-slate-500">
                {activeOrderCount} active · {storeOrders.length} total
              </div>
            </div>

            {storeOrders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                <Package className="mx-auto h-10 w-10 text-slate-300" />
                <h2 className="mt-3 text-base font-bold text-slate-900">No incoming orders yet</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Switch to Customer view to place a voice or cart order and see it appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {storeOrders.map((order) => {
                  const customerLangCode = order.orderLanguage || 'en';
                  const translated = translateOrderForSellerLanguage(
                    order.items,
                    order.checkoutMode,
                    customerLangCode,
                    sellerDisplayLang,
                    order.customerNote
                  );
                  const isExpanded = Boolean(expandedOriginal[order.id]);
                  const chosenPrep = selectedPrepMins[order.id] ?? 10;
                  const feedback = pinFeedback[order.id];

                  const paymentLabel =
                    order.checkoutMode === 'buy_once'
                      ? 'Buy Once'
                      : order.checkoutMode === 'ledger_biweekly'
                        ? 'Biweekly Ledger'
                        : 'Weekly Ledger';

                  return (
                    <div
                      key={order.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm gap-5"
                    >
                      <div className="space-y-4">
                        {/* Header: Customer Name, Payment Type, Total */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h2 className="truncate text-lg font-bold text-slate-900">
                              {order.customerName}
                            </h2>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span className="num-tabular font-semibold text-slate-700">
                                {order.id}
                              </span>
                              <span>·</span>
                              <span
                                className={`font-semibold ${
                                  order.checkoutMode === 'buy_once'
                                    ? 'text-emerald-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {paymentLabel}
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="num-tabular text-xl font-bold text-slate-900">
                              {formatCurrency(order.total, order.currencyCode)}
                            </div>
                            <div className="text-xs text-slate-400">
                              {order.status === 'received'
                                ? 'New Order'
                                : order.status === 'accepted'
                                  ? 'Preparing'
                                  : order.status === 'ready_for_pickup'
                                    ? 'Ready'
                                    : 'Completed'}
                            </div>
                          </div>
                        </div>

                        {/* Explicit Translation Tag + Optional "View Original" Toggle */}
                        {(() => {
                          const sourceLangLabel =
                            (order.detectedLanguage || '').trim() || translated.sourceLangName;
                          return (
                            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 font-medium text-blue-700">
                                  <Languages className="h-3.5 w-3.5 shrink-0" />
                                  <span>
                                    Translated from {sourceLangLabel} → {sellerLangMeta.englishName}
                                  </span>
                                </span>
                                {order.voiceTranscriptNative && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedOriginal((prev) => ({
                                        ...prev,
                                        [order.id]: !prev[order.id],
                                      }))
                                    }
                                    className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900"
                                  >
                                    <span>{isExpanded ? 'Hide Original' : 'View Original'}</span>
                                    {isExpanded ? (
                                      <ChevronUp className="h-3.5 w-3.5" />
                                    ) : (
                                      <ChevronDown className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                )}
                              </div>

                              {isExpanded && order.voiceTranscriptNative && (
                                <p className="mt-2 border-t border-slate-200 pt-2 text-slate-700">
                                  “{order.voiceTranscriptNative}”
                                </p>
                              )}
                            </div>
                          );
                        })()}

                        {/* MANDATORY BILINGUAL ITEM LIST (Seller Native Script Prominently + English Directly Below) */}
                        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-4">
                          {translated.translatedItems.map((item) => {
                            const rawLine = order.items.find((orig) => orig.itemId === item.itemId);
                            const englishName = (rawLine?.englishName || item.originalName).trim();
                            const nativeName =
                              order.sellerLanguageCode === sellerDisplayLang &&
                              rawLine?.nativeName &&
                              rawLine.nativeName.trim()
                                ? rawLine.nativeName.trim()
                                : translateItemNameToLang(englishName, sellerDisplayLang);
                            const showBilingual = sellerDisplayLang !== 'en';
                            const englishLine = `${englishName} (${item.originalUnit})`;
                            return (
                              <div
                                key={item.itemId}
                                className="flex items-start justify-between gap-3 py-3"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-slate-900">
                                    <span className="num-tabular text-blue-700">
                                      {item.quantity}×
                                    </span>{' '}
                                    {showBilingual ? (
                                      <>
                                        {nativeName}{' '}
                                        <span className="font-normal text-slate-500">
                                          · {item.translatedUnit}
                                        </span>
                                      </>
                                    ) : (
                                      englishLine
                                    )}
                                  </div>
                                  {showBilingual && (
                                    <div className="mt-0.5 text-xs text-slate-500">
                                      {englishLine}
                                    </div>
                                  )}
                                </div>
                                <span className="shrink-0 num-tabular text-sm font-semibold text-slate-900">
                                  {formatCurrency(item.lineTotal, order.currencyCode)}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        {(order.aiTranslatedNote || translated.translatedNote) && (
                          <p className="text-xs text-slate-600">
                            Note: {order.aiTranslatedNote || translated.translatedNote}
                          </p>
                        )}
                      </div>

                      {/* ONLY ONE PRIMARY ACTION PER STATE */}
                      <div className="border-t border-slate-100 pt-4">
                        {/* STATE 1: NEW ORDER -> Prep Time Pills (5m, 10m, 15m) + ONE Big Confirm Order Button (NO PIN) */}
                        {order.status === 'received' && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-600">Prep time</span>
                              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                                {[5, 10, 15].map((mins) => (
                                  <button
                                    key={mins}
                                    type="button"
                                    onClick={() =>
                                      setSelectedPrepMins((prev) => ({
                                        ...prev,
                                        [order.id]: mins,
                                      }))
                                    }
                                    className={`rounded-lg px-3 py-1 num-tabular text-xs font-semibold transition-colors ${
                                      chosenPrep === mins
                                        ? 'bg-white text-slate-900 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                  >
                                    {mins}m
                                  </button>
                                ))}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => acceptOrderManual(order.id, chosenPrep)}
                              className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
                            >
                              Confirm Order ({chosenPrep}m)
                            </button>
                          </div>
                        )}

                        {/* STATE 2: CONFIRMED / READY -> Live Timer + 4-Digit Pickup PIN Input ("Fill PIN") + ONE Big Complete Pickup Button */}
                        {(order.status === 'accepted' || order.status === 'ready_for_pickup') && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                                <Clock className="h-4 w-4 text-blue-600" />
                                {order.status === 'accepted' ? (
                                  <>
                                    Timer:{' '}
                                    <span className="num-tabular text-blue-700 font-bold">
                                      {formatCountdown(order.prepSecondsRemaining)}
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-emerald-700">Ready for Pickup</span>
                                )}
                              </span>

                              <div className="flex items-center gap-3">
                                {order.status === 'accepted' && (
                                  <button
                                    type="button"
                                    onClick={() => fastForwardOrderPrep(order.id)}
                                    className="font-semibold text-slate-500 hover:text-blue-600"
                                  >
                                    Fast-Forward
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPinInputs((prev) => ({
                                      ...prev,
                                      [order.id]: order.pickupPin,
                                    }))
                                  }
                                  className="font-semibold text-blue-600 hover:underline"
                                >
                                  Fill PIN
                                </button>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <div className="relative w-32 shrink-0">
                                <KeyRound className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                  type="text"
                                  maxLength={4}
                                  value={pinInputs[order.id] || ''}
                                  onChange={(e) =>
                                    setPinInputs((prev) => ({
                                      ...prev,
                                      [order.id]: e.target.value.replace(/\D/g, ''),
                                    }))
                                  }
                                  placeholder="PIN"
                                  aria-label="4-digit Pickup PIN"
                                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 ps-9 pe-3 num-tabular text-sm font-bold tracking-widest text-slate-900 focus:border-blue-500 focus:outline-none"
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  const entered = (pinInputs[order.id] || '').trim();
                                  const res = confirmOrderPickup(order.id, entered);
                                  setPinFeedback((prev) => ({
                                    ...prev,
                                    [order.id]: res.ok
                                      ? { ok: true, msg: 'Pickup completed & ledgers synced.' }
                                      : { ok: false, msg: res.error || 'Invalid PIN' },
                                  }));
                                }}
                                className="flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
                              >
                                Complete Pickup
                              </button>
                            </div>

                            {feedback && (
                              <p
                                className={`text-xs font-medium ${
                                  feedback.ok ? 'text-emerald-700' : 'text-rose-600'
                                }`}
                              >
                                {feedback.msg}
                              </p>
                            )}
                          </div>
                        )}

                        {/* STATE 3: COMPLETED */}
                        {order.status === 'picked_up' && (
                          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Picked Up &amp; Synced · PIN {order.pickupPin}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: STOCK (STRICTLY READ-ONLY 4-COLUMN LIST)                  */}
        {/* ================================================================ */}
        {sellerTab === 'stock' && <SellerStockView />}

        {/* ================================================================ */}
        {/* TAB 3: KHATA (RECURRING KHT-XXX CUSTOMERS & SIDE DRAWER)         */}
        {/* ================================================================ */}
        {sellerTab === 'khata' && <KhataLedgerView />}

        {/* ================================================================ */}
        {/* TAB 4: SETTINGS & AI (STORE, MENU, AUTO-FILE STOCK, EVALS)       */}
        {/* ================================================================ */}
        {sellerTab === 'settings_guardrails' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings &amp; AI</h1>
              <p className="mt-1 text-sm text-slate-500">
                Edit your store profile, currency, catalog &amp; Photo/PDF stock filing, or run demo scenarios and safety evaluations.
              </p>
            </div>

            <StoreGuardrailsHub
              settingsContent={
                <>
                  {settingsSavedMsg && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {settingsSavedMsg}
                    </div>
                  )}

                  {/* Store Profile, Location & Currency */}
                  <form
                    onSubmit={handleSaveStoreSettings}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                      <div className="flex items-center gap-4">
                        <div className="h-14 w-20 overflow-hidden rounded-xl border border-slate-200">
                          <StorefrontImage
                            src={activeSellerStore.storefrontPhotoUrl}
                            alt={activeSellerStore.storeName}
                            storeName={activeSellerStore.storeName}
                            category={activeSellerStore.category}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div>
                          <h2 className="text-base font-bold text-slate-900">
                            Store Profile, Location &amp; Currency
                          </h2>
                          <p className="text-xs text-slate-500">
                            Tax rules and Autopay rails match your selected country.
                          </p>
                        </div>
                      </div>

                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                        <Upload className="h-3.5 w-3.5 text-blue-600" />
                        Change Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleStorePhotoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Store Name
                        </label>
                        <input
                          type="text"
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Neighborhood
                        </label>
                        <input
                          type="text"
                          value={neighborhood}
                          onChange={(e) => setNeighborhood(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">City</label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Country
                        </label>
                        <select
                          value={countryCode}
                          onChange={(e) => handleCountryChange(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900"
                        >
                          {Object.values(COUNTRY_PROFILES).map((cp) => (
                            <option key={cp.countryCode} value={cp.countryCode}>
                              {cp.countryName} ({cp.currencyCode})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Currency
                        </label>
                        <select
                          value={currencyCode}
                          onChange={(e) => setCurrencyCode(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 num-tabular text-sm text-slate-900"
                        >
                          {Object.values(CURRENCIES).map((cur) => (
                            <option key={cur.code} value={cur.code}>
                              {cur.code} ({cur.symbol}) — {cur.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Store Language
                        </label>
                        <select
                          value={defaultLanguage}
                          onChange={(e) => setDefaultLanguage(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900"
                        >
                          {LANGUAGES.map((l) => (
                            <option key={l.code} value={l.code}>
                              {l.englishName} ({l.nativeName})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setFulfillmentMode('inventory_autopilot')}
                        className={`rounded-xl border p-4 text-left transition ${
                          fulfillmentMode === 'inventory_autopilot'
                            ? 'border-blue-600 bg-blue-50/50'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-sm font-bold text-slate-900">
                          Auto-Accept with Stock
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Best for Kirana &amp; Pharmacies — in-stock orders confirm automatically.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFulfillmentMode('made_to_order')}
                        className={`rounded-xl border p-4 text-left transition ${
                          fulfillmentMode === 'made_to_order'
                            ? 'border-blue-600 bg-blue-50/50'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-sm font-bold text-slate-900">Manual Prep Time</div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Best for Restaurants &amp; Cafes — tap 5m, 10m, or 15m per order.
                        </p>
                      </button>
                    </div>

                    <div className="flex justify-end border-t border-slate-100 pt-4">
                      <button
                        type="submit"
                        className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                      >
                        Save Store Settings
                      </button>
                    </div>
                  </form>

                  {/* Menu & Stock Editor + Auto-File Stock (Photo/PDF + HSN) */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          Menu &amp; Stock Editor ({activeSellerStore.menu.length})
                        </h2>
                        <p className="text-xs text-slate-500">
                          Edit HSN codes, prices, and stock counts, or auto-file supplier bill photos &amp; PDFs.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAutoFileOpen(true)}
                        className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <FileSpreadsheet className="h-4 w-4" />
                        <span>Auto-File Stock (Photo / PDF)</span>
                      </button>
                    </div>

                    {/* Quick Add Item */}
                    <form
                      onSubmit={handleAddMenuItem}
                      className="grid grid-cols-1 gap-2.5 rounded-xl bg-slate-50 p-3.5 sm:grid-cols-12"
                    >
                      <input
                        type="text"
                        value={newItemName}
                        onChange={(e) => setNewItemName(e.target.value)}
                        placeholder="Item name"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 sm:col-span-3"
                      />
                      <input
                        type="text"
                        value={newItemHsn}
                        onChange={(e) => setNewItemHsn(e.target.value.replace(/\D/g, '').slice(0, 8))}
                        placeholder="HSN Code"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 num-tabular text-sm text-slate-900 sm:col-span-2"
                      />
                      <input
                        type="text"
                        value={newItemUnit}
                        onChange={(e) => setNewItemUnit(e.target.value)}
                        placeholder="Unit"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 sm:col-span-2"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={newItemPrice}
                        onChange={(e) => setNewItemPrice(e.target.value)}
                        placeholder={`Price (${activeSellerStore.currencyCode})`}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 num-tabular text-sm text-slate-900 sm:col-span-2"
                      />
                      <input
                        type="number"
                        value={newItemStock}
                        onChange={(e) => setNewItemStock(e.target.value)}
                        placeholder="Qty"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 num-tabular text-sm text-slate-900 sm:col-span-1"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 sm:col-span-2"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </form>

                    {/* Editable Menu List */}
                    <div className="divide-y divide-slate-100">
                      {activeSellerStore.menu.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div className="flex items-center gap-3">
                            <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                              {item.photoUrl ? (
                                <img
                                  src={item.photoUrl}
                                  alt={item.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Upload className="h-4 w-4 text-slate-400" />
                              )}
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleMenuItemPhotoUpload(item.id, e)}
                                className="hidden"
                              />
                            </label>
                            <div>
                              <div className="text-sm font-semibold text-slate-900">{item.name}</div>
                              <div className="text-xs text-slate-500">{item.unit}</div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <input
                              type="text"
                              value={item.hsnCode || ''}
                              onChange={(e) =>
                                handleUpdateMenuItem(item.id, {
                                  hsnCode: e.target.value.replace(/\D/g, '').slice(0, 8),
                                })
                              }
                              aria-label={`HSN for ${item.name}`}
                              placeholder="HSN"
                              className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 num-tabular text-xs text-slate-800"
                            />
                            <input
                              type="number"
                              step="0.01"
                              value={item.price}
                              onChange={(e) =>
                                handleUpdateMenuItem(item.id, {
                                  price: Math.max(0, parseFloat(e.target.value) || 0),
                                })
                              }
                              aria-label={`Price for ${item.name}`}
                              className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 num-tabular text-xs font-semibold text-slate-900"
                            />
                            <input
                              type="number"
                              value={item.stockQty}
                              onChange={(e) =>
                                handleUpdateMenuItem(item.id, {
                                  stockQty: Math.max(0, parseInt(e.target.value, 10) || 0),
                                })
                              }
                              aria-label={`Stock for ${item.name}`}
                              className="w-16 rounded-lg border border-slate-200 px-2.5 py-1.5 num-tabular text-xs font-semibold text-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => handleDeleteMenuItem(item.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              }
            />
          </div>
        )}
      </main>

      <AutoFileStockModal open={autoFileOpen} onClose={() => setAutoFileOpen(false)} />
    </div>
  );
}
