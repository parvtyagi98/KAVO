import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FastForward,
  FileCheck2,
  KeyRound,
  Mic,
  Package,
  Radio,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { useTvarita } from '../context/TvaritaContext';
import type { LiveOrder } from '../types/tvarita';
import {
  AUTOPAY_RAIL_META,
  buildOrderReadyDual,
  buildTimelineEventDual,
  formatCurrency,
  getLanguageByCode,
  type OrderTimelineStage,
} from '../lib/localization';

interface LiveOrderTrackingViewProps {
  selectedOrderId: string | null;
  onSelectOrderId: (id: string) => void;
  onBrowseStores: () => void;
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatShortTime(iso?: string): string {
  if (!iso) return 'Pending';
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

const STEP_INDEX: Record<LiveOrder['status'], number> = {
  received: 0,
  accepted: 1,
  ready_for_pickup: 2,
  picked_up: 3,
};

export function LiveOrderTrackingView({
  selectedOrderId,
  onSelectOrderId,
  onBrowseStores,
}: LiveOrderTrackingViewProps) {
  const {
    activeCustomer,
    orders,
    ledgerEntries,
    language,
    fastForwardOrderPrep,
  } = useTvarita();

  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  const customerOrders = useMemo(() => {
    if (!activeCustomer) return [];
    return orders.filter((o) => o.customerId === activeCustomer.id);
  }, [orders, activeCustomer]);

  const activeOrder: LiveOrder | null = useMemo(() => {
    if (customerOrders.length === 0) return null;
    if (selectedOrderId) {
      const found = customerOrders.find((o) => o.id === selectedOrderId);
      if (found) return found;
    }
    return customerOrders.find((o) => o.status !== 'picked_up') || customerOrders[0];
  }, [customerOrders, selectedOrderId]);

  const orderLang =
    activeOrder?.orderLanguage || activeCustomer?.preferredLanguage || language || 'en';
  const langMeta = getLanguageByCode(orderLang);

  useEffect(() => {
    setReceiptModalOpen(false);
  }, [activeOrder?.id]);

  if (!activeCustomer) return null;

  if (!activeOrder) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center shadow-sm">
        <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">No active orders to track yet</h2>
        <p className="mt-1 text-sm text-slate-500">
          Open any nearby store, speak or tap an order in your regional language, and track it live here.
        </p>
        <button
          type="button"
          onClick={onBrowseStores}
          className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Browse Nearby Stores &amp; Cafes
        </button>
      </div>
    );
  }

  const currentStep = STEP_INDEX[activeOrder.status];
  const minutesRemaining = Math.max(1, Math.ceil(activeOrder.prepSecondsRemaining / 60));
  const settlementLabel =
    activeOrder.checkoutMode === 'buy_once'
      ? 'Buy Once (Pay at Pickup)'
      : activeOrder.checkoutMode === 'ledger_biweekly'
      ? `Biweekly Ledger${activeOrder.khataId ? ` (${activeOrder.khataId})` : ''}`
      : `Weekly Ledger${activeOrder.khataId ? ` (${activeOrder.khataId})` : ''}`;

  const matchedLedgerEntry = ledgerEntries.find((le) => le.orderId === activeOrder.id) || null;
  const resolvedHash = matchedLedgerEntry?.currentHash || activeOrder.receiptHash || '';

  const readyAlertDual = buildOrderReadyDual(orderLang, {
    orderId: activeOrder.id,
    storeName: activeOrder.merchantName,
    pin: activeOrder.pickupPin || '----',
  });

  const timelineVars = {
    orderId: activeOrder.id,
    storeName: activeOrder.merchantName,
    settlement: settlementLabel,
    pin: activeOrder.pickupPin || 'TBD',
  };

