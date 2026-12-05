import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useTvarita } from '../context/TvaritaContext';

type StockFilter = 'all' | 'low';

export function SellerStockView() {
  const { activeSellerStore } = useTvarita();
  const [filter, setFilter] = useState<StockFilter>('all');

  const items = activeSellerStore?.menu || [];
  const lowCount = useMemo(() => items.filter((i) => i.stockQty < 10).length, [items]);

  const visibleItems = useMemo(
    () => (filter === 'low' ? items.filter((i) => i.stockQty < 10) : items),
    [items, filter]
  );

  if (!activeSellerStore) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Stock</h1>
          <p className="mt-1 text-sm text-slate-500">
            Read-only live inventory. Stock deducts automatically on pickup; restock inside Settings &amp; AI.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('low')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === 'low' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:text-rose-700'
            }`}
          >
            Stock Low ({lowCount})
          </button>
        </div>
      </div>

      {/* Clean, Scannable 4-Column Read-Only Stock Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {visibleItems.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
            <p className="mt-2 text-sm font-semibold text-slate-900">All items well stocked</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Every item has 10 or more units available.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="px-6 py-3.5">Item</th>
                  <th className="px-4 py-3.5">HSN</th>
                  <th className="px-4 py-3.5 text-right">Quantity</th>
                  <th className="px-6 py-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {visibleItems.map((item) => {
                  const isOut = item.stockQty <= 0;
                  const isLow = item.stockQty < 10;

                  return (
                    <tr
                      key={item.id}
                      className={isLow ? 'bg-rose-50/25' : 'hover:bg-slate-50/60'}
                    >
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500">{item.unit}</div>
                      </td>

                      <td className="px-4 py-4 num-tabular text-xs font-medium text-slate-600">
                        {item.hsnCode || '21069099'}
                      </td>

                      <td className="px-4 py-4 text-right num-tabular text-base font-bold">
                        <span className={isLow ? 'text-rose-700' : 'text-slate-900'}>
                          {item.stockQty}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Stock Low · Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Stock Low
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            In Stock
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
