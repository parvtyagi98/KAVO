import React, { useMemo, useState } from 'react';
import {
  Banknote,
  BellRing,
  CheckCircle2,
  ChevronRight,
  X,
} from 'lucide-react';
import { useTvarita } from '../context/TvaritaContext';
import type { KhataAccount } from '../types/tvarita';
import {
  AUTOPAY_RAIL_META,
  formatCurrency,
  getLanguageByCode,
} from '../lib/localization';

export function KhataLedgerView() {
  const {
    activeSellerStore,
    khataAccounts,
    ledgerEntries,
    preDebitNotices,
    paymentNotifications,
    triggerPreDebitNotice,
    confirmCashReceivedAtShop,
  } = useTvarita();

  const [selectedKhataId, setSelectedKhataId] = useState<string | null>(null);
  const [customNote, setCustomNote] = useState('');
  const [reminderSent, setReminderSent] = useState(false);
  const [confirmingCash, setConfirmingCash] = useState(false);
  const [cashMsg, setCashMsg] = useState<string | null>(null);

  const storeKhatas = useMemo(() => {
    if (!activeSellerStore) return [];
    return khataAccounts.filter((k) => k.merchantId === activeSellerStore.id);
  }, [khataAccounts, activeSellerStore]);

  const storePayments = useMemo(() => {
    if (!activeSellerStore) return [];
    return paymentNotifications.filter((p) => p.merchantId === activeSellerStore.id);
  }, [paymentNotifications, activeSellerStore]);

  const selectedKhata: KhataAccount | null = useMemo(
    () => storeKhatas.find((k) => k.id === selectedKhataId) || null,
    [storeKhatas, selectedKhataId]
  );

  if (!activeSellerStore) return null;

  const totalDue = storeKhatas.reduce((sum, k) => sum + k.balance, 0);

  const selectedEntries = selectedKhata
    ? ledgerEntries
        .filter((le) => le.ledgerId === selectedKhata.id)
        .slice()
        .reverse()
    : [];
  const pendingEntries = selectedEntries.filter((le) => !le.settled && le.creditAdded > 0);

  const handleSendReminder = () => {
    if (!selectedKhata) return;
    const notice = triggerPreDebitNotice(selectedKhata.id, customNote);
    if (notice) setReminderSent(true);
  };

  const handleMarkCashReceived = async () => {
    if (!selectedKhata) return;
    setConfirmingCash(true);
    try {
      await confirmCashReceivedAtShop(selectedKhata.id);
      setCashMsg('Cash received confirmed. Both ledgers cleared and Autopay reset to 0.');
    } finally {
      setConfirmingCash(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Ledger Customers</h1>
          <p className="mt-1 text-sm text-slate-500">
            Recurring Weekly &amp; Biweekly customers. Tap any row to send a 3-day reminder or confirm cash.
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">Total Standing Balance</div>
          <div className="num-tabular text-2xl font-bold text-slate-900">
            {formatCurrency(totalDue, activeSellerStore.currencyCode)}
          </div>
        </div>
      </div>

      {/* Clean List of Recurring LDG-XXX Customers */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                <th className="px-6 py-3.5">Customer (LDG-XXX)</th>
                <th className="px-4 py-3.5">Cycle</th>
                <th className="px-6 py-3.5 text-right">Amount Due</th>
                <th className="w-10 px-4 py-3.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {storeKhatas.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-sm text-slate-500">
                    No recurring Ledger customers yet.
                  </td>
                </tr>
              ) : (
                storeKhatas.map((khata) => {
                  const notice = preDebitNotices.find((n) => n.khataId === khata.id);
                  return (
                    <tr
                      key={khata.id}
                      onClick={() => {
                        setSelectedKhataId(khata.id);
                        setReminderSent(false);
                        setCashMsg(null);
                        setCustomNote(notice?.customMessageEnglish || '');
                      }}
                      className="cursor-pointer transition-colors hover:bg-slate-50"
                    >
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">
                          {khata.customerName}{' '}
                          <span className="num-tabular text-xs font-semibold text-blue-600">
                            ({khata.id})
                          </span>
                        </div>
                        {khata.pendingCashRequest && (
                          <div className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                            <Banknote className="h-3.5 w-3.5" />
                            <span>Cash at shop pending</span>
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <div className="capitalize font-medium text-slate-800">{khata.cycle}</div>
                        <div className="text-xs text-slate-500">
                          Auto-debits {khata.nextDebitDate}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="num-tabular text-base font-bold text-slate-900">
                          {formatCurrency(khata.balance, khata.currencyCode)}
                        </div>
                      </td>

                      <td className="px-4 py-4 text-right text-slate-400">
                        <ChevronRight className="inline h-4 w-4" />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Persistent Recent Payments Received Log */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">
              Recent Payments Received ({storePayments.length})
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            UPI · Net Banking · Card · Autopay · Cash at Shop
          </span>
        </div>

        {storePayments.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-slate-500">
            No payments received yet — customer Pay Now, Autopay, Cash at Shop, and Buy Once settlements will be logged here automatically.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {storePayments.map((payment) => {
              const formattedTime = new Date(payment.timestamp).toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              });
              return (
                <div
                  key={payment.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {payment.customerName}
                      </span>
                      <span className="num-tabular text-xs font-semibold text-blue-600">
                        {payment.ledgerId}
                      </span>
                      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        {payment.method}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {formattedTime} · Remaining Ledger Balance:{' '}
                      <strong className="num-tabular text-slate-800">
                        {formatCurrency(payment.remainingBalance, payment.currencyCode)}
                      </strong>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="num-tabular text-base font-bold text-emerald-700">
                      +{formatCurrency(payment.amountPaid, payment.currencyCode)}
                    </div>
                    <div className="text-[11px] font-medium text-emerald-600">Settled</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Clean Side Drawer for Selected Customer */}
      {selectedKhata && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/35"
          onClick={() => setSelectedKhataId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-slate-200 bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {selectedKhata.customerName} ({selectedKhata.id})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 capitalize">
                  {selectedKhata.cycle} ·{' '}
                  {AUTOPAY_RAIL_META[selectedKhata.autopayRail].shortLabel} ·{' '}
                  {getLanguageByCode(selectedKhata.preferredLanguage || 'en').englishName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedKhataId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 p-6">
              {/* Amount Due Summary */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="text-xs font-medium text-slate-500">Amount Due</div>
                <div className="mt-1 num-tabular text-3xl font-bold text-slate-900">
                  {formatCurrency(selectedKhata.balance, selectedKhata.currencyCode)}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Next auto-debit on <strong className="num-tabular">{selectedKhata.nextDebitDate}</strong>
                </div>
              </div>

              {/* Mark Cash Received (Only when Customer Chose Cash at Shop) */}
              {selectedKhata.pendingCashRequest && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                    <Banknote className="h-4 w-4 text-amber-700" />
                    <span>Cash Payment Pending</span>
                  </div>
                  <p className="text-xs text-amber-800">
                    Customer offered{' '}
                    <strong className="num-tabular">
                      {formatCurrency(
                        selectedKhata.pendingCashRequest.amount,
                        selectedKhata.currencyCode
                      )}
                    </strong>{' '}
                    in cash at the shop.
                  </p>
                  <button
                    type="button"
                    disabled={confirmingCash}
                    onClick={() => void handleMarkCashReceived()}
                    className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    {confirmingCash ? 'Confirming…' : 'Mark Cash Received'}
                  </button>
                </div>
              )}

              {cashMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{cashMsg}</span>
                </div>
              )}

              {/* 3-Day Reminder + Optional Custom Message */}
              <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                <div className="text-sm font-bold text-slate-900">3-Day Pre-Debit Reminder</div>
                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => {
                    setCustomNote(e.target.value);
                    setReminderSent(false);
                  }}
                  placeholder="Optional custom message (auto-translated)…"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={handleSendReminder}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
                >
                  <BellRing className="h-4 w-4" />
                  <span>Send 3-Day Reminder</span>
                </button>
                {reminderSent && (
                  <p className="text-xs font-medium text-emerald-700">
                    Reminder sent in{' '}
                    {getLanguageByCode(selectedKhata.preferredLanguage || 'en').englishName}.
                  </p>
                )}
              </div>

              {/* Pending Orders */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-500">
                  Pending Orders ({pendingEntries.length})
                </h3>
                {pendingEntries.length === 0 ? (
                  <p className="text-xs text-slate-500">No pending orders on this cycle.</p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-4">
                    {pendingEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-start justify-between gap-3 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="num-tabular font-bold text-slate-900">
                            {entry.orderId}
                          </div>
                          <div className="mt-0.5 text-slate-600">{entry.itemsSummary}</div>
                        </div>
                        <span className="shrink-0 num-tabular font-bold text-slate-900">
                          {formatCurrency(entry.creditAdded, entry.currencyCode)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