  const timelineStages: { stage: OrderTimelineStage; reached: boolean; time?: string }[] = [
    { stage: 'received', reached: currentStep >= 0, time: activeOrder.createdAt },
    { stage: 'accepted', reached: currentStep >= 1, time: activeOrder.acceptedAt },
    { stage: 'ready_for_pickup', reached: currentStep >= 2, time: activeOrder.readyAt },
    { stage: 'picked_up', reached: currentStep >= 3, time: activeOrder.pickedUpAt },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Order Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-600">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            Real-Time Seller Sync · {langMeta.englishName} ({langMeta.nativeName})
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Live Order Tracking
          </h1>
        </div>

        {customerOrders.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {customerOrders.slice(0, 6).map((ord) => {
              const selected = ord.id === activeOrder.id;
              return (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => onSelectOrderId(ord.id)}
                  className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                    selected
                      ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {ord.id}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ACTIVE ORDER HERO CARD */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {/* Top Hero Strip */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-bold text-slate-900">
                {activeOrder.id}
              </span>
              <span
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  activeOrder.checkoutMode === 'buy_once'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-amber-200 bg-amber-50 text-amber-700'
                }`}
              >
                {settlementLabel}
              </span>
              {activeOrder.placedVia === 'voice' && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                  <Mic className="h-3 w-3" />
                  Customer Voice Order ({langMeta.nativeName})
                </span>
              )}
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-900">{activeOrder.merchantName}</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Placed at <span className="font-mono">{formatShortTime(activeOrder.createdAt)}</span> ·
              Payment Rail:{' '}
              <strong className="text-slate-700">
                {AUTOPAY_RAIL_META[activeOrder.paymentRail].shortLabel}
              </strong>
            </p>
          </div>

          <div className="text-right">
            <div className="text-xs font-medium text-slate-500">Order Total</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-slate-900">
              {formatCurrency(activeOrder.total, activeOrder.currencyCode)}
            </div>
            <div className="text-[11px] text-slate-400">incl. {activeOrder.taxLabel}</div>
          </div>
        </div>

        {/* 4-STEP VISUAL PROGRESS TRACKER */}
        <div className="mt-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            {[
              {
                idx: 0,
                title: '1. Order Sent',
                sub:
                  currentStep === 0
                    ? 'Awaiting Confirmation'
                    : formatShortTime(activeOrder.createdAt),
              },
              {
                idx: 1,
                title: '2. Seller Confirmed',
                sub:
                  activeOrder.status === 'accepted'
                    ? `Collect in ${minutesRemaining}m (${formatCountdown(activeOrder.prepSecondsRemaining)})`
                    : currentStep > 1
                    ? 'Prepared on time'
                    : 'Pending confirmation',
              },
              {
                idx: 2,
                title: '3. Ready for Pickup',
                sub:
                  currentStep >= 1 && activeOrder.pickupPin
                    ? `Pickup PIN #${activeOrder.pickupPin}`
                    : 'PIN generated on confirm',
              },
              {
                idx: 3,
                title: '4. Picked Up & Synced',
                sub:
                  currentStep >= 3
                    ? 'Both Ledgers Updated'
                    : 'Updates only after PIN handover',
              },
            ].map((step) => {
              const completed = currentStep > step.idx || (step.idx === 3 && currentStep === 3);
              const isCurrent = currentStep === step.idx && step.idx !== 3;
              return (
                <div
                  key={step.idx}
                  className={`rounded-xl border p-4 transition ${
                    completed
                      ? 'border-emerald-200 bg-emerald-50/70'
                      : isCurrent
                      ? 'border-blue-300 bg-blue-50/60 ring-1 ring-blue-200'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                        completed
                          ? 'bg-emerald-600 text-white'
                          : isCurrent
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {completed ? <CheckCircle2 className="h-3.5 w-3.5" /> : step.idx + 1}
                    </span>
                    {isCurrent && (
                      <span className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                        Live
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 text-xs font-bold text-slate-900">{step.title}</div>
                  <div
                    className={`mt-0.5 font-mono text-[11px] font-medium ${
                      completed
                        ? 'text-emerald-700'
                        : isCurrent
                        ? 'text-blue-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {step.sub}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* STAGE-SPECIFIC LIVE STATUS CALLOUT */}
        <div className="mt-6">
          {/* STAGE 0: WAITING FOR SELLER CONFIRMATION (Strictly NO customer confirm button!) */}
          {activeOrder.status === 'received' && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    New Order — Awaiting Seller Confirmation
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Your order has been sent to <strong>{activeOrder.merchantName}</strong>. Once the
                    seller clicks <strong>Confirm Order</strong> (no PIN needed for confirmation), your
                    live pickup timer and 4-digit Pickup PIN will appear here automatically.
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-medium text-amber-800">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    No ledger charge yet — balance updates only when your 4-digit PIN is verified at physical pickup.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 1: SELLER CONFIRMED -> AUTOMATIC PICKUP COUNTDOWN + 4-DIGIT PIN GENERATED */}
          {activeOrder.status === 'accepted' && (
            <div className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                    <Clock className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-slate-900">
                        Collect your order in {minutesRemaining} minute{minutesRemaining === 1 ? '' : 's'}
                      </span>
                      {activeOrder.autoAccepted && (
                        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Auto-Confirmed (In Stock)
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-600">
                      <span>Live pickup countdown:</span>
                      <span className="rounded-md bg-white px-2.5 py-0.5 font-mono text-base font-bold tabular-nums text-blue-700 shadow-xs">
                        {formatCountdown(activeOrder.prepSecondsRemaining)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4-Digit Pickup PIN already generated upon Seller Confirmation */}
                <div className="flex items-center gap-3">
                  <div className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-center shadow-xs">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                      Your Pickup PIN
                    </div>
                    <div className="font-mono text-2xl font-extrabold tracking-[0.22em] text-slate-900">
                      #{activeOrder.pickupPin}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => fastForwardOrderPrep(activeOrder.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 shadow-xs transition hover:border-blue-300 hover:bg-slate-50"
                  >
                    <FastForward className="h-3.5 w-3.5 text-blue-600" />
                    Fast-Forward Timer (Demo)
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-blue-200/70 pt-3 text-xs text-slate-600">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Zero premature ledger debt — your ledger updates simultaneously with the Seller only when you give PIN <strong className="font-mono text-slate-900">#{activeOrder.pickupPin}</strong> at physical pickup.
                </span>
              </div>
            </div>
          )}

          {/* STAGE 2: READY FOR PICKUP (Large 4-Digit Pickup PIN for Seller Verification at Counter) */}
          {activeOrder.status === 'ready_for_pickup' && (
            <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-bold text-emerald-800">
                    <KeyRound className="h-3.5 w-3.5 text-emerald-600" />
                    Ready for Counter Pickup
                  </div>
                  <p className="pt-1 text-sm font-bold text-slate-900">{readyAlertDual.native}</p>
                  {readyAlertDual.showSubtitle && (
                    <p className="text-xs text-slate-600">English: {readyAlertDual.english}</p>
                  )}
                </div>

                {/* Large Crisp 4-Digit Pickup PIN Badge */}
                <div className="rounded-2xl border-2 border-emerald-500 bg-white px-5 py-3 text-center shadow-sm">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    4-Digit Pickup PIN
                  </div>
                  <div className="mt-0.5 font-mono text-3xl font-extrabold tracking-[0.22em] text-slate-900">
                    #{activeOrder.pickupPin}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-xs text-slate-700">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Share PIN <strong className="font-mono text-slate-900">#{activeOrder.pickupPin}</strong> with the seller at physical pickup. Once the seller verifies your PIN and clicks <strong>Complete Pickup</strong>, both ledgers update simultaneously.
                </span>
              </div>
            </div>
          )}

          {/* STAGE 3: PICKED UP & DUAL-LEDGER SYNCED */}
          {activeOrder.status === 'picked_up' && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Picked Up &amp; Dual-Ledger Synced — PIN #{activeOrder.pickupPin} Verified
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Trust Score boosted to{' '}
                    <strong className="font-mono text-emerald-800">
                      {activeCustomer.trustScore}/100
                    </strong>
                    .{' '}
                    {activeOrder.khataId
                      ? `Simultaneously added to your Store Ledger & Seller's ${activeOrder.khataId} standing balance.`
                      : 'Settled Buy Once digital receipt finalized (excluded from recurring Ledger).'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setReceiptModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
              >
                <FileCheck2 className="h-4 w-4 text-emerald-400" />
                View SHA-256 Verified Digital Receipt
              </button>
            </div>
          )}
        </div>

        {/* ITEMIZED BREAKDOWN + LIVE BILINGUAL TIMELINE */}
        <div className="mt-6 grid grid-cols-1 gap-6 border-t border-slate-100 pt-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Itemized Order ({langMeta.nativeName} &amp; English)
            </h3>

            {activeOrder.voiceTranscriptNative && (
              <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-blue-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Original {langMeta.englishName} Voice Request
                </div>
                <p className="mt-1 font-medium text-slate-900">
                  “{activeOrder.voiceTranscriptNative}”
                </p>
                {activeOrder.voiceTranscriptEnglish && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    English: {activeOrder.voiceTranscriptEnglish}
                  </p>
                )}
              </div>
            )}

            <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/40 px-4">
              {activeOrder.items.map((item) => (
                <div key={item.itemId} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">
                      <span className="font-mono text-blue-700">{item.quantity}×</span> {item.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Unit: {item.unit} ·{' '}
                      <span className="font-mono">
                        {formatCurrency(item.unitPrice, activeOrder.currencyCode)}
                      </span>
                    </div>
                  </div>
                  <div className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {formatCurrency(item.lineTotal, activeOrder.currencyCode)}
                  </div>
                </div>
              ))}
            </div>

            {activeOrder.colloquialUnitNotes && activeOrder.colloquialUnitNotes.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {activeOrder.colloquialUnitNotes.map((note, i) => (
                  <span
                    key={i}
                    className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-medium text-blue-700"
                  >
                    {note}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* LIVE BILINGUAL TIMELINE FEED */}
          <div className="lg:col-span-6">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Live Bilingual Timeline Feed ({langMeta.nativeName} + English)
            </h3>
            <div className="mt-3 space-y-3">
              {timelineStages.map((entry) => {
                const dual = buildTimelineEventDual(entry.stage, orderLang, timelineVars);
                return (
                  <div
                    key={entry.stage}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs transition ${
                      entry.reached
                        ? 'border-slate-200 bg-white'
                        : 'border-dashed border-slate-200 bg-slate-50/50 opacity-55'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                        entry.reached
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-400'
                      }`}
                    >
                      {entry.reached ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Package className="h-3 w-3" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{dual.native}</span>
                        <span className="shrink-0 font-mono text-[10px] text-slate-400">
                          {entry.reached ? formatShortTime(entry.time) : 'Upcoming'}
                        </span>
                      </div>
                      {dual.showSubtitle && (
                        <p className="mt-1 text-[11px] text-slate-500">{dual.english}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* SHA-256 VERIFIED DIGITAL RECEIPT MODAL */}
      {receiptModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-[2px]"
          onClick={() => setReceiptModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                  <Receipt className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    SHA-256 Verified Digital Receipt
                  </h2>
                  <p className="text-xs text-slate-500">
                    Sealed at physical pickup handover with Web Crypto API
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReceiptModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Merchant</span>
                <span className="font-semibold text-slate-900">{activeOrder.merchantName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Order ID</span>
                <span className="font-mono font-bold text-slate-900">{activeOrder.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Settlement</span>
                <span className="font-semibold text-slate-900">{settlementLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pickup PIN Proof</span>
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono font-semibold text-emerald-700">
                  <ShieldCheck className="h-3 w-3" />
                  #{activeOrder.pickupPin} Verified by Seller
                </span>
              </div>

              <div className="border-t border-slate-100 pt-3">
                {activeOrder.items.map((line) => (
                  <div key={line.itemId} className="flex justify-between py-1 text-slate-700">
                    <span>
                      {line.quantity}× {line.name} ({line.unit})
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(line.lineTotal, activeOrder.currencyCode)}
                    </span>
                  </div>
                ))}
                <div className="mt-2 flex justify-between border-t border-slate-100 pt-2 text-slate-600">
                  <span>{activeOrder.taxLabel}</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(activeOrder.taxAmount, activeOrder.currencyCode)}
                  </span>
                </div>
                <div className="mt-1 flex justify-between text-sm font-bold text-slate-900">
                  <span>Grand Total</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(activeOrder.total, activeOrder.currencyCode)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Cryptographic SHA-256 Digest
                </div>
                <div className="mt-1.5 break-all font-mono text-[11px] text-emerald-900">
                  {resolvedHash || 'SHA-256 digest sealed on ledger'}
                </div>
                {matchedLedgerEntry && (
                  <div className="mt-1.5 truncate font-mono text-[10px] text-emerald-700">
                    Previous Block: {matchedLedgerEntry.previousHash.slice(0, 24)}…
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setReceiptModalOpen(false)}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
